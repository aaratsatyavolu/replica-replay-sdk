import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";
import { FRAMEWORKS, FrameworkKey, Framework } from "@/lib/frameworks";

export interface PreflightResult {
  canDeploy: boolean;
  confidence: "high" | "medium" | "low";
  framework: {
    detected: boolean;
    name: string | null;
    slug: string | null;
    version: string | null;
  };
  buildConfig: {
    command: string | null;
    outputDirectory: string | null;
    installCommand: string | null;
    rootDirectory: string;
  };
  checks: Array<{
    name: string;
    status: "pass" | "warn" | "fail";
    message: string;
  }>;
  envVars: {
    required: string[];
    detected: boolean;
  };
  warnings: string[];
  errors: string[];
}

export async function GET(
  request: Request,
  {
    params,
  }: { params: Promise<{ owner: string; repo: string }> | { owner: string; repo: string } }
) {
  const { searchParams } = new URL(request.url);
  const branch = searchParams.get("branch") || "main";
  const resolvedParams = await Promise.resolve(params);
  const owner = decodeURIComponent(resolvedParams.owner);
  const repo = decodeURIComponent(resolvedParams.repo);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get installations
  const { data: installations } = await supabase
    .from("github_installations")
    .select("*")
    .eq("user_id", user.id)
    .is("suspended_at", null);

  if (!installations || installations.length === 0) {
    return NextResponse.json(
      { error: "No GitHub installation found" },
      { status: 400 }
    );
  }

  // Find installation with access
  let octokit;
  for (const installation of installations) {
    try {
      octokit = await getInstallationOctokit(installation.installation_id);
      await octokit.rest.repos.get({ owner, repo });
      break;
    } catch (e) {
      continue;
    }
  }

  if (!octokit) {
    return NextResponse.json(
      { error: "No access to repository" },
      { status: 403 }
    );
  }

  try {
    const result = await runPreflightChecks(octokit, owner, repo, branch);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Preflight check error:", error);
    return NextResponse.json(
      { error: error.message || "Preflight check failed" },
      { status: 500 }
    );
  }
}

async function runPreflightChecks(
  octokit: any,
  owner: string,
  repo: string,
  branch: string
): Promise<PreflightResult> {
  const checks: PreflightResult["checks"] = [];
  const warnings: string[] = [];
  const errors: string[] = [];

  // Helper functions
  async function getFileContent(path: string): Promise<string | null> {
    try {
      const { data } = await octokit.rest.repos.getContent({
        owner,
        repo,
        path,
        ref: branch,
      });
      if ("content" in data && data.content) {
        return Buffer.from(data.content, "base64").toString("utf-8");
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  async function fileExists(path: string): Promise<boolean> {
    try {
      await octokit.rest.repos.getContent({ owner, repo, path, ref: branch });
      return true;
    } catch (e) {
      return false;
    }
  }

  // 1. Check for package.json
  const packageJsonContent = await getFileContent("package.json");
  let packageJson: any = null;

  if (packageJsonContent) {
    try {
      packageJson = JSON.parse(packageJsonContent);
      checks.push({
        name: "package.json",
        status: "pass",
        message: "Found package.json",
      });
    } catch (e) {
      checks.push({
        name: "package.json",
        status: "fail",
        message: "Invalid package.json (parse error)",
      });
      errors.push("package.json is invalid JSON");
    }
  } else {
    const hasIndexHtml = await fileExists("index.html");
    if (hasIndexHtml) {
      checks.push({
        name: "package.json",
        status: "warn",
        message: "No package.json found, appears to be static site",
      });
    } else {
      checks.push({
        name: "package.json",
        status: "fail",
        message: "No package.json or index.html found",
      });
      errors.push("Could not determine project type");
    }
  }

  // 2. Detect framework
  let detectedFramework: Framework | null = null;
  let frameworkKey: FrameworkKey | null = null;
  let frameworkVersion: string | null = null;

  if (packageJson) {
    const allDeps = {
      ...(packageJson.dependencies || {}),
      ...(packageJson.devDependencies || {}),
    };

    // Check by dependencies
    for (const [key, framework] of Object.entries(FRAMEWORKS)) {
      if (framework.dependencies.some((dep) => allDeps[dep])) {
        detectedFramework = framework;
        frameworkKey = key as FrameworkKey;
        const matchedDep = framework.dependencies.find((dep) => allDeps[dep]);
        frameworkVersion = matchedDep ? allDeps[matchedDep] : null;
        break;
      }
    }

    // Fallback: check by config files
    if (!detectedFramework) {
      for (const [key, framework] of Object.entries(FRAMEWORKS)) {
        for (const file of framework.files) {
          if (await fileExists(file)) {
            detectedFramework = framework;
            frameworkKey = key as FrameworkKey;
            break;
          }
        }
        if (detectedFramework) break;
      }
    }
  } else if (await fileExists("index.html")) {
    detectedFramework = FRAMEWORKS.static;
    frameworkKey = "static";
  }

  if (detectedFramework) {
    checks.push({
      name: "Framework",
      status: "pass",
      message: `Detected ${detectedFramework.name}${frameworkVersion ? ` (${frameworkVersion})` : ""}`,
    });
  } else {
    checks.push({
      name: "Framework",
      status: "fail",
      message: "Could not detect framework",
    });
    errors.push("Unknown framework - deployment may fail");
  }

  // 3. Check for build script
  let buildCommand = detectedFramework?.buildCommand || null;

  if (packageJson?.scripts?.build) {
    checks.push({
      name: "Build Script",
      status: "pass",
      message: `Found build script: ${packageJson.scripts.build}`,
    });
    buildCommand = "npm run build";
  } else if (detectedFramework?.buildCommand) {
    checks.push({
      name: "Build Script",
      status: "warn",
      message: `No build script, using default: ${detectedFramework.buildCommand}`,
    });
  } else if (frameworkKey !== "static") {
    checks.push({
      name: "Build Script",
      status: "fail",
      message: "No build script found",
    });
    errors.push("No build script in package.json");
  }

  // 4. Check for vercel.json
  const vercelJsonContent = await getFileContent("vercel.json");
  let vercelConfig: any = null;

  if (vercelJsonContent) {
    try {
      vercelConfig = JSON.parse(vercelJsonContent);
      checks.push({
        name: "Vercel Config",
        status: "pass",
        message: "Found vercel.json with custom configuration",
      });
      if (vercelConfig.buildCommand) {
        buildCommand = vercelConfig.buildCommand;
      }
    } catch (e) {
      checks.push({
        name: "Vercel Config",
        status: "warn",
        message: "Found vercel.json but could not parse",
      });
    }
  }

  // 5. Check for environment variables
  const envFiles = [".env.example", ".env.local.example", ".env.sample", "example.env"];
  let envVarsRequired: string[] = [];

  for (const envFile of envFiles) {
    const content = await getFileContent(envFile);
    if (content) {
      const vars = content
        .split("\n")
        .filter((line) => line.trim() && !line.startsWith("#"))
        .map((line) => line.split("=")[0].trim())
        .filter(Boolean);

      envVarsRequired = vars;

      if (vars.length > 0) {
        checks.push({
          name: "Environment Variables",
          status: "warn",
          message: `Found ${vars.length} environment variable(s) that may be required`,
        });
        warnings.push(
          `This project may require ${vars.length} environment variable(s) to build correctly`
        );
      }
      break;
    }
  }

  if (envVarsRequired.length === 0) {
    checks.push({
      name: "Environment Variables",
      status: "pass",
      message: "No environment variables detected",
    });
  }

  // 6. Check for monorepo
  const isMonorepo =
    (await fileExists("pnpm-workspace.yaml")) ||
    (await fileExists("lerna.json")) ||
    (await fileExists("nx.json")) ||
    (packageJson?.workspaces && packageJson.workspaces.length > 0);

  if (isMonorepo) {
    checks.push({
      name: "Monorepo",
      status: "warn",
      message: "Detected monorepo structure - may need root directory configuration",
    });
    warnings.push(
      "Monorepo detected - you may need to specify the correct root directory"
    );
  }

  // 7. Determine confidence
  const failCount = checks.filter((c) => c.status === "fail").length;
  const warnCount = checks.filter((c) => c.status === "warn").length;

  let confidence: "high" | "medium" | "low";
  let canDeploy: boolean;

  if (failCount > 0) {
    confidence = "low";
    canDeploy = false;
  } else if (warnCount > 1) {
    confidence = "medium";
    canDeploy = true;
  } else {
    confidence = "high";
    canDeploy = true;
  }

  return {
    canDeploy,
    confidence,
    framework: {
      detected: !!detectedFramework,
      name: detectedFramework?.name || null,
      slug: detectedFramework?.slug || null,
      version: frameworkVersion,
    },
    buildConfig: {
      command: buildCommand,
      outputDirectory:
        vercelConfig?.outputDirectory || detectedFramework?.outputDirectory || null,
      installCommand: vercelConfig?.installCommand || "npm install",
      rootDirectory: vercelConfig?.rootDirectory || "/",
    },
    checks,
    envVars: {
      required: envVarsRequired,
      detected: envVarsRequired.length > 0,
    },
    warnings,
    errors,
  };
}
