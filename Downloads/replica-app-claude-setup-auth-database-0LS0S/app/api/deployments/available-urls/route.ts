import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const allUrls: Array<{
    id: string;
    url: string;
    label: string;
    source: string;
    created_at?: string;
  }> = [];

  // 1. Get preview deployments (Replica deployments)
  const { data: deployments } = await supabase
    .from('preview_deployments')
    .select('id, vercel_deployment_url, github_repo_full_name, github_branch, github_pr_number, status, created_at')
    .eq('user_id', user.id)
    .eq('status', 'ready')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(50);

  (deployments || [])
    .filter((d) => d.vercel_deployment_url)
    .forEach((d) => {
      allUrls.push({
        id: d.id,
        url: d.vercel_deployment_url,
        label: `${d.github_repo_full_name}${d.github_pr_number ? ` (PR #${d.github_pr_number})` : ` (${d.github_branch})`} - Replica`,
        source: 'replica',
        created_at: d.created_at,
      });
    });

  // 2. Get Vercel deployments
  const { data: vercelConnections } = await supabase
    .from('vercel_connections')
    .select('id, access_token, team_id')
    .eq('user_id', user.id);

  if (vercelConnections) {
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

          // Get deployments for each project
          for (const project of projects.slice(0, 10)) {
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
                  .filter((d: any) => d.url && d.readyState === 'READY')
                  .forEach((d: any) => {
                    allUrls.push({
                      id: `vercel-${d.uid}`,
                      url: `https://${d.url}`,
                      label: `${project.name} - ${d.target || 'preview'} - Vercel`,
                      source: 'vercel',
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

  // 3. Get Netlify deployments
  const { data: netlifyConnections } = await supabase
    .from('netlify_connections')
    .select('id, access_token')
    .eq('user_id', user.id);

  if (netlifyConnections) {
    for (const connection of netlifyConnections) {
      try {
        const sitesRes = await fetch('https://api.netlify.com/api/v1/sites', {
          headers: {
            Authorization: `Bearer ${connection.access_token}`,
          },
        });

        if (sitesRes.ok) {
          const sites = await sitesRes.json();

          for (const site of sites.slice(0, 20)) {
            // Add published deploy URL
            if (site.ssl_url || site.url) {
              allUrls.push({
                id: `netlify-site-${site.id}`,
                url: site.ssl_url || site.url,
                label: `${site.name} - Production - Netlify`,
                source: 'netlify',
              });
            }

            // Get recent deploys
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
                  .filter((d: any) => d.deploy_ssl_url || d.deploy_url)
                  .forEach((d: any) => {
                    const context = d.context || 'preview';
                    allUrls.push({
                      id: `netlify-deploy-${d.id}`,
                      url: d.deploy_ssl_url || d.deploy_url,
                      label: `${site.name} - ${context}${d.review_id ? ` (PR #${d.review_id})` : ''} - Netlify`,
                      source: 'netlify',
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

  // Sort by created_at (most recent first), then by source
  allUrls.sort((a, b) => {
    if (a.created_at && b.created_at) {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (a.created_at) return -1;
    if (b.created_at) return 1;
    return 0;
  });

  // Remove duplicates by URL
  const uniqueUrls = Array.from(
    new Map(allUrls.map((item) => [item.url, item])).values()
  );

  return NextResponse.json(uniqueUrls);
}