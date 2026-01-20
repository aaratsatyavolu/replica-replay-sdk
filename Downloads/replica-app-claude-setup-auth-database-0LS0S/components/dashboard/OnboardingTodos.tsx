"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Github, Triangle, Globe, CheckCircle, Circle, Cloud } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Header } from "@/components/dashboard/Header";
import { GITHUB_APP_SLUG } from "@/lib/constants";
import type { GitHubInstallation } from "@/types/database";

interface OnboardingTodosProps {
  hasGitHub: boolean;
  hasVercel: boolean;
  hasNetlify: boolean;
  installations: GitHubInstallation[];
  vercelConnections?: Array<{
    id: string;
    team_name: string | null;
    team_id: string | null;
  }>;
  netlifyConnections?: Array<{
    id: string;
    account_name: string | null;
    account_id: string | null;
  }>;
}

export function OnboardingTodos({
  hasGitHub,
  hasVercel,
  hasNetlify,
  installations,
  vercelConnections = [],
  netlifyConnections = [],
}: OnboardingTodosProps) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const hasDeploymentPlatform = hasVercel || hasNetlify;
  const completedCount = [hasGitHub, hasDeploymentPlatform].filter(Boolean).length;

  const handleConnectGitHub = () => {
    window.location.href = `https://github.com/apps/${GITHUB_APP_SLUG}/installations/new`;
  };

  const handleSyncGitHub = async () => {
    setSyncing(true);
    try {
      const response = await fetch("/api/github/sync", {
        method: "POST",
      });
      
      const data = await response.json();
      
      if (response.ok) {
        console.log("Sync successful:", data);
        // Refresh the page to show synced installations
        router.refresh();
      } else {
        console.error("Failed to sync installations - Full response:", data);
        const errorDetails = data.details 
          ? (typeof data.details === 'string' ? data.details : JSON.stringify(data.details))
          : data.error || "Unknown error";
        alert(`Failed to sync: ${data.error || "Unknown error"}\n\nDetails: ${errorDetails}\n\nCheck server logs for more info.`);
      }
    } catch (error) {
      console.error("Error syncing installations:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      alert(`Network error: ${errorMessage}\n\nMake sure the server is running and check server logs.`);
    } finally {
      setSyncing(false);
    }
  };

  const handleConnectVercel = () => {
    window.location.href = "/api/vercel/auth?next=/";
  };

  const handleConnectNetlify = () => {
    window.location.href = "/api/netlify/auth?next=/";
  };

  return (
    <>
      <Header title="Get Started" />
      <div className="p-8">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-gray-900">Get Started</h1>
            <p className="mt-1 text-gray-600">
              Complete these steps to run your first simulation
            </p>
          </div>

          {/* Progress bar */}
          <div className="mb-6">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span>{completedCount} of 2 complete</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full bg-green-500 transition-all duration-500"
                style={{ width: `${(completedCount / 2) * 100}%` }}
              />
            </div>
          </div>

          {/* To-do cards */}
          <div className="space-y-4">
            {/* GitHub Card */}
            <div
              className={`rounded-lg border p-6 transition-all ${
                hasGitHub
                  ? "border-green-200 bg-green-50"
                  : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`mt-0.5 ${hasGitHub ? "text-green-500" : "text-gray-300"}`}
                >
                  {hasGitHub ? (
                    <CheckCircle className="h-6 w-6" />
                  ) : (
                    <Circle className="h-6 w-6" />
                  )}
                </div>

                <div className="flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <Github
                      className={`h-5 w-5 ${hasGitHub ? "text-green-700" : "text-gray-400"}`}
                    />
                    <h3
                      className={`font-medium ${hasGitHub ? "text-green-700" : "text-gray-900"}`}
                    >
                      Connect GitHub
                    </h3>
                    {hasGitHub && (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                        Connected
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    Install the Replica app on your repositories to enable
                    simulation triggers
                  </p>

                  {/* Show connected account info */}
                  {hasGitHub && installations.length > 0 && (
                    <div className="mt-3 flex items-center gap-2">
                      {installations[0].account_avatar_url && (
                        <img
                          src={installations[0].account_avatar_url}
                          alt=""
                          className="h-5 w-5 rounded-full"
                        />
                      )}
                      <span className="text-sm text-gray-600">
                        {installations[0].account_login}
                      </span>
                      {installations.length > 1 && (
                        <span className="text-sm text-gray-400">
                          +{installations.length - 1} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {!hasGitHub && (
                  <div className="flex gap-2">
                    <Button onClick={handleConnectGitHub}>Connect GitHub</Button>
                    <Button 
                      onClick={handleSyncGitHub} 
                      variant="outline"
                      loading={syncing}
                      title="Sync existing installations from GitHub"
                    >
                      Sync
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Deployment Platform Card */}
            <div
              className={`rounded-lg border p-6 transition-all ${
                hasDeploymentPlatform
                  ? "border-green-200 bg-green-50"
                  : !hasGitHub
                    ? "border-gray-200 bg-gray-50 opacity-60"
                    : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`mt-0.5 ${hasDeploymentPlatform ? "text-green-500" : "text-gray-300"}`}
                >
                  {hasDeploymentPlatform ? (
                    <CheckCircle className="h-6 w-6" />
                  ) : (
                    <Circle className="h-6 w-6" />
                  )}
                </div>

                <div className="flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <Cloud
                      className={`h-5 w-5 ${hasDeploymentPlatform ? "text-green-700" : "text-gray-400"}`}
                    />
                    <h3
                      className={`font-medium ${hasDeploymentPlatform ? "text-green-700" : "text-gray-900"}`}
                    >
                      Connect Deployment Platform
                    </h3>
                    {hasDeploymentPlatform && (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                        Connected
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    Link your deployment platform for automatic preview URL
                    detection
                  </p>
                  
                  {/* Show connected platforms */}
                  {hasDeploymentPlatform && (
                    <div className="flex items-center gap-4 mt-3">
                      {hasVercel && vercelConnections.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Triangle className="w-4 h-4 text-black" fill="black" />
                          <span className="text-sm text-gray-600">
                            {vercelConnections[0].team_name || "Personal Account"}
                          </span>
                          {vercelConnections.length > 1 && (
                            <span className="text-sm text-gray-400">
                              +{vercelConnections.length - 1} more
                            </span>
                          )}
                        </div>
                      )}
                      {hasNetlify && netlifyConnections.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-teal-500" />
                          <span className="text-sm text-gray-600">
                            {netlifyConnections[0].account_name || "Netlify"}
                          </span>
                          {netlifyConnections.length > 1 && (
                            <span className="text-sm text-gray-400">
                              +{netlifyConnections.length - 1} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {!hasDeploymentPlatform && (
                  <div className="flex gap-2">
                    <Button onClick={handleConnectVercel} disabled={!hasGitHub} variant="outline" className="text-xs">
                      <Triangle className="w-4 h-4 mr-1" />
                      Vercel
                    </Button>
                    <Button onClick={handleConnectNetlify} disabled={!hasGitHub}>
                      <Globe className="w-4 h-4 mr-1" />
                      Netlify
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <p className="mt-8 text-sm text-gray-500">
            Using a different deployment platform?{" "}
            <a href="/settings" className="underline">
              Configure manually
            </a>
          </p>
        </div>
      </div>
    </>
  );
}
