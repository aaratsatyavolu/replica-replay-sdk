"use client";

import {
  CheckCircle,
  Clock,
  XCircle,
  ExternalLink,
  GitBranch,
  Rocket,
} from "lucide-react";
import { cn } from "@/lib/utils";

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

interface DeploymentCardProps {
  deployment: Deployment;
  onClick?: () => void;
}

export function DeploymentCard({ deployment, onClick }: DeploymentCardProps) {
  const getStateInfo = (state: string) => {
    switch (state) {
      case "READY":
        return {
          icon: <CheckCircle className="w-4 h-4" />,
          color: "text-green-500",
          bg: "bg-green-50",
          label: "Ready",
        };
      case "BUILDING":
        return {
          icon: <Clock className="w-4 h-4 animate-spin" />,
          color: "text-yellow-500",
          bg: "bg-yellow-50",
          label: "Building",
        };
      case "QUEUED":
        return {
          icon: <Clock className="w-4 h-4" />,
          color: "text-gray-500",
          bg: "bg-gray-50",
          label: "Queued",
        };
      case "ERROR":
        return {
          icon: <XCircle className="w-4 h-4" />,
          color: "text-red-500",
          bg: "bg-red-50",
          label: "Error",
        };
      case "CANCELED":
        return {
          icon: <XCircle className="w-4 h-4" />,
          color: "text-gray-500",
          bg: "bg-gray-50",
          label: "Canceled",
        };
      default:
        return {
          icon: <Clock className="w-4 h-4" />,
          color: "text-gray-500",
          bg: "bg-gray-50",
          label: state,
        };
    }
  };

  const stateInfo = getStateInfo(deployment.state);
  const isProduction = deployment.target === "production";

  return (
    <button
      onClick={onClick}
      disabled={!deployment.url || deployment.state !== "READY"}
      className={cn(
        "w-full p-4 rounded-lg border text-left transition-all",
        deployment.url && deployment.state === "READY"
          ? "border-gray-200 bg-white hover:border-blue-500 hover:bg-blue-50"
          : "border-gray-100 bg-gray-50 cursor-not-allowed opacity-60"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Status and target */}
          <div className="flex items-center gap-2 mb-2">
            <span className={cn("flex items-center gap-1", stateInfo.color)}>
              {stateInfo.icon}
              <span className="text-sm">{stateInfo.label}</span>
            </span>
            {isProduction && (
              <span className="flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                <Rocket className="w-3 h-3" />
                Production
              </span>
            )}
            {deployment.meta.githubPrId && (
              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                PR #{deployment.meta.githubPrId}
              </span>
            )}
          </div>

          {/* URL */}
          {deployment.url && (
            <div className="flex items-center gap-1 mb-2">
              <a
                href={deployment.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-blue-600 hover:underline text-sm truncate flex items-center gap-1"
              >
                {deployment.url}
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            </div>
          )}

          {/* Git info */}
          {deployment.meta.githubCommitRef && (
            <div className="flex items-center gap-3 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <GitBranch className="w-3 h-3" />
                {deployment.meta.githubCommitRef}
              </span>
              {deployment.meta.githubCommitMessage && (
                <span className="truncate max-w-[200px]">
                  {deployment.meta.githubCommitMessage}
                </span>
              )}
            </div>
          )}

          {/* Timestamp */}
          <div className="text-xs text-gray-400 mt-2">
            {new Date(deployment.createdAt).toLocaleString()}
          </div>
        </div>
      </div>
    </button>
  );
}
