import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getInstallationOctokit } from '@/lib/github';

const TARGET_OWNER = 'runreplica';
const TARGET_REPO = 'replica-simulate';
const REPLICA_INSTALLATION_ID = parseInt(process.env.REPLICA_GITHUB_INSTALLATION_ID || '0');

// GET endpoint to get simulation status and results
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const resolvedParams = await Promise.resolve(params);
  const simulationId = resolvedParams.id;

  // Get simulation from database
  const { data: simulation, error: fetchError } = await supabase
    .from('simulations')
    .select('*')
    .eq('id', simulationId)
    .eq('user_id', user.id)
    .single();

  if (fetchError || !simulation) {
    return NextResponse.json(
      { success: false, error: 'Simulation not found' },
      { status: 404 }
    );
  }

  // If we have a workflow run ID, check its status via GitHub API
  if (simulation.github_workflow_run_id && REPLICA_INSTALLATION_ID) {
    try {
      const octokit = await getInstallationOctokit(REPLICA_INSTALLATION_ID);
      const { data: run } = await octokit.rest.actions.getWorkflowRun({
        owner: TARGET_OWNER,
        repo: TARGET_REPO,
        run_id: simulation.github_workflow_run_id,
      });

      // Map GitHub workflow status to our status
      const statusMap: Record<string, string> = {
        queued: 'pending',
        in_progress: 'running',
        completed: 'completed',
        waiting: 'running',
      };

      const newStatus = statusMap[run.status] || 'running';
      const conclusion = run.conclusion || null;

      // Determine workflow status based on conclusion
      let workflowStatus = newStatus;
      if (conclusion === 'success') {
        workflowStatus = 'completed';
      } else if (conclusion === 'failure' || conclusion === 'cancelled') {
        workflowStatus = conclusion === 'cancelled' ? 'cancelled' : 'failed';
      } else if (newStatus === 'running' || newStatus === 'pending') {
        workflowStatus = 'running';
      }

      const workflowRunUrl = run.html_url;
      const updatedAt = new Date().toISOString();

      // Update simulation status if it changed
      if (workflowStatus !== simulation.workflow_status) {
        const updateData: any = {
          workflow_status: workflowStatus,
          workflow_conclusion: conclusion,
          github_workflow_run_url: workflowRunUrl,
          updated_at: updatedAt,
        };

        if (workflowStatus === 'running' && !simulation.started_at) {
          updateData.started_at = updatedAt;
        }

        if (workflowStatus === 'completed' || workflowStatus === 'failed' || workflowStatus === 'cancelled') {
          if (!simulation.completed_at) {
            updateData.completed_at = updatedAt;
          }
        }

        await supabase
          .from('simulations')
          .update(updateData)
          .eq('id', simulationId);

        // Update local simulation object
        Object.assign(simulation, updateData);
      }

      // If workflow is completed, try to fetch results
      if (workflowStatus === 'completed' && !simulation.results_json) {
        try {
          // Try to get workflow run artifacts
          const { data: artifacts } = await octokit.rest.actions.listWorkflowRunArtifacts({
            owner: TARGET_OWNER,
            repo: TARGET_REPO,
            run_id: simulation.github_workflow_run_id,
          });

          // Look for results.json artifact
          const resultsArtifact = artifacts.artifacts.find((a: any) => a.name === 'results.json');
          if (resultsArtifact) {
            // Download the artifact
            const { data: download } = await octokit.rest.actions.downloadArtifact({
              owner: TARGET_OWNER,
              repo: TARGET_REPO,
              artifact_id: resultsArtifact.id,
              archive_format: 'zip',
            });

            // Parse the zip and extract results.json
            // Note: This is a simplified version - you may need to handle zip extraction
            // For now, we'll store the artifact URL and let the frontend handle it
            // or use a better approach with actual file parsing
          }
        } catch (artifactError) {
          console.error('Failed to fetch results artifact:', artifactError);
          // Continue without results for now
        }
      }
    } catch (error) {
      console.error('Failed to check workflow status:', error);
      // Return simulation as-is if GitHub API fails
    }
  }

  // If we don't have a workflow run ID yet, try to find it by matching workflow inputs
  if (!simulation.github_workflow_run_id && REPLICA_INSTALLATION_ID && simulation.workflow_status === 'running') {
    try {
      const octokit = await getInstallationOctokit(REPLICA_INSTALLATION_ID);
      
      // Get recent workflow runs
      const { data: runs } = await octokit.rest.actions.listWorkflowRuns({
        owner: TARGET_OWNER,
        repo: TARGET_REPO,
        workflow_id: 'mvp_v1point4.yml',
        per_page: 10,
      });

      // Try to match by creation time (within 5 minutes) and inputs
      const simCreatedAt = new Date(simulation.created_at).getTime();
      
      for (const run of runs.workflow_runs) {
        const runCreatedAt = new Date(run.created_at).getTime();
        const timeDiff = Math.abs(runCreatedAt - simCreatedAt);
        
        // If created within 5 minutes, it's likely our run
        if (timeDiff < 5 * 60 * 1000) {
          await supabase
            .from('simulations')
            .update({
              github_workflow_run_id: run.id,
              github_workflow_run_url: run.html_url,
            })
            .eq('id', simulationId);

          simulation.github_workflow_run_id = run.id;
          simulation.github_workflow_run_url = run.html_url;
          break;
        }
      }
    } catch (error) {
      console.error('Failed to find workflow run:', error);
    }
  }

  return NextResponse.json({
    success: true,
    simulation,
  });
}

// PATCH endpoint to update simulation (e.g., with results)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const resolvedParams = await Promise.resolve(params);
  const simulationId = resolvedParams.id;

  // Verify simulation belongs to user
  const { data: simulation } = await supabase
    .from('simulations')
    .select('id')
    .eq('id', simulationId)
    .eq('user_id', user.id)
    .single();

  if (!simulation) {
    return NextResponse.json(
      { success: false, error: 'Simulation not found' },
      { status: 404 }
    );
  }

  const body = await request.json();
  const { results_json, control_metrics, treatment_metrics, statistical_significance, workflow_status, error_message } = body;

  const updateData: any = {};
  if (results_json !== undefined) updateData.results_json = results_json;
  if (control_metrics !== undefined) updateData.control_metrics = control_metrics;
  if (treatment_metrics !== undefined) updateData.treatment_metrics = treatment_metrics;
  if (statistical_significance !== undefined) updateData.statistical_significance = statistical_significance;
  if (workflow_status !== undefined) updateData.workflow_status = workflow_status;
  if (error_message !== undefined) updateData.error_message = error_message;
  if (workflow_status === 'completed') {
    updateData.completed_at = new Date().toISOString();
  }

  const { data: updated, error } = await supabase
    .from('simulations')
    .update(updateData)
    .eq('id', simulationId)
    .select()
    .single();

  if (error) {
    console.error('Failed to update simulation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update simulation', details: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    simulation: updated,
  });
}