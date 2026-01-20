import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";
import { getWorkflowRunStatus } from "@/lib/github-artifacts";

const REPLICA_INSTALLATION_ID = parseInt(
  process.env.REPLICA_GITHUB_INSTALLATION_ID || "0"
);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ runId: string }> | { runId: string } }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  // Validate service-level installation is configured
  if (!REPLICA_INSTALLATION_ID) {
    console.error("REPLICA_GITHUB_INSTALLATION_ID not configured");
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 500 }
    );
  }

  const resolvedParams = await Promise.resolve(params);
  const { runId } = resolvedParams;
  const runIdNumber = parseInt(runId, 10);

  if (isNaN(runIdNumber)) {
    return NextResponse.json(
      { error: "Invalid run ID" },
      { status: 400 }
    );
  }

  try {
    const octokit = await getInstallationOctokit(REPLICA_INSTALLATION_ID);
    const status = await getWorkflowRunStatus(octokit, runIdNumber);

    return NextResponse.json(status);
  } catch (error) {
    console.error("Failed to fetch workflow run status:", error);

    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    // Check if it's a 404 error
    if (errorMessage.includes("Not Found")) {
      return NextResponse.json(
        { error: "Workflow run not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to fetch workflow run status",
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
