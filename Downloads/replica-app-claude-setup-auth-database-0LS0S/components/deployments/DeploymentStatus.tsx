"use client";

import { useState, useEffect } from "react";
import { Loader2, CheckCircle, XCircle, ExternalLink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface DeploymentStatusProps {
  deploymentId: string;
  onDelete: () => void;
}

interface Deployment {
  id: string;
  status: "pending" | "building" | "ready" | "failed" | "cancelled" | "deleted";
  status_message?: string;
  vercel_deployment_url?: string;
  created_at: string;
  ready_at?: string;
}

export function DeploymentStatus({
  deploymentId,
  onDelete,
}: DeploymentStatusProps) {
  const [deployment, setDeployment] = useState<Deployment | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`/api/deployments/preview/${deploymentId}`);
      if (res.ok) {
        const data = await res.json();
        setDeployment(data);
        return data.status;
      }
    } catch (e) {
      console.error("Failed to fetch deployment status:", e);
    }
    return null;
  };

  useEffect(() => {
    // Initial fetch
    fetchStatus().then(() => setLoading(false));

    // Poll while building
    const interval = setInterval(async () => {
      const status = await fetchStatus();
      if (status && !["pending", "building"].includes(status)) {
        clearInterval(interval);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [deploymentId]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetch(`/api/deployments/preview/${deploymentId}`, {
        method: "DELETE",
      });
      onDelete();
    } catch (e) {
      console.error("Failed to delete deployment:", e);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-gray-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading...
      </div>
    );
  }

  if (!deployment) {
    return <div className="text-red-600">Failed to load deployment status</div>;
  }

  return (
    <div className="space-y-3">
      {/* Status indicator */}
      <div className="flex items-center gap-2">
        {deployment.status === "pending" && (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-yellow-500" />
            <span className="text-yellow-700">Queued...</span>
          </>
        )}
        {deployment.status === "building" && (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
            <span className="text-blue-700">Building...</span>
          </>
        )}
        {deployment.status === "ready" && (
          <>
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span className="text-green-700">Ready</span>
          </>
        )}
        {deployment.status === "failed" && (
          <>
            <XCircle className="w-4 h-4 text-red-500" />
            <span className="text-red-700">Failed</span>
          </>
        )}
        {deployment.status === "cancelled" && (
          <>
            <XCircle className="w-4 h-4 text-gray-500" />
            <span className="text-gray-700">Cancelled</span>
          </>
        )}
      </div>

      {/* Error message */}
      {deployment.status_message && deployment.status === "failed" && (
        <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
          {deployment.status_message}
        </div>
      )}

      {/* Preview URL */}
      {deployment.vercel_deployment_url && deployment.status === "ready" && (
        <div className="flex items-center gap-3">
          <a
            href={deployment.vercel_deployment_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-blue-600 hover:underline text-sm"
          >
            {deployment.vercel_deployment_url}
            <ExternalLink className="w-3 h-3" />
          </a>

          <Button
            variant="outline"
            onClick={handleDelete}
            disabled={deleting}
            className="text-gray-500 hover:text-red-600"
          >
            {deleting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
          </Button>
        </div>
      )}

      {/* Retry button for failed deployments */}
      {deployment.status === "failed" && (
        <Button variant="outline" onClick={onDelete}>
          Try Again
        </Button>
      )}
    </div>
  );
}
