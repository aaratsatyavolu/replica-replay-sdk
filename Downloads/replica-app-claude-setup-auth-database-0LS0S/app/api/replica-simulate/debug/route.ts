import { NextResponse } from 'next/server';
import { getInstallationOctokit } from '@/lib/github';

const REPLICA_INSTALLATION_ID = parseInt(process.env.REPLICA_GITHUB_INSTALLATION_ID || '0');

export async function GET() {
  if (!REPLICA_INSTALLATION_ID) {
    return NextResponse.json(
      { error: 'No installation ID configured' },
      { status: 500 }
    );
  }

  try {
    const octokit = await getInstallationOctokit(REPLICA_INSTALLATION_ID);

    const { data } = await octokit.rest.apps.listReposAccessibleToInstallation({
      per_page: 100,
    });

    return NextResponse.json({
      installation_id: REPLICA_INSTALLATION_ID,
      total_repos: data.total_count,
      repos: data.repositories.map((r) => ({
        name: r.full_name,
        private: r.private,
        permissions: r.permissions,
      })),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}