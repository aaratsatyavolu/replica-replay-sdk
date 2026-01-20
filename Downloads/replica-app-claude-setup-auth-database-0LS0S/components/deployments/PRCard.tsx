"use client";

import { useState } from "react";
import { GitPullRequest, GitBranch, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DeploymentStatus } from "./DeploymentStatus";
import { cn } from "@/lib/utils";

interface PR {
  id: number;
  number: number;
  title: string;
  branch: string;
  baseBranch: string;
  sha: string;
  author: {
    login: string;
    avatar_url: string;
  };
  createdAt: string;
  updatedAt: string;
  isDraft: boolean;
  installation_id: string;
}

interface PRCardProps {
  pr: PR;
  repoFullName: string;
}

export function PRCard({ pr, repoFullName }: PRCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [deployment, setDeployment] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDeploy = async () => {
    setDeploying(true);
    setError(null);

    try {
      const res = await fetch("/api/deployments/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoFullName,
          branch: pr.branch,
          prNumber: pr.number,
          sha: pr.sha,
          installationId: pr.installation_id,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Deployment failed");
      }

      const data = await res.json();
      setDeployment(data);
      setExpanded(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDeploying(false);
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg bg-white overflow-hidden">
      {/* PR Header - Clickable */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-start gap-3">
          <GitPullRequest
            className={cn(
              "w-5 h-5 mt-0.5",
              pr.isDraft ? "text-gray-400" : "text-green-600"
            )}
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900 truncate">
                {pr.title}
              </span>
              <span className="text-gray-500 text-sm">#{pr.number}</span>
              {pr.isDraft && (
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                  Draft
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <GitBranch className="w-3 h-3" />
                {pr.branch}
              </span>
              <span>→</span>
              <span>{pr.baseBranch}</span>
            </div>

            <div className="flex items-center gap-2 mt-2">
              {pr.author.avatar_url && (
                <img
                  src={pr.author.avatar_url}
                  alt=""
                  className="w-4 h-4 rounded-full"
                />
              )}
              <span className="text-xs text-gray-500">
                {pr.author.login} • Updated{" "}
                {new Date(pr.updatedAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </button>

      {/* Expanded Content */}
      {expanded && (
        <div className="border-t border-gray-100 p-4 bg-gray-50">
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          {deployment ? (
            <DeploymentStatus
              deploymentId={deployment.id}
              onDelete={() => setDeployment(null)}
            />
          ) : (
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Deploy this branch to get a preview URL
              </div>
              <Button onClick={handleDeploy} disabled={deploying}>
                {deploying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Deploying...
                  </>
                ) : (
                  "Deploy to Vercel"
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
