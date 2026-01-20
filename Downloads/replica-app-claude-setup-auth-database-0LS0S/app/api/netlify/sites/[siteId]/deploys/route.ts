import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> | { siteId: string } }
) {
  const resolvedParams = await Promise.resolve(params);
  const { searchParams } = new URL(request.url);
  const connectionId = searchParams.get('connectionId');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Get the specific connection or find one that has access
  let connection: any = null;

  if (connectionId) {
    const { data } = await supabase
      .from('netlify_connections')
      .select('*')
      .eq('id', connectionId)
      .eq('user_id', user.id)
      .single();
    connection = data;
  } else {
    // Try to find a connection that has access to this site
    const { data: connections } = await supabase
      .from('netlify_connections')
      .select('*')
      .eq('user_id', user.id);

    if (connections) {
      for (const conn of connections) {
        try {
          const response = await fetch(
            `https://api.netlify.com/api/v1/sites/${resolvedParams.siteId}/deploys?per_page=20`,
            {
              headers: { Authorization: `Bearer ${conn.access_token}` },
            }
          );

          if (response.ok) {
            connection = conn;
            break;
          }
        } catch (e) {
          continue;
        }
      }
    }
  }

  if (!connection) {
    return NextResponse.json({ error: 'No valid Netlify connection found' }, { status: 400 });
  }

  try {
    const response = await fetch(
      `https://api.netlify.com/api/v1/sites/${resolvedParams.siteId}/deploys?per_page=20`,
      {
        headers: {
          Authorization: `Bearer ${connection.access_token}`,
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json(
        { error: error || 'Failed to fetch deploys' },
        { status: response.status }
      );
    }

    const deploys = await response.json();

    const formattedDeploys = deploys.map((deploy: any) => ({
      id: deploy.id,
      state: deploy.state, // 'ready', 'building', 'error', 'enqueued'
      url: deploy.ssl_url || deploy.url,
      deploy_url: deploy.deploy_ssl_url || deploy.deploy_url,
      created_at: deploy.created_at,
      published_at: deploy.published_at,
      updated_at: deploy.updated_at,
      branch: deploy.branch,
      commit_ref: deploy.commit_ref,
      commit_url: deploy.commit_url,
      title: deploy.title,
      context: deploy.context, // 'production', 'deploy-preview', 'branch-deploy'
      review_id: deploy.review_id, // PR number if deploy-preview
      framework: deploy.framework,
      error_message: deploy.error_message,
      deploy_time: deploy.deploy_time, // build time in seconds
    }));

    return NextResponse.json(formattedDeploys);

  } catch (error: any) {
    console.error('Error fetching deploys:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch deploys' },
      { status: 500 }
    );
  }
}