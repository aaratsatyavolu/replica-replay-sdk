"use client";

import { useState, useEffect } from "react";
import { DeploymentCard } from "./DeploymentCard";
import { Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface Deployment {
  id: string;
  name: string;
  url: string | null;
  state: string;
  target: string;
  createdAt: number;
  source: string;
  meta: {
    githubCommitRef?: string;
    githubCommitMessage?: string;
    githubCommitAuthorName?: string;
    githubPrId?: string;
  };
}

interface DeploymentListProps {
  projectId: string;
  projectName: string;
  connectionId: string;
  onBack: () => void;
  onSelectDeployment?: (deployment: Deployment) => void;
}

export function DeploymentList({
  projectId,
  projectName,
  connectionId,
  onBack,
  onSelectDeployment,
}: DeploymentListProps) {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDeployments() {
      try {
        const res = await fetch(
          `/api/vercel/projects/${encodeURIComponent(projectId)}/deployments?connectionId=${connectionId}`
        );
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to fetch deployments");
        }
        const data = await res.json();
        setDeployments(data);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    fetchDeployments();
  }, [projectId, connectionId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <div>
          <h2 className="text-lg font-medium">{projectName}</h2>
          <p className="text-sm text-gray-500">Select a deployment</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg mb-4">
          {error}
        </div>
      )}

      {deployments.length === 0 ? (
        <div className="p-8 text-center text-gray-500">No deployments found</div>
      ) : (
        <div className="space-y-3">
          {deployments.map((deployment) => (
            <DeploymentCard
              key={deployment.id}
              deployment={deployment}
              onClick={() => onSelectDeployment?.(deployment)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
