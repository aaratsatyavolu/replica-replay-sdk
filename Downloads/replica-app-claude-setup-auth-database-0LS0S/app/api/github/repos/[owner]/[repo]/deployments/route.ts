import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ owner: string; repo: string }> | { owner: string; repo: string } }
) {
  const { searchParams } = new URL(request.url);
  const branch = searchParams.get('branch');
  const prNumber = searchParams.get('prNumber');

  const resolvedParams = await Promise.resolve(params);
  const owner = decodeURIComponent(resolvedParams.owner);
  const repo = decodeURIComponent(resolvedParams.repo);
  const repoFullName = `${owner}/${repo}`;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const deployments: Array<{
    id: string;
    url: string;
    label: string;
    source: 'replica' | 'vercel' | 'netlify';
    status: string;
    created_at: string;
  }> = [];

  // 1. Get preview deployments from our database
  let query = supabase
    .from('preview_deployments')
    .select('id, vercel_deployment_url, status, github_pr_number, github_branch, created_at')
    .eq('user_id', user.id)
    .eq('github_repo_full_name', repoFullName)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(20);

  if (prNumber) {
    query = query.eq('github_pr_number', parseInt(prNumber));
  } else if (branch) {
    query = query.eq('github_branch', branch);
  }

  const { data: previewDeployments } = await query;

  (previewDeployments || [])
    .filter((d) => d.vercel_deployment_url)
    .forEach((d) => {
      deployments.push({
        id: d.id,
        url: d.vercel_deployment_url,
        label: `Replica Deployment${d.github_pr_number ? ` (PR #${d.github_pr_number})` : ` (${d.github_branch})`}`,
        source: 'replica',
        status: d.status,
        created_at: d.created_at,
      });
    });

  // 2. Get Vercel deployments if connected
  const { data: vercelConnections } = await supabase
    .from('vercel_connections')
    .select('id, access_token, team_id')
    .eq('user_id', user.id);

  if (vercelConnections && vercelConnections.length > 0) {
    for (const connection of vercelConnections) {
      try {
        // Get projects
        const projectsUrl = connection.team_id
          ? `https://api.vercel.com/v9/projects?teamId=${connection.team_id}`
          : 'https://api.vercel.com/v9/projects';

        const projectsRes = await fetch(projectsUrl, {
          headers: {
            Authorization: `Bearer ${connection.access_token}`,
          },
        });

        if (projectsRes.ok) {
          const projectsData = await projectsRes.json();
          const projects = projectsData.projects || [];

          // Find projects that match this repo
          const matchingProjects = projects.filter((p: any) => {
            const link = p.link;
            if (!link) return false;
            // Check if repo URL matches (GitHub)
            if (link.type === 'github') {
              const repoUrl = `${link.repo}/${link.repoId}`;
              return link.repo === repo || link.repo === repoFullName;
            }
            return false;
          });

          // Get deployments for matching projects
          for (const project of matchingProjects.slice(0, 5)) {
            try {
              const deploymentsUrl = connection.team_id
                ? `https://api.vercel.com/v6/deployments?projectId=${project.id}&teamId=${connection.team_id}&limit=10`
                : `https://api.vercel.com/v6/deployments?projectId=${project.id}&limit=10`;

              const deploymentsRes = await fetch(deploymentsUrl, {
                headers: {
                  Authorization: `Bearer ${connection.access_token}`,
                },
              });

              if (deploymentsRes.ok) {
                const deploymentsData = await deploymentsRes.json();
                const vercelDeployments = deploymentsData.deployments || [];

                vercelDeployments
                  .filter((d: any) => {
                    if (!d.url || d.readyState !== 'READY') return false;
                    if (prNumber && d.meta?.githubPrId !== parseInt(prNumber)) return false;
                    if (branch && d.meta?.githubCommitRef !== branch) return false;
                    return true;
                  })
                  .forEach((d: any) => {
                    deployments.push({
                      id: `vercel-${d.uid}`,
                      url: `https://${d.url}`,
                      label: `${project.name} - ${d.target || 'preview'}${d.meta?.githubPrId ? ` (PR #${d.meta.githubPrId})` : ''} - Vercel`,
                      source: 'vercel',
                      status: 'ready',
                      created_at: d.createdAt,
                    });
                  });
              }
            } catch (e) {
              console.error(`Error fetching deployments for project ${project.id}:`, e);
            }
          }
        }
      } catch (e) {
        console.error(`Error fetching Vercel projects for connection ${connection.id}:`, e);
      }
    }
  }

  // 3. Get Netlify deployments if connected
  const { data: netlifyConnections } = await supabase
    .from('netlify_connections')
    .select('id, access_token')
    .eq('user_id', user.id);

  if (netlifyConnections && netlifyConnections.length > 0) {
    for (const connection of netlifyConnections) {
      try {
        const sitesRes = await fetch('https://api.netlify.com/api/v1/sites', {
          headers: {
            Authorization: `Bearer ${connection.access_token}`,
          },
        });

        if (sitesRes.ok) {
          const sites = await sitesRes.json();

          // Find sites that match this repo
          const matchingSites = sites.filter((site: any) => {
            if (!site.build_settings?.repo_url) return false;
            const repoUrl = site.build_settings.repo_url;
            return repoUrl.includes(`/${repo}.git`) || repoUrl.includes(`/${repoFullName}`);
          });

          for (const site of matchingSites.slice(0, 5)) {
            try {
              const deploysRes = await fetch(
                `https://api.netlify.com/api/v1/sites/${site.id}/deploys?per_page=10`,
                {
                  headers: {
                    Authorization: `Bearer ${connection.access_token}`,
                  },
                }
              );

              if (deploysRes.ok) {
                const deploys = await deploysRes.json();

                deploys
                  .filter((d: any) => {
                    if (!d.deploy_ssl_url && !d.deploy_url) return false;
                    if (d.state !== 'ready') return false;
                    if (prNumber && d.review_id !== parseInt(prNumber)) return false;
                    if (branch && d.branch !== branch) return false;
                    return true;
                  })
                  .forEach((d: any) => {
                    deployments.push({
                      id: `netlify-${d.id}`,
                      url: d.deploy_ssl_url || d.deploy_url,
                      label: `${site.name} - ${d.context || 'preview'}${d.review_id ? ` (PR #${d.review_id})` : ''} - Netlify`,
                      source: 'netlify',
                      status: 'ready',
                      created_at: d.created_at,
                    });
                  });
              }
            } catch (e) {
              console.error(`Error fetching deploys for site ${site.id}:`, e);
            }
          }
        }
      } catch (e) {
        console.error(`Error fetching Netlify sites for connection ${connection.id}:`, e);
      }
    }
  }

  // Remove duplicates by URL
  const uniqueDeployments = Array.from(
    new Map(deployments.map((item) => [item.url, item])).values()
  );

  // Sort by created_at (most recent first)
  uniqueDeployments.sort((a, b) => {
    if (a.created_at && b.created_at) {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    return 0;
  });

  return NextResponse.json(uniqueDeployments);
}