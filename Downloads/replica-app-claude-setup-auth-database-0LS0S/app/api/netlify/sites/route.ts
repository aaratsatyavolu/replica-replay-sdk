import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Get user's Netlify connections
  const { data: connections } = await supabase
    .from('netlify_connections')
    .select('*')
    .eq('user_id', user.id);

  if (!connections || connections.length === 0) {
    return NextResponse.json({ error: 'No Netlify connection found' }, { status: 400 });
  }

  const allSites: any[] = [];

  for (const connection of connections) {
    try {
      const response = await fetch('https://api.netlify.com/api/v1/sites', {
        headers: {
          Authorization: `Bearer ${connection.access_token}`,
        },
      });

      if (!response.ok) {
        console.error(`Failed to fetch sites for connection ${connection.id}`);
        continue;
      }

      const sites = await response.json();

      const sitesWithConnection = sites.map((site: any) => ({
        id: site.id,
        name: site.name,
        url: site.url,
        ssl_url: site.ssl_url,
        admin_url: site.admin_url,
        screenshot_url: site.screenshot_url,
        created_at: site.created_at,
        updated_at: site.updated_at,
        published_deploy: site.published_deploy ? {
          id: site.published_deploy.id,
          state: site.published_deploy.state,
          url: site.published_deploy.ssl_url || site.published_deploy.url,
          created_at: site.published_deploy.created_at,
          published_at: site.published_deploy.published_at,
          branch: site.published_deploy.branch,
          commit_ref: site.published_deploy.commit_ref,
        } : null,
        repo: site.build_settings ? {
          provider: site.build_settings.provider,
          repo_url: site.build_settings.repo_url,
          repo_branch: site.build_settings.repo_branch,
          repo_path: site.build_settings.repo_path,
        } : null,
        connection_id: connection.id,
        account_name: connection.account_name,
      }));

      allSites.push(...sitesWithConnection);
    } catch (error) {
      console.error(`Error fetching sites for connection ${connection.id}:`, error);
    }
  }

  // Sort by most recently updated
  allSites.sort((a, b) => 
    new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );

  return NextResponse.json(allSites);
}