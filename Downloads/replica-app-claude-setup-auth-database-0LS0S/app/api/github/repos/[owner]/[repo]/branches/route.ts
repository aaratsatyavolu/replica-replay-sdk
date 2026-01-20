import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ owner: string; repo: string }> | { owner: string; repo: string } }
) {
  const resolvedParams = await Promise.resolve(params);
  const owner = decodeURIComponent(resolvedParams.owner);
  const repo = decodeURIComponent(resolvedParams.repo);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Find installation for this repo
  const { data: installations } = await supabase
    .from("github_installations")
    .select("*")
    .eq("user_id", user.id)
    .is("suspended_at", null);

  if (!installations || installations.length === 0) {
    return NextResponse.json(
      { error: "No GitHub installation found" },
      { status: 400 }
    );
  }

  // Try each installation until we find one with access to this repo
  for (const installation of installations) {
    try {
      const octokit = await getInstallationOctokit(installation.installation_id);

      const { data: branches } = await octokit.rest.repos.listBranches({
        owner,
        repo,
        per_page: 50,
      });

      const formattedBranches = branches.map((branch) => ({
        name: branch.name,
        sha: branch.commit.sha,
        protected: branch.protected,
        installation_id: installation.id,
      }));

      return NextResponse.json(formattedBranches);
    } catch (error: any) {
      // This installation doesn't have access to this repo, try next
      if (error.status === 404) continue;
      throw error;
    }
  }

  return NextResponse.json(
    { error: "No access to this repository" },
    { status: 403 }
  );
}
