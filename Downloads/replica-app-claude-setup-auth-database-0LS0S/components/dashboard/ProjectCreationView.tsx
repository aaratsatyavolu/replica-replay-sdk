"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Github, Triangle, Globe, GitBranch, GitPullRequest, GitCommit, ExternalLink, RefreshCw, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Header } from "@/components/dashboard/Header";
import type { GitHubRepo, GitHubInstallation, Tables } from "@/types/database";
import { GITHUB_APP_SLUG } from "@/lib/constants";

interface RepoDetails {
  repository: {
    id: number;
    name: string;
    full_name: string;
    description: string | null;
    default_branch: string;
    private: boolean;
    language: string | null;
    html_url: string;
    updated_at: string;
  };
  branches: Array<{ name: string; sha: string; protected: boolean }>;
  pullRequests: Array<{
    number: number;
    title: string;
    state: string;
    head: string;
    base: string;
    user: string | undefined;
    created_at: string;
    updated_at: string;
    html_url: string;
  }>;
  commits: Array<{
    sha: string;
    message: string;
    author: string | undefined;
    date: string | undefined;
    html_url: string;
  }>;
  stats: {
    branches_count: number;
    open_prs_count: number;
    recent_commits_count: number;
  };
}

interface ProjectCreationViewProps {
  installations: GitHubInstallation[];
  vercelConnections: Tables<"vercel_connections">[];
  netlifyConnections?: Tables<"netlify_connections">[];
  projects: Tables<"projects">[];
}

export function ProjectCreationView({
  installations,
  vercelConnections,
  netlifyConnections = [],
  projects,
}: ProjectCreationViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);
  const [repoDetails, setRepoDetails] = useState<RepoDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Handle Vercel connection success - refresh page to show updated data
  useEffect(() => {
    const vercelConnected = searchParams?.get("vercel");
    if (vercelConnected === "connected") {
      // Refresh the page to get updated vercelConnections data
      router.refresh();
      // Clean up URL params
      const url = new URL(window.location.href);
      url.searchParams.delete("vercel");
      window.history.replaceState({}, "", url.toString());
    }
  }, [searchParams, router]);

  const fetchRepos = async () => {
    setLoading(true);
      try {
        const res = await fetch("/api/github/repos");
        const data = await res.json();
        setRepos(data);
      } catch (error) {
        console.error("Error fetching repos:", error);
      } finally {
        setLoading(false);
      }
  };

  useEffect(() => {
    fetchRepos();
  }, []);

  const handleSyncRepos = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/github/sync", {
        method: "POST",
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to sync repositories");
      }

      // Refresh the repos list after sync
      await fetchRepos();
    } catch (error: any) {
      console.error("Error syncing repos:", error);
      alert(error.message || "Failed to sync repositories");
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    async function fetchRepoDetails() {
      if (!selectedRepo) {
        setRepoDetails(null);
        return;
      }

      setLoadingDetails(true);
      try {
        const [owner, repo] = selectedRepo.full_name.split("/");
        // URL encode the owner and repo to handle special characters
        const encodedOwner = encodeURIComponent(owner);
        const encodedRepo = encodeURIComponent(repo);
        const res = await fetch(`/api/github/repos/${encodedOwner}/${encodedRepo}`);
        if (res.ok) {
          const data = await res.json();
          setRepoDetails(data);
        } else {
          console.error("Failed to fetch repo details");
          setRepoDetails(null);
        }
      } catch (error) {
        console.error("Error fetching repo details:", error);
        setRepoDetails(null);
      } finally {
        setLoadingDetails(false);
      }
    }

    fetchRepoDetails();
  }, [selectedRepo]);

  if (loading) {
    return (
      <>
        <Header title="Projects" />
        <div className="p-8">
          <div className="mx-auto max-w-4xl">
            <div className="animate-pulse">
              <div className="mb-4 h-8 w-48 rounded bg-gray-200" />
              <div className="mb-8 h-4 w-72 rounded bg-gray-200" />
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-lg bg-gray-100" />
                  ))}
                </div>
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-lg bg-gray-100" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header title="Projects" />
      <div className="p-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-gray-900">
              Create a Project
            </h1>
            <p className="mt-1 text-gray-600">
              Select a repository and link it to a deployment
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6">
            {/* GitHub Repos Column */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <Github className="h-4 w-4" />
                GitHub Repositories
              </h2>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleSyncRepos}
                    disabled={syncing}
                    className="h-8 px-3 text-xs"
                  >
                    {syncing ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        Syncing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3 h-3" />
                        Sync
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      window.location.href = `https://github.com/apps/${GITHUB_APP_SLUG}/installations/new`;
                    }}
                    className="h-8 px-3 text-xs"
                  >
                    <Plus className="w-3 h-3" />
                    Add
                  </Button>
                </div>
              </div>
              <div className="max-h-[400px] space-y-2 overflow-y-auto">
                {repos.length === 0 ? (
                  <p className="py-4 text-sm text-gray-500">
                    No repositories found. Make sure you&apos;ve granted access
                    to at least one repo.
                  </p>
                ) : (
                  repos.map((repo) => (
                    <div
                      key={repo.id}
                      className={`rounded-lg border p-4 transition-all ${
                        selectedRepo?.id === repo.id
                          ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                          : "border-gray-200 bg-white"
                      }`}
                    >
                      <button
                        onClick={() => setSelectedRepo(repo)}
                        className="w-full text-left"
                    >
                      <div className="font-medium text-gray-900">
                        {repo.full_name}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                        <span>{repo.default_branch}</span>
                        {repo.private && (
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">
                            Private
                          </span>
                        )}
                        {repo.language && (
                          <span className="text-xs text-gray-400">
                            {repo.language}
                          </span>
                        )}
                      </div>
                    </button>
                      <div className="mt-2 pt-2 border-t border-gray-100">
                        <Link
                          href={`/repos/${encodeURIComponent(repo.full_name)}`}
                          className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <GitPullRequest className="w-3 h-3" />
                          View PRs
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Vercel Projects Column */}
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                <Triangle className="h-4 w-4" />
                Vercel Projects
              </h2>
              {vercelConnections.length > 0 ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-gray-200 bg-white p-4">
                    <div className="mb-2 text-sm font-medium text-gray-900">
                      Connected to Vercel
                    </div>
                    {vercelConnections[0].team_name && (
                      <div className="mb-3 text-xs text-gray-500">
                        {vercelConnections[0].team_name}
                        {vercelConnections.length > 1 &&
                          ` (+${vercelConnections.length - 1} more)`}
                      </div>
                    )}
                    <Link href="/vercel">
                      <Button variant="primary" className="w-full">
                        View Vercel Projects
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
                  <div className="mb-3 text-sm text-gray-600">
                    Connect your Vercel account to view projects and deployments
                  </div>
                  <Button
                    onClick={() => {
                      window.location.href = "/api/vercel/auth?next=/";
                    }}
                    variant="primary"
                    className="w-full"
                  >
                    Connect Vercel
                  </Button>
                </div>
              )}
            </div>

            {/* Netlify Sites Column */}
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                <Globe className="h-4 w-4 text-teal-500" />
                Netlify Sites
              </h2>
              {netlifyConnections.length > 0 ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-gray-200 bg-white p-4">
                    <div className="mb-2 text-sm font-medium text-gray-900">
                      Connected to Netlify
                    </div>
                    {netlifyConnections[0].account_name && (
                      <div className="mb-3 text-xs text-gray-500">
                        {netlifyConnections[0].account_name}
                        {netlifyConnections.length > 1 &&
                          ` (+${netlifyConnections.length - 1} more)`}
                      </div>
                    )}
                    <Link href="/netlify">
                      <Button variant="primary" className="w-full bg-teal-600 hover:bg-teal-700">
                        View Netlify Sites
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
                  <div className="mb-3 text-sm text-gray-600">
                    Connect your Netlify account to view sites and deployments
                  </div>
                  <Button
                    onClick={() => {
                      window.location.href = "/api/netlify/auth?next=/";
                    }}
                    variant="primary"
                    className="w-full bg-teal-600 hover:bg-teal-700"
                  >
                    Connect Netlify
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Selected repo details */}
          {selectedRepo && (
            <div className="mt-8 rounded-lg border border-gray-200 bg-white">
              <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
              <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {selectedRepo.full_name}
                    </h3>
                    {repoDetails?.repository.description && (
                      <p className="mt-1 text-sm text-gray-600">
                        {repoDetails.repository.description}
                      </p>
                    )}
                  </div>
                  <a
                    href={selectedRepo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                  >
                    View on GitHub
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {loadingDetails ? (
                <div className="p-6">
                  <div className="animate-pulse space-y-4">
                    <div className="h-4 w-32 rounded bg-gray-200" />
                    <div className="h-4 w-full rounded bg-gray-200" />
                    <div className="h-4 w-24 rounded bg-gray-200" />
                  </div>
                </div>
              ) : repoDetails ? (
                <div className="grid grid-cols-3 gap-6 p-6">
                  {/* Branches */}
                  <div>
                    <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                      <GitBranch className="h-4 w-4" />
                      Branches ({repoDetails.stats.branches_count})
                    </div>
                    <div className="max-h-48 space-y-1 overflow-y-auto">
                      {repoDetails.branches.slice(0, 10).map((branch) => (
                        <div
                          key={branch.name}
                          className="flex items-center justify-between rounded px-2 py-1 text-sm hover:bg-gray-50"
                        >
                          <span
                            className={
                              branch.name === repoDetails.repository.default_branch
                                ? "font-medium text-blue-600"
                                : "text-gray-600"
                            }
                          >
                            {branch.name}
                            {branch.name === repoDetails.repository.default_branch && (
                              <span className="ml-1 text-xs text-gray-500">
                                (default)
                              </span>
                            )}
                          </span>
                          {branch.protected && (
                            <span className="text-xs text-gray-400">🔒</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pull Requests */}
                  <div>
                    <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                      <GitPullRequest className="h-4 w-4" />
                      Open PRs ({repoDetails.stats.open_prs_count})
                    </div>
                    <div className="max-h-48 space-y-2 overflow-y-auto">
                      {repoDetails.pullRequests.length > 0 ? (
                        repoDetails.pullRequests.map((pr) => (
                          <a
                            key={pr.number}
                            href={pr.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded border border-gray-200 p-2 text-sm hover:border-blue-300 hover:bg-blue-50"
                          >
                            <div className="font-medium text-gray-900">
                              #{pr.number} {pr.title}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                              <span>{pr.head}</span>
                              <span>→</span>
                              <span>{pr.base}</span>
                            </div>
                            {pr.user && (
                              <div className="mt-1 text-xs text-gray-400">
                                by {pr.user}
                              </div>
                            )}
                          </a>
                        ))
                      ) : (
                        <p className="py-4 text-sm text-gray-500">
                          No open pull requests
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Recent Commits */}
                  <div>
                    <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                      <GitCommit className="h-4 w-4" />
                      Recent Commits ({repoDetails.stats.recent_commits_count})
                    </div>
                    <div className="max-h-48 space-y-2 overflow-y-auto">
                      {repoDetails.commits.map((commit) => (
                        <a
                          key={commit.sha}
                          href={commit.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block rounded border border-gray-200 p-2 text-sm hover:border-blue-300 hover:bg-blue-50"
                        >
                          <div className="font-mono text-xs text-gray-500">
                            {commit.sha.substring(0, 7)}
                          </div>
                          <div className="mt-1 truncate text-gray-900">
                            {commit.message.split("\n")[0]}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                            {commit.author && <span>{commit.author}</span>}
                            {commit.date && (
                              <span>
                                {new Date(commit.date).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-sm text-gray-500">
                  Failed to load repository details
                </div>
              )}

              <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Select Vercel project to continue...
                  </span>
                <Button disabled>Create Project</Button>
                </div>
              </div>
            </div>
          )}

          {/* Existing projects */}
          {projects.length > 0 && (
            <div className="mt-12">
              <h2 className="mb-4 text-lg font-medium">Your Projects</h2>
              <div className="space-y-2">
                {projects.map((project) => (
                  <div
                    key={project.id}
                    className="rounded-lg border border-gray-200 bg-white p-4"
                  >
                    <div className="font-medium">{project.name}</div>
                    <div className="text-sm text-gray-500">
                      {project.github_repo_full_name}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
