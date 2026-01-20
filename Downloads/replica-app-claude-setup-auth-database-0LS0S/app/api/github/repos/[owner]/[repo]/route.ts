import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";
import type { Tables } from "@/types/database";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ owner: string; repo: string }> | { owner: string; repo: string } }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Handle both sync and async params (Next.js 14 vs 15)
  const resolvedParams = await Promise.resolve(params);
  // Decode URL-encoded params (they come encoded from the client)
  const owner = decodeURIComponent(resolvedParams.owner);
  const repo = decodeURIComponent(resolvedParams.repo);
  const repoFullName = `${owner}/${repo}`;

  try {
    // Get user's installations
    const { data: installations } = await supabase
      .from("github_installations")
      .select("*")
      .eq("user_id", user.id)
      .is("suspended_at", null);

    if (!installations || installations.length === 0) {
      return NextResponse.json(
        { error: "No GitHub installations found" },
        { status: 404 }
      );
    }

    // Find the installation that has access to this repo
    let repoData = null;
    let installationId = null;
    let octokit = null;

    for (const installation of installations as Tables<"github_installations">[]) {
      try {
        const installationOctokit = await getInstallationOctokit(
          installation.installation_id
        );

        // Try to get the repo to verify access
        const { data: repoInfo } =
          await installationOctokit.rest.repos.get({
            owner,
            repo,
          });

        // If we got here, this installation has access
        repoData = repoInfo;
        installationId = installation.installation_id;
        octokit = installationOctokit;
        break;
      } catch (error) {
        // This installation doesn't have access, try next one
        continue;
      }
    }

    if (!octokit || !repoData) {
      return NextResponse.json(
        { error: "Repository not found or no access" },
        { status: 404 }
      );
    }

    // Fetch branches, PRs, and commits in parallel
    const [branchesResponse, prsResponse, commitsResponse] = await Promise.all([
      // Get all branches
      octokit.rest.repos.listBranches({
        owner,
        repo,
        per_page: 30,
      }),
      // Get open pull requests
      octokit.rest.pulls.list({
        owner,
        repo,
        state: "open",
        per_page: 10,
      }),
      // Get recent commits
      octokit.rest.repos.listCommits({
        owner,
        repo,
        per_page: 10,
      }),
    ]);

    // Format the response
    const branches = branchesResponse.data.map((branch) => ({
      name: branch.name,
      sha: branch.commit.sha,
      protected: branch.protected,
    }));

    const pullRequests = prsResponse.data.map((pr) => ({
      number: pr.number,
      title: pr.title,
      state: pr.state,
      head: pr.head.ref,
      base: pr.base.ref,
      user: pr.user?.login,
      created_at: pr.created_at,
      updated_at: pr.updated_at,
      html_url: pr.html_url,
    }));

    const commits = commitsResponse.data.map((commit) => ({
      sha: commit.sha,
      message: commit.commit.message,
      author: commit.commit.author?.name || commit.author?.login,
      date: commit.commit.author?.date,
      html_url: commit.html_url,
    }));

    return NextResponse.json({
      repository: {
        id: repoData.id,
        name: repoData.name,
        full_name: repoData.full_name,
        description: repoData.description,
        default_branch: repoData.default_branch,
        private: repoData.private,
        language: repoData.language,
        html_url: repoData.html_url,
        updated_at: repoData.updated_at,
      },
      branches,
      pullRequests,
      commits,
      stats: {
        branches_count: branches.length,
        open_prs_count: pullRequests.length,
        recent_commits_count: commits.length,
      },
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    console.error(`Error fetching repo details for ${repoFullName}:`, errorMessage);
    return NextResponse.json(
      { error: "Failed to fetch repository details", details: errorMessage },
      { status: 500 }
    );
  }
}
