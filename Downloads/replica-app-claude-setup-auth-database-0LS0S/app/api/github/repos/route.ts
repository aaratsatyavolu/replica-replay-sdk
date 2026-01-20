import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInstallationOctokit } from "@/lib/github";
import type { Tables } from "@/types/database";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: installations } = await supabase
    .from("github_installations")
    .select("*")
    .eq("user_id", user.id)
    .is("suspended_at", null);

  if (!installations || installations.length === 0) {
    return NextResponse.json([]);
  }

  const allRepos = [];

  for (const installation of installations as Tables<"github_installations">[]) {
    try {
      const octokit = await getInstallationOctokit(installation.installation_id);

      const { data } = await octokit.rest.apps.listReposAccessibleToInstallation(
        {
          per_page: 100,
        }
      );

      const reposWithInstallation = data.repositories.map((repo) => ({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        private: repo.private,
        default_branch: repo.default_branch,
        html_url: repo.html_url,
        description: repo.description,
        language: repo.language,
        installation_id: installation.id,
        installation_account: installation.account_login,
      }));

      allRepos.push(...reposWithInstallation);
    } catch (error) {
      console.error(
        `Error fetching repos for installation ${installation.installation_id}:`,
        error
      );
    }
  }

  return NextResponse.json(allRepos);
}
