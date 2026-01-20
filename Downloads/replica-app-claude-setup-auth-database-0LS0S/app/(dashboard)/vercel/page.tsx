"use client";

import { useState } from "react";
import { VercelProjectList } from "@/components/vercel/VercelProjectList";
import { DeploymentList } from "@/components/vercel/DeploymentList";

interface VercelProject {
  id: string;
  name: string;
  framework: string | null;
  connection_id: string;
  team_name: string | null;
  [key: string]: any;
}

interface Deployment {
  id: string;
  name: string;
  url: string | null;
  [key: string]: any;
}

export default function VercelPage() {
  const [selectedProject, setSelectedProject] = useState<VercelProject | null>(null);
  const [selectedDeployment, setSelectedDeployment] = useState<Deployment | null>(null);

  const handleSelectDeployment = (deployment: Deployment) => {
    setSelectedDeployment(deployment);
    // Copy URL to clipboard
    if (deployment.url) {
      navigator.clipboard.writeText(deployment.url);
      // TODO: Show toast notification
    }
  };

  if (selectedProject) {
    return (
      <div className="max-w-3xl mx-auto p-8">
        <DeploymentList
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          connectionId={selectedProject.connection_id}
          onBack={() => {
            setSelectedProject(null);
            setSelectedDeployment(null);
          }}
          onSelectDeployment={handleSelectDeployment}
        />

        {selectedDeployment && selectedDeployment.url && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-sm text-green-700 font-medium mb-1">
              Selected Deployment
            </div>
            <div className="text-green-800">{selectedDeployment.url}</div>
            <div className="text-xs text-green-600 mt-1">
              URL copied to clipboard
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Vercel Projects</h1>
        <p className="text-gray-600 mt-1">
          Select a project to view deployments
        </p>
      </div>

      <VercelProjectList onSelectProject={setSelectedProject} />
    </div>
  );
}
