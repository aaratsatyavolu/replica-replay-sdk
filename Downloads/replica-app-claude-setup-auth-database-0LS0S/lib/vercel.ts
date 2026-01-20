// Get environment variables at runtime (not module load time)
// This ensures they're available even if .env is loaded after module import
function getVercelToken(): string {
  const token = process.env.VERCEL_API_TOKEN;
  if (!token) {
    console.error("ERROR: VERCEL_API_TOKEN not found in environment");
    console.error("Available env vars starting with VERCEL:", Object.keys(process.env).filter(k => k.startsWith('VERCEL')));
  }
  return token || "";
}

function getVercelTeamId(): string {
  const teamId = process.env.VERCEL_TEAM_ID;
  if (!teamId) {
    console.error("ERROR: VERCEL_TEAM_ID not found in environment");
  }
  return teamId || "";
}

export interface VercelFile {
  file: string;
  data: string; // base64 encoded
  encoding?: "base64" | "utf-8"; // Vercel requires encoding to be specified
}

export interface CreateDeploymentOptions {
  name: string;
  files: VercelFile[];
  projectSettings?: {
    framework?: string | null;
    buildCommand?: string;
    outputDirectory?: string;
    installCommand?: string;
  };
}

export async function createVercelDeployment(options: CreateDeploymentOptions) {
  const VERCEL_API_TOKEN = getVercelToken();
  const VERCEL_TEAM_ID = getVercelTeamId();

  if (!VERCEL_API_TOKEN) {
    throw new Error("VERCEL_API_TOKEN is not configured. Please add it to your .env file.");
  }

  if (!VERCEL_TEAM_ID) {
    throw new Error("VERCEL_TEAM_ID is not configured. Please add it to your .env file.");
  }

  // Log deployment info (without exposing full file contents)
  console.log(`Creating Vercel deployment: ${options.name}`);
  console.log(`Files count: ${options.files.length}`);
  console.log(`Total size estimate: ${JSON.stringify(options.files).length} bytes (JSON stringified)`);
  
  // Validate files structure
  for (let i = 0; i < Math.min(3, options.files.length); i++) {
    const file = options.files[i];
    console.log(`File ${i}: ${file.file}, data length: ${file.data.length}, data preview: ${file.data.substring(0, 20)}...`);
    
    // Verify base64 format
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(file.data)) {
      throw new Error(`Invalid base64 in file ${file.file}`);
    }
  }

  // Transform files to match Vercel API format
  // Vercel expects: { file: string, data: string, encoding?: "base64" | "utf-8" }
  const filesWithEncoding = options.files.map(file => {
    const fileObj: any = {
      file: file.file,
      data: file.data,
    };
    // Always include encoding for base64 data
    if (file.encoding) {
      fileObj.encoding = file.encoding;
    } else {
      // Default to base64 if not specified
      fileObj.encoding = "base64";
    }
    return fileObj;
  });

  const payload = {
    name: options.name,
    files: filesWithEncoding,
    projectSettings: options.projectSettings,
    target: "preview",
  };

  // #region agent log
  const pkgFile = filesWithEncoding.find(f => f.file === "package.json");
  console.log("=== VERCEL DEPLOYMENT DEBUG ===");
  console.log("Files count:", filesWithEncoding.length);
  if (pkgFile) {
    console.log("package.json encoding:", pkgFile.encoding);
    console.log("package.json data preview:", pkgFile.data.substring(0, 50));
    const decoded = Buffer.from(pkgFile.data, 'base64').toString('utf-8');
    console.log("package.json decoded preview:", decoded.substring(0, 100));
  }
  console.log("Payload structure sample:", JSON.stringify(payload).substring(0, 1000));
  fetch('http://127.0.0.1:7242/ingest/a66658d9-9530-46cc-85df-1188e8151bf0',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'vercel.ts:69',message:'payload before fetch',data:{filesCount:filesWithEncoding.length,hasEncoding:filesWithEncoding[0]?.encoding,pkgJsonEncoding:pkgFile?.encoding,payloadSample:JSON.stringify(payload).substring(0,500)},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'E'})}).catch(()=>{});
  // #endregion

  const response = await fetch(
    `https://api.vercel.com/v13/deployments?teamId=${VERCEL_TEAM_ID}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${VERCEL_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    // #region agent log
    console.log("=== VERCEL ERROR RESPONSE ===");
    console.log("Status:", response.status, response.statusText);
    console.log("Full error text:", errorText);
    console.log("Error text length:", errorText.length);
    console.log("Response headers:", Object.fromEntries(response.headers.entries()));
    
    // Try to parse error to see structure
    try {
      const errorJson = JSON.parse(errorText);
      console.log("Parsed error JSON:", JSON.stringify(errorJson, null, 2));
    } catch (e) {
      console.log("Error is not JSON, raw text:", errorText.substring(0, 1000));
    }
    
    fetch('http://127.0.0.1:7242/ingest/a66658d9-9530-46cc-85df-1188e8151bf0',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'vercel.ts:120',message:'vercel error response',data:{status:response.status,statusText:response.statusText,errorTextFull:errorText,errorTextLength:errorText.length,headers:Object.fromEntries(response.headers.entries())},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
    
    let errorMessage = `Vercel deployment failed: ${response.statusText}`;
    
    try {
      const error = JSON.parse(errorText);
      errorMessage = `Vercel deployment failed: ${error.error?.message || error.message || response.statusText}`;
    } catch {
      // If response is not JSON, use the text
      if (errorText) {
        errorMessage = `Vercel deployment failed: ${errorText}`;
      }
    }

    // Provide helpful message for 401/403 errors
    if (response.status === 401 || response.status === 403) {
      errorMessage += "\n\nPlease verify:\n- VERCEL_API_TOKEN is correct in your .env file\n- The token has deployment permissions\n- VERCEL_TEAM_ID is correct\n- Restart the dev server after updating .env";
    }

    throw new Error(errorMessage);
  }

  return response.json();
}

export async function getVercelDeployment(deploymentId: string) {
  const VERCEL_API_TOKEN = getVercelToken();
  const VERCEL_TEAM_ID = getVercelTeamId();

  const response = await fetch(
    `https://api.vercel.com/v13/deployments/${deploymentId}?teamId=${VERCEL_TEAM_ID}`,
    {
      headers: {
        Authorization: `Bearer ${VERCEL_API_TOKEN}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to get deployment: ${response.statusText}`);
  }

  return response.json();
}

export async function deleteVercelDeployment(deploymentId: string) {
  const VERCEL_API_TOKEN = getVercelToken();
  const VERCEL_TEAM_ID = getVercelTeamId();

  const response = await fetch(
    `https://api.vercel.com/v13/deployments/${deploymentId}?teamId=${VERCEL_TEAM_ID}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${VERCEL_API_TOKEN}`,
      },
    }
  );

  return response.ok;
}

export async function getVercelDeploymentStatus(
  deploymentId: string
): Promise<{
  status: "pending" | "building" | "ready" | "failed" | "cancelled";
  url?: string;
  error?: string;
}> {
  const deployment = await getVercelDeployment(deploymentId);

  // Vercel statuses: QUEUED, BUILDING, READY, ERROR, CANCELED
  const statusMap: Record<string, string> = {
    QUEUED: "pending",
    BUILDING: "building",
    INITIALIZING: "building",
    READY: "ready",
    ERROR: "failed",
    CANCELED: "cancelled",
  };

  return {
    status: (statusMap[deployment.readyState] || "pending") as any,
    url: deployment.url ? `https://${deployment.url}` : undefined,
    error: deployment.errorMessage,
  };
}
