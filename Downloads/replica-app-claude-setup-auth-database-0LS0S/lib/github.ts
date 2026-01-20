import { createAppAuth } from "@octokit/auth-app";
import { Octokit } from "@octokit/rest";

function processPrivateKey(rawKey: string | undefined): string {
  if (!rawKey) {
    throw new Error("GITHUB_APP_PRIVATE_KEY environment variable is not set");
  }

  // Handle different formats:
  // 1. Single line with \n escape sequences: "-----BEGIN...\\nMII...\\n-----END..."
  // 2. Already has newlines (if .env supports multi-line)
  // 3. Base64 encoded key (unlikely but possible)
  
  let processedKey = rawKey.trim();
  
  // Replace literal \n strings with actual newlines
  processedKey = processedKey.replace(/\\n/g, "\n");
  
  // If it doesn't have newlines but should, try to add them after BEGIN and before END
  if (!processedKey.includes("\n") && processedKey.includes("BEGIN") && processedKey.includes("END")) {
    processedKey = processedKey
      .replace(/-----BEGIN ([A-Z ]+)-----/, "-----BEGIN $1-----\n")
      .replace(/-----END ([A-Z ]+)-----/, "\n-----END $1-----");
  }

  // Validate format
  if (!processedKey.includes("-----BEGIN") || !processedKey.includes("-----END")) {
    throw new Error("GITHUB_APP_PRIVATE_KEY does not appear to be a valid PEM format (missing BEGIN/END markers)");
  }

  return processedKey;
}

const privateKey = processPrivateKey(process.env.GITHUB_APP_PRIVATE_KEY);

export function getAppOctokit() {
  if (!process.env.GITHUB_APP_ID) {
    throw new Error("GITHUB_APP_ID environment variable is not set");
  }

  try {
    return new Octokit({
      authStrategy: createAppAuth,
      auth: {
        appId: process.env.GITHUB_APP_ID!,
        privateKey: privateKey,
      },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to initialize GitHub Octokit client: ${errorMessage}. Please check your GITHUB_APP_PRIVATE_KEY format.`);
  }
}

export async function getInstallationOctokit(installationId: number) {
  const appOctokit = getAppOctokit();

  const { data } = await appOctokit.rest.apps.createInstallationAccessToken({
    installation_id: installationId,
  });

  return new Octokit({ auth: data.token });
}
