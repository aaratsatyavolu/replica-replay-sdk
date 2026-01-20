import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";
import { listWorkflowRuns } from "@/lib/github-artifacts";

const REPLICA_INSTALLATION_ID = parseInt(
  process.env.REPLICA_GITHUB_INSTALLATION_ID || "0"
);

export async function GET(request: Request) {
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

  // Parse query parameters
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const perPage = Math.min(
    parseInt(searchParams.get("per_page") || "20", 10),
    100
  );
  const status = searchParams.get("status") || undefined;

  if (isNaN(page) || page < 1) {
    return NextResponse.json(
      { error: "Invalid page number" },
      { status: 400 }
    );
  }

  if (isNaN(perPage) || perPage < 1) {
    return NextResponse.json(
      { error: "Invalid per_page value" },
      { status: 400 }
    );
  }

  if (status && !["queued", "in_progress", "completed"].includes(status)) {
    return NextResponse.json(
      { error: "Invalid status value. Must be one of: queued, in_progress, completed" },
      { status: 400 }
    );
  }

  try {
    const octokit = await getInstallationOctokit(REPLICA_INSTALLATION_ID);
    const runs = await listWorkflowRuns(octokit, page, perPage, status);

    return NextResponse.json(runs);
  } catch (error) {
    console.error("Failed to list workflow runs:", error);

    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    return NextResponse.json(
      {
        error: "Failed to list workflow runs",
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
