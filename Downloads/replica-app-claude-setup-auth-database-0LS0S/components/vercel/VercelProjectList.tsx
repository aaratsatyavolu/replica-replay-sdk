"use client";

import { useState, useEffect } from "react";
import { VercelProjectCard } from "./VercelProjectCard";
import { Loader2 } from "lucide-react";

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

interface VercelProjectListProps {
  onSelectProject?: (project: VercelProject) => void;
}

export function VercelProjectList({ onSelectProject }: VercelProjectListProps) {
  const [projects, setProjects] = useState<VercelProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProjects() {
      try {
        const res = await fetch("/api/vercel/projects");
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to fetch projects");
        }
        const data = await res.json();
        setProjects(data);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    fetchProjects();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">No Vercel projects found</div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {projects.map((project) => (
        <VercelProjectCard
          key={project.id}
          project={project}
          onClick={() => onSelectProject?.(project)}
        />
      ))}
    </div>
  );
}
