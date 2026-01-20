interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

interface PackageJson {
  name?: string;
  version?: string;
  scripts?: {
    build?: string;
    install?: string;
    [key: string]: string | undefined;
  };
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  engines?: {
    node?: string;
  };
}

export function validatePackageJson(pkg: any): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required fields
  if (!pkg.name) {
    errors.push("package.json missing 'name' field");
  }
  if (!pkg.version) {
    errors.push("package.json missing 'version' field");
  }

  // Build script check
  if (!pkg.scripts?.build) {
    errors.push("package.json missing 'scripts.build' command - required for deployment");
  }

  // Framework detection warning
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const hasFramework =
    deps.next ||
    deps["@remix-run/node"] ||
    deps.svelte ||
    deps["@sveltejs/kit"] ||
    deps.nuxt ||
    deps.nuxt3 ||
    deps.vite ||
    deps.react ||
    deps.vue;

  if (!hasFramework) {
    warnings.push(
      "No common framework detected (Next.js, Remix, SvelteKit, Nuxt, Vite, React, Vue) - Vercel may auto-detect or deployment may fail"
    );
  }

  // Node version check
  if (!pkg.engines?.node) {
    warnings.push(
      "No Node version specified in 'engines.node' - Vercel will use default version"
    );
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateRequiredFiles(
  files: Array<{ file: string; data?: string }>,
  pkg?: PackageJson
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fileNames = files.map((f) => f.file);

  // Critical files
  if (!fileNames.includes("package.json")) {
    errors.push("Missing package.json - deployment will fail");
  }

  // Framework-specific configs
  if (pkg) {
    const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };

    if (deps.next) {
      if (!fileNames.some((f) => f.includes("next.config"))) {
        warnings.push(
          "Next.js detected but no next.config.js/ts found - may use defaults"
        );
      }
      if (!fileNames.some((f) => f === "tsconfig.json" || f === "jsconfig.json")) {
        warnings.push("Next.js project - tsconfig.json/jsconfig.json recommended");
      }
    }

    if (deps.react && !deps.next && !fileNames.some((f) => f.includes("vite.config"))) {
      warnings.push(
        "React detected but no vite.config.js or next.config.js - build may fail"
      );
    }
  }

  // Config files
  if (!fileNames.includes(".gitignore")) {
    warnings.push(
      "No .gitignore found - may include unwanted files in deployment"
    );
  }

  // Check for common required files based on package.json scripts
  if (pkg?.scripts) {
    if (pkg.scripts.build?.includes("tsc") && !fileNames.includes("tsconfig.json")) {
      warnings.push("Build uses TypeScript but tsconfig.json not found");
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateFileLimits(
  files: Array<{ file: string; data: string }>
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Vercel has limits on deployment size
  // Base64 encoding increases size by ~33%, so we account for that
  const totalSize = files.reduce((sum, f) => sum + f.data.length, 0);
  // Estimate decoded size (base64 is ~4/3 the original size)
  const estimatedDecodedSize = (totalSize * 3) / 4;
  const maxSize = 100 * 1024 * 1024; // ~100MB decoded

  if (estimatedDecodedSize > maxSize) {
    errors.push(
      `Total file size (${Math.round(estimatedDecodedSize / 1024 / 1024)}MB) exceeds Vercel limits (~100MB)`
    );
  } else if (estimatedDecodedSize > maxSize * 0.8) {
    warnings.push(
      `Large deployment size (${Math.round(estimatedDecodedSize / 1024 / 1024)}MB) - may be slow or hit limits`
    );
  }

  if (files.length > 10000) {
    warnings.push(
      `Large number of files (${files.length}) - deployment may be slow`
    );
  }

  // Check for very large individual files
  const largeFiles = files.filter((f) => {
    const decodedSize = (f.data.length * 3) / 4;
    return decodedSize > 10 * 1024 * 1024; // > 10MB
  });

  if (largeFiles.length > 0) {
    warnings.push(
      `${largeFiles.length} large file(s) detected (>10MB) - may cause deployment issues`
    );
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateBuildCommand(pkg: PackageJson): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const buildCmd = pkg.scripts?.build;
  if (!buildCmd) {
    return { valid: false, errors: ["No build script found"], warnings: [] };
  }

  // Common problematic patterns
  if (buildCmd.includes("&&") && buildCmd.split("&&").length > 3) {
    warnings.push(
      "Complex build command with multiple steps - may fail if one step errors"
    );
  }

  // Check for framework-specific commands
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  if (buildCmd.includes("next build") && !deps.next) {
    warnings.push(
      "Build command uses 'next build' but Next.js not in dependencies"
    );
  }

  if (buildCmd.includes("npm run") || buildCmd.includes("yarn")) {
    warnings.push("Build command uses nested npm/yarn - ensure all dependencies are in package.json");
  }

  // Check for environment variable dependencies
  if (buildCmd.includes("$") || buildCmd.includes("process.env")) {
    warnings.push(
      "Build command may depend on environment variables - ensure they're set in Vercel"
    );
  }

  return { valid: errors.length === 0, errors, warnings };
}

export interface DeploymentValidation {
  canDeploy: boolean;
  errors: string[];
  warnings: string[];
  details: {
    packageJson: ValidationResult;
    requiredFiles: ValidationResult;
    fileLimits: ValidationResult;
    buildCommand: ValidationResult;
  };
}

export async function validateDeployment(
  files: Array<{ file: string; data: string }>
): Promise<DeploymentValidation> {
  const results = {
    packageJson: { valid: true, errors: [], warnings: [] } as ValidationResult,
    requiredFiles: { valid: true, errors: [], warnings: [] } as ValidationResult,
    fileLimits: { valid: true, errors: [], warnings: [] } as ValidationResult,
    buildCommand: { valid: true, errors: [], warnings: [] } as ValidationResult,
  };

  const pkgFile = files.find((f) => f.file === "package.json");
  let pkg: PackageJson | undefined;

  if (pkgFile) {
    try {
      const pkgContent = Buffer.from(pkgFile.data, "base64").toString("utf-8");
      pkg = JSON.parse(pkgContent);
      results.packageJson = validatePackageJson(pkg);
      results.buildCommand = validateBuildCommand(pkg);
    } catch (e) {
      results.packageJson = {
        valid: false,
        errors: [`Invalid package.json: ${e instanceof Error ? e.message : String(e)}`],
        warnings: [],
      };
    }
  } else {
    results.packageJson = {
      valid: false,
      errors: ["package.json not found in files"],
      warnings: [],
    };
  }

  results.requiredFiles = validateRequiredFiles(files, pkg);
  results.fileLimits = validateFileLimits(files);

  const allErrors = [
    ...results.packageJson.errors,
    ...results.requiredFiles.errors,
    ...results.fileLimits.errors,
    ...results.buildCommand.errors,
  ];

  const allWarnings = [
    ...results.packageJson.warnings,
    ...results.requiredFiles.warnings,
    ...results.fileLimits.warnings,
    ...results.buildCommand.warnings,
  ];

  return {
    canDeploy: allErrors.length === 0,
    errors: allErrors,
    warnings: allWarnings,
    details: results,
  };
}
