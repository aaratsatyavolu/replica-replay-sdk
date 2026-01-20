import { Octokit } from "@octokit/rest";
import AdmZip from "adm-zip";

const TARGET_OWNER = "runreplica";
const TARGET_REPO = "replica-simulate";

export async function downloadArtifact(
  octokit: Octokit,
  runId: number,
  artifactName: string
): Promise<string | null> {
  try {
    // List artifacts for the run
    const { data: artifactsData } = await octokit.rest.actions.listWorkflowRunArtifacts({
      owner: TARGET_OWNER,
      repo: TARGET_REPO,
      run_id: runId,
    });

    // Find the artifact by name
    const artifact = artifactsData.artifacts.find(
      (a) => a.name === artifactName
    );

    if (!artifact) {
      return null;
    }

    // Download the artifact (returns a zip file)
    const { data: zipData } = await octokit.rest.actions.downloadArtifact({
      owner: TARGET_OWNER,
      repo: TARGET_REPO,
      artifact_id: artifact.id,
      archive_format: "zip",
    });

    // Extract the JSON file from the zip
    const zip = new AdmZip(Buffer.from(zipData as ArrayBuffer));
    const zipEntries = zip.getEntries();

    // Find the JSON file in the zip
    const jsonEntry = zipEntries.find((entry) => entry.entryName.endsWith(".json"));

    if (!jsonEntry) {
      return null;
    }

    // Return the JSON content as a string
    return jsonEntry.getData().toString("utf8");
  } catch (error) {
    console.error(`Failed to download artifact ${artifactName}:`, error);
    return null;
  }
}

export async function getWorkflowRunStatus(
  octokit: Octokit,
  runId: number
) {
  const { data } = await octokit.rest.actions.getWorkflowRun({
    owner: TARGET_OWNER,
    repo: TARGET_REPO,
    run_id: runId,
  });

  return {
    id: data.id,
    status: data.status,
    conclusion: data.conclusion,
    started_at: data.run_started_at,
    completed_at: data.updated_at,
    html_url: data.html_url,
    run_number: data.run_number,
    created_at: data.created_at,
  };
}

export async function listWorkflowRuns(
  octokit: Octokit,
  page: number = 1,
  perPage: number = 20,
  status?: string
) {
  const params: {
    owner: string;
    repo: string;
    workflow_id: string;
    page: number;
    per_page: number;
    status?: "queued" | "in_progress" | "completed";
  } = {
    owner: TARGET_OWNER,
    repo: TARGET_REPO,
    workflow_id: "mvp_v1point4.yml",
    page,
    per_page: perPage,
  };

  if (status && ["queued", "in_progress", "completed"].includes(status)) {
    params.status = status as "queued" | "in_progress" | "completed";
  }

  const { data } = await octokit.rest.actions.listWorkflowRuns(params);

  return {
    total_count: data.total_count,
    workflow_runs: data.workflow_runs.map((run) => ({
      id: run.id,
      name: run.name,
      status: run.status,
      conclusion: run.conclusion,
      created_at: run.created_at,
      started_at: run.run_started_at,
      completed_at: run.updated_at,
      html_url: run.html_url,
      run_number: run.run_number,
    })),
  };
}
