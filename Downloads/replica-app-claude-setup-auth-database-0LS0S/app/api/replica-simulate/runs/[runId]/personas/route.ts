import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";
import { downloadArtifact } from "@/lib/github-artifacts";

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

    // Download the persona-plan artifact
    const personaPlanJson = await downloadArtifact(
      octokit,
      runIdNumber,
      "persona-plan"
    );

    if (!personaPlanJson) {
      return NextResponse.json(
        { error: "Artifact not found" },
        { status: 404 }
      );
    }

    // Parse and return the persona plan
    const personaPlan = JSON.parse(personaPlanJson);
    return NextResponse.json(personaPlan);
  } catch (error) {
    console.error("Failed to fetch persona plan:", error);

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
        error: "Failed to fetch persona plan",
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
