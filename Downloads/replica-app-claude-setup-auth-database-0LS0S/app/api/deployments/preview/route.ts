import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";
import { createVercelDeployment, getVercelDeploymentStatus } from "@/lib/vercel";
import { validateDeployment } from "@/lib/deployment-validation";

// Database migration SQL (run in Supabase SQL editor):
/*
CREATE TABLE public.preview_deployments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  
  github_installation_id UUID REFERENCES public.github_installations(id) ON DELETE SET NULL,
  github_repo_full_name TEXT NOT NULL,
  github_pr_number INTEGER,
  github_branch TEXT NOT NULL,
  github_commit_sha TEXT,
  
  vercel_deployment_id TEXT,
  vercel_deployment_url TEXT,
  vercel_project_id TEXT,
  
  status TEXT NOT NULL DEFAULT 'pending',
  status_message TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ready_at TIMESTAMP WITH TIME ZONE,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '24 hours')
);

CREATE INDEX idx_preview_deployments_user ON public.preview_deployments(user_id);
CREATE INDEX idx_preview_deployments_status ON public.preview_deployments(status);
CREATE INDEX idx_preview_deployments_expires ON public.preview_deployments(expires_at);

ALTER TABLE public.preview_deployments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own preview deployments" ON public.preview_deployments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preview deployments" ON public.preview_deployments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own preview deployments" ON public.preview_deployments
  FOR UPDATE USING (auth.uid() = user_id);
*/

async function extractAndPrepareFiles(
  archive: ArrayBuffer
): Promise<Array<{ file: string; data: string }>> {
  // Dynamic import for jszip
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(archive);

  const files: Array<{ file: string; data: string }> = [];

  // Find the root folder (GitHub archives have format: owner-repo-sha/)
  let rootFolder = "";
  const entries = Object.keys(zip.files);
  if (entries.length > 0) {
    const firstEntry = entries[0];
    const parts = firstEntry.split("/");
    if (parts.length > 1 && parts[0]) {
      rootFolder = parts[0] + "/";
    }
  }

  console.log(`Extracting files from zip, root folder: ${rootFolder || "none"}`);

  for (const [path, zipEntry] of Object.entries(zip.files)) {
    if (zipEntry.dir) continue;

    // Remove root folder prefix
    let relativePath = rootFolder ? path.replace(rootFolder, "") : path;
    
    // Ensure path doesn't start with /
    if (relativePath.startsWith("/")) {
      relativePath = relativePath.substring(1);
    }

    // Skip unwanted files/folders
    // Note: We skip .git and node_modules, but include all config files needed for builds
    if (
      relativePath.startsWith(".git/") ||
      relativePath.startsWith("node_modules/") ||
      relativePath === "" ||
      relativePath.includes(".git/")
    ) {
      continue;
    }
    
    // Include important config files even if they start with a dot
    // These are needed for Vercel to build correctly
    const importantConfigFiles = [
      ".vercelignore",
      "vercel.json",
      ".env.local",
      ".env.example",
      ".gitignore",
      ".npmrc",
      ".yarnrc",
      ".nvmrc",
    ];
    
    // Allow dotfiles that are config files (already handled by the check above for .git/)

    try {
      // Get file content as ArrayBuffer first to ensure we have raw binary data
      const arrayBuffer = await zipEntry.async("arraybuffer");
      
      // Convert ArrayBuffer to base64 using Node.js Buffer
      // This ensures consistent encoding
      const buffer = Buffer.from(arrayBuffer);
      const content = buffer.toString("base64");
      
      // Validate it's valid base64 and not empty
      if (!content || content.length === 0) {
        console.warn(`Skipping empty file: ${relativePath}`);
        continue;
      }

      // For JSON files, verify the decoded content is valid JSON
      if (relativePath.endsWith(".json")) {
        try {
          const decoded = buffer.toString("utf-8");
          if (decoded.trim().startsWith("{")) {
            JSON.parse(decoded); // Validate it's valid JSON
          }
          // #region agent log
          if (relativePath === "package.json") {
            fetch('http://127.0.0.1:7242/ingest/a66658d9-9530-46cc-85df-1188e8151bf0',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'deployments/preview/route.ts:112',message:'package.json before base64',data:{decodedPreview:decoded.substring(0,100),base64Preview:content.substring(0,50),base64Length:content.length,canDecodeBack:Buffer.from(content,'base64').toString('utf-8').substring(0,50)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
          }
          // #endregion
        } catch (jsonError) {
          console.warn(`File ${relativePath} may not be valid JSON:`, jsonError);
          // Continue anyway - might be JSONC or have comments
        }
      }

      files.push({
        file: relativePath,
        data: content,
        encoding: "base64" as const, // Explicitly tell Vercel this is base64
      });
    } catch (error) {
      console.error(`Error extracting file ${relativePath}:`, error);
      continue;
    }
  }

  console.log(`Extracted ${files.length} files for deployment`);
  return files;
}

async function pollDeploymentStatus(
  deploymentId: string,
  vercelDeploymentId: string,
  supabase: any,
  accessToken?: string,
  teamId?: string
) {
  const maxAttempts = 60;
  let attempts = 0;

  while (attempts < maxAttempts) {
    await new Promise((resolve) => setTimeout(resolve, 5000));

    let status;
    if (accessToken) {
      // Use custom access token for user's Vercel account
      const teamParam = teamId ? `?teamId=${teamId}` : "";
      const res = await fetch(
        `https://api.vercel.com/v13/deployments/${vercelDeploymentId}${teamParam}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (!res.ok) {
        attempts++;
        continue;
      }

      const deployment = await res.json();
      const statusMap: Record<string, string> = {
        QUEUED: "pending",
        BUILDING: "building",
        INITIALIZING: "building",
        READY: "ready",
        ERROR: "failed",
        CANCELED: "cancelled",
      };

      status = {
        status: (statusMap[deployment.readyState] || "pending") as any,
        url: deployment.url ? `https://${deployment.url}` : undefined,
        error: deployment.errorMessage,
      };
    } else {
      // Use Replica's token via existing function
      status = await getVercelDeploymentStatus(vercelDeploymentId);
    }

    if (status.status === "ready") {
      await supabase
        .from("preview_deployments")
        .update({
          status: "ready",
          vercel_deployment_url: status.url,
          ready_at: new Date().toISOString(),
        })
        .eq("id", deploymentId);
      return;
    }

    if (status.status === "failed" || status.status === "cancelled") {
      await supabase
        .from("preview_deployments")
        .update({
          status: status.status,
          status_message: status.error || "Deployment failed",
        })
        .eq("id", deploymentId);
      return;
    }

    attempts++;
  }

  await supabase
    .from("preview_deployments")
    .update({
      status: "failed",
      status_message: "Deployment timed out",
    })
    .eq("id", deploymentId);
}

async function deployToReplicaVercel({
  deploymentId,
  installationId,
  owner,
  repo,
  branch,
  sha,
  buildConfig,
}: {
  deploymentId: string;
  installationId: number;
  owner: string;
  repo: string;
  branch: string;
  sha?: string;
  buildConfig?: any;
}) {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const supabase = createAdminClient();

  try {
    await supabase
      .from("preview_deployments")
      .update({ status: "building" })
      .eq("id", deploymentId);

    const octokit = await getInstallationOctokit(installationId);

    const ref = sha || branch;

    const { data: archive } =
      await octokit.rest.repos.downloadZipballArchive({
        owner,
        repo,
        ref,
      });

    const files = await extractAndPrepareFiles(archive as ArrayBuffer);

    if (files.length === 0) {
      throw new Error("No files extracted from repository archive");
    }

    // Validate deployment before proceeding
    console.log("Validating deployment...");
    const validation = await validateDeployment(files);
    
    if (!validation.canDeploy) {
      console.error("Deployment validation failed:", validation.errors);
      const errorMessage = `Validation failed: ${validation.errors.join("; ")}`;
      await supabase
        .from("preview_deployments")
        .update({
          status: "failed",
          status_message: errorMessage,
        })
        .eq("id", deploymentId);
      throw new Error(errorMessage);
    }

    if (validation.warnings.length > 0) {
      console.warn("Deployment validation warnings:", validation.warnings);
      // Store warnings for user visibility (non-blocking)
      await supabase
        .from("preview_deployments")
        .update({
          status_message: `Validation warnings: ${validation.warnings.join("; ")}`,
        })
        .eq("id", deploymentId);
    }

    // #region agent log
    const pkgJson = files.find(f => f.file === "package.json");
    if (pkgJson) {
      const testDecode = Buffer.from(pkgJson.data, 'base64').toString('utf-8');
      fetch('http://127.0.0.1:7242/ingest/a66658d9-9530-46cc-85df-1188e8151bf0',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'deployments/preview/route.ts:218',message:'files array ready',data:{totalFiles:files.length,packageJsonExists:!!pkgJson,pkgJsonBase64Preview:pkgJson.data.substring(0,50),pkgJsonDecodedPreview:testDecode.substring(0,100),pkgJsonBase64Length:pkgJson.data.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    }
    // #endregion

    // Log first few files for debugging
    console.log(`Preparing deployment with ${files.length} files`);
    console.log("Sample files:", files.slice(0, 5).map(f => f.file));

    // Validate package.json exists and is valid JSON
    const packageJsonFile = files.find(f => f.file === "package.json");
    if (packageJsonFile) {
      try {
        // Decode base64 to verify it's valid JSON
        const packageJsonContent = Buffer.from(packageJsonFile.data, "base64").toString("utf-8");
        const parsed = JSON.parse(packageJsonContent);
        console.log("package.json is valid JSON, name:", parsed.name);
        
        // Verify the base64 encoding is correct by checking first few chars
        if (packageJsonContent.startsWith("{")) {
          console.log("package.json content starts correctly with '{'");
        } else {
          console.warn("WARNING: package.json doesn't start with '{', content preview:", packageJsonContent.substring(0, 50));
        }
      } catch (error) {
        console.error("Invalid package.json in archive:", error);
        // Log a sample of the actual content to debug
        const sample = Buffer.from(packageJsonFile.data, "base64").toString("utf-8").substring(0, 100);
        console.error("package.json content sample:", sample);
        // Continue anyway - let Vercel handle it
      }
    } else {
      console.warn("WARNING: package.json not found in extracted files");
    }

    const deploymentName = `replica-${repo}-${branch}-${Date.now()}`
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-");

    // Try to detect framework from package.json
    // Note: packageJsonFile is already declared above, reusing it here
    let framework = null;
    let buildCommand: string | undefined;
    let installCommand: string | undefined;
    
    if (packageJsonFile) {
      try {
        const packageJsonContent = Buffer.from(packageJsonFile.data, "base64").toString("utf-8");
        const pkg = JSON.parse(packageJsonContent);
        
        // Detect framework from dependencies
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };
        if (deps.next) {
          framework = "nextjs";
        } else if (deps["@remix-run/node"]) {
          framework = "remix";
        } else if (deps.svelte || deps["@sveltejs/kit"]) {
          framework = "sveltekit";
        } else if (deps.nuxt || deps["nuxt3"]) {
          framework = "nuxtjs";
        } else if (deps["@vitejs/plugin-react"] || (deps.vite && deps.react)) {
          framework = "vite";
        }
        
        // Use build command from package.json if available
        if (pkg.scripts?.build) {
          buildCommand = pkg.scripts.build;
        }
        
        if (pkg.scripts?.install) {
          installCommand = pkg.scripts.install;
        }
      } catch (e) {
        console.warn("Could not parse package.json for framework detection:", e);
      }
    }

    // Use buildConfig from preflight if provided, otherwise use detected values
    const finalFramework = buildConfig?.framework?.slug || framework;
    const finalBuildCommand = buildConfig?.command || buildCommand;
    const finalOutputDirectory = buildConfig?.outputDirectory || undefined;
    const finalInstallCommand = buildConfig?.installCommand || installCommand;

    const vercelDeployment = await createVercelDeployment({
      name: deploymentName,
      files,
      projectSettings: {
        framework: finalFramework as any,
        buildCommand: finalBuildCommand,
        installCommand: finalInstallCommand,
        outputDirectory: finalOutputDirectory,
      },
    });

    await supabase
      .from("preview_deployments")
      .update({
        vercel_deployment_id: vercelDeployment.id,
        vercel_deployment_url: `https://${vercelDeployment.url}`,
        vercel_project_id: vercelDeployment.projectId,
        status: "building",
      })
      .eq("id", deploymentId);

    await pollDeploymentStatus(
      deploymentId,
      vercelDeployment.id,
      supabase,
      process.env.VERCEL_API_TOKEN!,
      process.env.VERCEL_TEAM_ID
    );
  } catch (error: any) {
    console.error("Deployment error:", error);
    await supabase
      .from("preview_deployments")
      .update({
        status: "failed",
        status_message: error.message || "Deployment failed",
      })
      .eq("id", deploymentId);
  }
}

async function deployToUserVercel({
  deploymentId,
  installationId,
  owner,
  repo,
  branch,
  sha,
  vercelConnection,
  buildConfig,
}: {
  deploymentId: string;
  installationId: number;
  owner: string;
  repo: string;
  branch: string;
  sha?: string;
  vercelConnection: any;
  buildConfig?: any;
}) {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const supabase = createAdminClient();

  try {
    await supabase
      .from("preview_deployments")
      .update({ status: "building" })
      .eq("id", deploymentId);

    const teamParam = vercelConnection.team_id
      ? `?teamId=${vercelConnection.team_id}`
      : "";

    const projectName = `${owner}-${repo}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");

    // Check for existing project linked to this repo
    const projectsRes = await fetch(
      `https://api.vercel.com/v9/projects?search=${projectName}${teamParam ? `&${teamParam}` : ""}`,
      {
        headers: { Authorization: `Bearer ${vercelConnection.access_token}` },
      }
    );

    let projectId;
    const projectsData = await projectsRes.json();
    const existingProject = projectsData.projects?.find(
      (p: any) => p.link?.repo === `${owner}/${repo}`
    );

    if (existingProject) {
      projectId = existingProject.id;
    } else {
      // Create new project
      const createProjectRes = await fetch(
        `https://api.vercel.com/v10/projects${teamParam ? `?${teamParam}` : ""}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${vercelConnection.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: projectName,
            framework: buildConfig?.framework?.slug || null,
            gitRepository: {
              type: "github",
              repo: `${owner}/${repo}`,
            },
            buildCommand: buildConfig?.command || null,
            outputDirectory: buildConfig?.outputDirectory || null,
          }),
        }
      );

      if (!createProjectRes.ok) {
        const error = await createProjectRes.json();
        throw new Error(
          `Failed to create project: ${error.error?.message || "Unknown error"}`
        );
      }

      const newProject = await createProjectRes.json();
      projectId = newProject.id;
    }

    // Create deployment
    const deployRes = await fetch(
      `https://api.vercel.com/v13/deployments${teamParam ? `?${teamParam}` : ""}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${vercelConnection.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: projectName,
          project: projectId,
          target: "preview",
          gitSource: {
            type: "github",
            ref: branch,
            repoId: `${owner}/${repo}`,
            ...(sha && { sha }),
          },
        }),
      }
    );

    if (!deployRes.ok) {
      const error = await deployRes.json();
      throw new Error(
        `Deployment failed: ${error.error?.message || "Unknown error"}`
      );
    }

    const vercelDeployment = await deployRes.json();

    await supabase
      .from("preview_deployments")
      .update({
        vercel_deployment_id: vercelDeployment.id,
        vercel_deployment_url: `https://${vercelDeployment.url}`,
        vercel_project_id: projectId,
        status: "building",
      })
      .eq("id", deploymentId);

    // Poll for completion
    await pollDeploymentStatus(
      deploymentId,
      vercelDeployment.id,
      supabase,
      vercelConnection.access_token,
      vercelConnection.team_id
    );
  } catch (error: any) {
    console.error("Deploy to user Vercel error:", error);
    await supabase
      .from("preview_deployments")
      .update({
        status: "failed",
        status_message: error.message || "Deployment failed",
      })
      .eq("id", deploymentId);
  }
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    repoFullName,
    branch,
    prNumber,
    sha,
    installationId,
    deployTarget = "replica",
    vercelConnectionId,
    buildConfig,
  } = body;

  if (!repoFullName || !branch || !installationId) {
    return NextResponse.json(
      {
        error:
          "Missing required fields: repoFullName, branch, installationId",
      },
      { status: 400 }
    );
  }

  const [owner, repo] = repoFullName.split("/");

  try {
    // Get GitHub installation
    const { data: installation } = await supabase
      .from("github_installations")
      .select("*")
      .eq("id", installationId)
      .eq("user_id", user.id)
      .single();

    if (!installation) {
      return NextResponse.json(
        { error: "Installation not found" },
        { status: 404 }
      );
    }

    // Get Vercel connection if deploying to user's account
    let vercelConnection = null;
    if (deployTarget === "user" && vercelConnectionId) {
      const { data } = await supabase
        .from("vercel_connections")
        .select("*")
        .eq("id", vercelConnectionId)
        .eq("user_id", user.id)
        .single();

      if (!data) {
        return NextResponse.json(
          { error: "Vercel connection not found" },
          { status: 404 }
        );
      }
      vercelConnection = data;
    }

    // Create deployment record
    const { data: deployment, error: dbError } = await supabase
      .from("preview_deployments")
      .insert({
        user_id: user.id,
        github_installation_id: installationId,
        github_repo_full_name: repoFullName,
        github_pr_number: prNumber || null,
        github_branch: branch,
        github_commit_sha: sha || null,
        status: "pending",
        deploy_target: deployTarget,
        vercel_connection_id: vercelConnectionId || null,
      })
      .select()
      .single();

    if (dbError) {
      throw new Error(`Failed to create deployment record: ${dbError.message}`);
    }

    // Start async deployment
    if (deployTarget === "user" && vercelConnection) {
      deployToUserVercel({
        deploymentId: deployment.id,
        installationId: installation.installation_id,
        owner,
        repo,
        branch,
        sha,
        vercelConnection,
        buildConfig,
      }).catch(console.error);
    } else {
      deployToReplicaVercel({
        deploymentId: deployment.id,
        installationId: installation.installation_id,
        owner,
        repo,
        branch,
        sha,
        buildConfig,
      }).catch(console.error);
    }

    return NextResponse.json({
      id: deployment.id,
      status: "pending",
      message: "Deployment started",
    });
  } catch (error: any) {
    console.error("Create deployment error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create deployment" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const repoFullName = searchParams.get("repo");

  let query = supabase
    .from("preview_deployments")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (repoFullName) {
    query = query.eq("github_repo_full_name", repoFullName);
  }

  const { data: deployments, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(deployments);
}
