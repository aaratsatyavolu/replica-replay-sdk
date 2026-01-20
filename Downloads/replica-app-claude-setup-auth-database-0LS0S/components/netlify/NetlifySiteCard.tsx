'use client';

import { Globe, Github, ExternalLink, CheckCircle, Clock, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NetlifySite {
  id: string;
  name: string;
  url: string;
  ssl_url: string;
  admin_url: string;
  screenshot_url: string | null;
  published_deploy: {
    id: string;
    state: string;
    url: string;
    branch: string;
  } | null;
  repo: {
    provider: string;
    repo_url: string;
    repo_branch: string;
  } | null;
  connection_id: string;
  account_name: string | null;
}

interface NetlifySiteCardProps {
  site: NetlifySite;
  onClick?: () => void;
}

export function NetlifySiteCard({ site, onClick }: NetlifySiteCardProps) {
  const getStateIcon = (state: string) => {
    switch (state) {
      case 'ready':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'building':
      case 'enqueued':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  // Extract repo name from URL
  const repoName = site.repo?.repo_url
    ? site.repo.repo_url.replace('https://github.com/', '').replace('.git', '')
    : null;

  return (
    <button
      onClick={onClick}
      className="w-full p-4 rounded-lg border border-gray-200 bg-white hover:border-teal-500 hover:bg-teal-50 transition-all text-left"
    >
      <div className="flex items-start gap-3">
        {/* Netlify logo or screenshot */}
        <div className="p-2 bg-teal-500 rounded-lg flex-shrink-0">
          <Globe className="w-4 h-4 text-white" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-900 truncate">
              {site.name}
            </span>
            {site.account_name && (
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                {site.account_name}
              </span>
            )}
          </div>

          {/* Repo info */}
          {repoName && (
            <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
              <Github className="w-3 h-3" />
              <span className="truncate">{repoName}</span>
            </div>
          )}

          {/* Latest deploy */}
          {site.published_deploy && (
            <div className="flex items-center gap-2 mt-2 text-sm">
              {getStateIcon(site.published_deploy.state)}
              <a
                href={site.published_deploy.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="text-teal-600 hover:underline truncate flex items-center gap-1"
              >
                {site.ssl_url || site.url}
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            </div>
          )}

          {/* Branch info */}
          {site.published_deploy?.branch && (
            <div className="text-xs text-gray-400 mt-1">
              Branch: {site.published_deploy.branch}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}