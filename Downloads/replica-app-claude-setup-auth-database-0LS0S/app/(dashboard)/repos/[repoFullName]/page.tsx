import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PRList } from "@/components/deployments/PRList";
import { BranchList } from "@/components/deployments/BranchList";
import { ArrowLeft, GitPullRequest, GitBranch } from "lucide-react";
import Link from "next/link";

interface PageProps {
  params: Promise<{ repoFullName: string }> | { repoFullName: string };
}

export default async function RepoPRsPage({ params }: PageProps) {
  const resolvedParams = await Promise.resolve(params);
  const repoFullName = decodeURIComponent(resolvedParams.repoFullName);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch Vercel and Netlify connections for the user
  const [
    { data: vercelConnections },
    { data: netlifyConnections }
  ] = await Promise.all([
    supabase
      .from("vercel_connections")
      .select("id, team_name, team_id")
      .eq("user_id", user.id),
    supabase
      .from("netlify_connections")
      .select("id, account_name, account_id")
      .eq("user_id", user.id),
  ]);

  return (
    <div className="p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <Link
            href="/"
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          <h1 className="text-2xl font-semibold text-gray-900">
            {repoFullName}
          </h1>
          <p className="text-gray-600 mt-1">
            Deploy pull requests or branches to preview
          </p>
        </div>

        {/* Tabs for PRs and Branches */}
        <div className="space-y-6">
          {/* Pull Requests Section */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <GitPullRequest className="w-5 h-5 text-gray-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Pull Requests
              </h2>
            </div>
            <PRList
              repoFullName={repoFullName}
              vercelConnections={vercelConnections || []}
              netlifyConnections={netlifyConnections || []}
            />
          </div>

          {/* Branches Section */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <GitBranch className="w-5 h-5 text-gray-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Branches
              </h2>
            </div>
            <BranchList 
              repoFullName={repoFullName}
              vercelConnections={vercelConnections || []}
              netlifyConnections={netlifyConnections || []}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
