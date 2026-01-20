import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";

const TARGET_OWNER = "runreplica";
const TARGET_REPO = "replica-simulate";
const WORKFLOW_FILE = "mvp_v1point4.yml";
const REPLICA_INSTALLATION_ID = parseInt(process.env.REPLICA_GITHUB_INSTALLATION_ID || "0");

interface TriggerPayload {
  control_url: string;
  treatment_url: string;
  task: string;
  termination: string;
  metrics_json: string;
  attributes_json: string;
  personas_json: string;
  url_purpose: string;
  num_runs?: string;
}

const REQUIRED_FIELDS: (keyof TriggerPayload)[] = [
  "control_url",
  "treatment_url",
  "task",
  "termination",
  "metrics_json",
  "attributes_json",
  "personas_json",
  "url_purpose",
];

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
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

  // Parse and validate request body
  let payload: TriggerPayload;
  try {
    payload = await request.json();
  } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Validate required fields
  const missingFields = REQUIRED_FIELDS.filter((field) => !payload[field]);
  if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(", ")}` },
        { status: 400 }
      );
  }

  // Validate JSON fields
  const jsonFields = ["metrics_json", "attributes_json", "personas_json"] as const;
  for (const field of jsonFields) {
    try {
      JSON.parse(payload[field]);
    } catch {
      return NextResponse.json(
        { error: `Invalid JSON in field: ${field}` },
        { status: 400 }
      );
    }
  }

  try {
    // Use Replica's service-level installation to trigger the workflow
    const octokit = await getInstallationOctokit(REPLICA_INSTALLATION_ID);

    // Get the timestamp before triggering
    const beforeTrigger = new Date();

    // Trigger the workflow
    await octokit.rest.actions.createWorkflowDispatch({
      owner: TARGET_OWNER,
      repo: TARGET_REPO,
      workflow_id: WORKFLOW_FILE,
      ref: "main",
      inputs: {
        control_url: payload.control_url,
        treatment_url: payload.treatment_url,
        task: payload.task,
        termination: payload.termination,
        metrics_json: payload.metrics_json,
        attributes_json: payload.attributes_json,
        personas_json: payload.personas_json,
        url_purpose: payload.url_purpose,
        num_runs: payload.num_runs || "2",
      },
    });

    // Wait a moment for the workflow to be created
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Fetch recent workflow runs to find the one we just triggered
    let runId: number | undefined;
    try {
      const { data: runsData } = await octokit.rest.actions.listWorkflowRuns({
        owner: TARGET_OWNER,
        repo: TARGET_REPO,
        workflow_id: WORKFLOW_FILE,
        per_page: 5,
      });

      // Find the most recent run created after our trigger time
      const recentRun = runsData.workflow_runs.find(
        (run) => new Date(run.created_at) >= beforeTrigger
      );

      if (recentRun) {
        runId = recentRun.id;
      }
    } catch (listError) {
      console.warn("Failed to fetch run ID:", listError);
      // Continue without run_id
    }

    return NextResponse.json({
      success: true,
      message: "Workflow triggered successfully",
      workflow: WORKFLOW_FILE,
      repository: `${TARGET_OWNER}/${TARGET_REPO}`,
      run_id: runId,
    });
  } catch (error) {
    console.error('Failed to trigger workflow:', error);

    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    return NextResponse.json(
      {
        success: false,
        error: "Failed to trigger workflow",
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
