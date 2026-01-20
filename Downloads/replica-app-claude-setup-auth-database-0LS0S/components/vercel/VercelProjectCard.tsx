"use client";

import { Triangle, Github, ExternalLink, CheckCircle, Clock, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface VercelProject {
  id: string;
  name: string;
  framework: string | null;
  latestDeployment: {
    id: string;
    url: string;
    state: string;
    createdAt: number;
  } | null;
  link: {
    type: string;
    repo: string;
    repoId: number;
  } | null;
  updatedAt: number;
  connection_id: string;
  team_name: string | null;
  team_id: string | null;
}

interface VercelProjectCardProps {
  project: VercelProject;
  onClick?: () => void;
}

export function VercelProjectCard({ project, onClick }: VercelProjectCardProps) {
  const getStateIcon = (state: string) => {
    switch (state) {
      case "READY":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "BUILDING":
      case "QUEUED":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case "ERROR":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  return (
    <button
      onClick={onClick}
      className="w-full p-4 rounded-lg border border-gray-200 bg-white hover:border-blue-500 hover:bg-blue-50 transition-all text-left"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 bg-black rounded-lg">
          <Triangle className="w-4 h-4 text-white" fill="white" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-900 truncate">
              {project.name}
            </span>
            {project.team_name && (
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                {project.team_name}
              </span>
            )}
          </div>

          {project.framework && (
            <div className="text-sm text-gray-500 mt-1">{project.framework}</div>
          )}

          {project.link && (
            <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
              <Github className="w-3 h-3" />
              <span className="truncate">{project.link.repo}</span>
            </div>
          )}

          {project.latestDeployment && (
            <div className="flex items-center gap-2 mt-2 text-sm">
              {getStateIcon(project.latestDeployment.state)}
              <a
                href={`https://${project.latestDeployment.url}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-blue-600 hover:underline truncate flex items-center gap-1"
              >
                {project.latestDeployment.url}
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
