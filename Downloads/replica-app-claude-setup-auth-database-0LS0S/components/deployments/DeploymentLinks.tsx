'use client';

import { useState, useEffect } from 'react';
import { ExternalLink, Loader2, Globe, Rocket } from 'lucide-react';
import { Triangle } from 'lucide-react';

interface DeploymentLink {
  id: string;
  url: string;
  label: string;
  source: 'replica' | 'vercel' | 'netlify';
  status: string;
  created_at: string;
}

interface DeploymentLinksProps {
  repoFullName: string;
  branch?: string;
  prNumber?: number;
}

export function DeploymentLinks({ repoFullName, branch, prNumber }: DeploymentLinksProps) {
  const [deployments, setDeployments] = useState<DeploymentLink[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDeployments() {
      setLoading(true);
      try {
        const [owner, repo] = repoFullName.split('/');
        const params = new URLSearchParams();
        if (branch) params.set('branch', branch);
        if (prNumber) params.set('prNumber', prNumber.toString());

        const res = await fetch(
          `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/deployments?${params.toString()}`
        );

        if (!res.ok) {
          console.error('Failed to fetch deployments');
          setDeployments([]);
          return;
        }

        const data = await res.json();
        setDeployments(data || []);
      } catch (e) {
        console.error('Error fetching deployments:', e);
        setDeployments([]);
      } finally {
        setLoading(false);
      }
    }

    fetchDeployments();
  }, [repoFullName, branch, prNumber]);

  if (loading) {
    return (
      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Checking for deployment links...</span>
        </div>
      </div>
    );
  }

  if (deployments.length === 0) {
    return null; // Don't show anything if no deployments
  }

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'vercel':
        return <Triangle className="w-4 h-4 text-black" fill="black" />;
      case 'netlify':
        return <Globe className="w-4 h-4 text-teal-500" />;
      case 'replica':
        return <Rocket className="w-4 h-4 text-purple-500" />;
      default:
        return <ExternalLink className="w-4 h-4 text-gray-400" />;
    }
  };

  const getSourceColor = (source: string) => {
    switch (source) {
      case 'vercel':
        return 'bg-black text-white';
      case 'netlify':
        return 'bg-teal-100 text-teal-700';
      case 'replica':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
      <div className="flex items-center gap-2 mb-3">
        <Rocket className="w-4 h-4 text-blue-600" />
        <h3 className="text-sm font-medium text-blue-900">Deployment Links</h3>
        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
          {deployments.length}
        </span>
      </div>
      <div className="space-y-2">
        {deployments.map((deployment) => (
          <a
            key={deployment.id}
            href={deployment.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all group"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className={`p-1.5 rounded ${getSourceColor(deployment.source)} flex-shrink-0`}>
                {getSourceIcon(deployment.source)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 truncate">
                  {deployment.label}
                </div>
                <div className="text-xs text-gray-500 truncate mt-0.5">
                  {deployment.url}
                </div>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-blue-600 flex-shrink-0 ml-2" />
          </a>
        ))}
      </div>
    </div>
  );
}