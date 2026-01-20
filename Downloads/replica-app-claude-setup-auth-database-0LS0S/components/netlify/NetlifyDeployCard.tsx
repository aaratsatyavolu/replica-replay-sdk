'use client';

import {
  CheckCircle,
  Clock,
  XCircle,
  ExternalLink,
  GitBranch,
  Rocket,
  AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NetlifyDeploy {
  id: string;
  state: string;
  url: string;
  deploy_url: string;
  created_at: string;
  published_at: string | null;
  branch: string;
  commit_ref: string;
  commit_url: string;
  title: string;
  context: string;
  review_id: number | null;
  framework: string | null;
  error_message: string | null;
  deploy_time: number | null;
}

interface NetlifyDeployCardProps {
  deploy: NetlifyDeploy;
  onClick?: () => void;
}

export function NetlifyDeployCard({ deploy, onClick }: NetlifyDeployCardProps) {
  const getStateInfo = (state: string) => {
    switch (state) {
      case 'ready':
        return {
          icon: <CheckCircle className="w-4 h-4" />,
          color: 'text-green-500',
          bg: 'bg-green-50',
          label: 'Ready',
        };
      case 'building':
        return {
          icon: <Clock className="w-4 h-4 animate-spin" />,
          color: 'text-yellow-500',
          bg: 'bg-yellow-50',
          label: 'Building',
        };
      case 'enqueued':
        return {
          icon: <Clock className="w-4 h-4" />,
          color: 'text-gray-500',
          bg: 'bg-gray-50',
          label: 'Queued',
        };
      case 'error':
        return {
          icon: <XCircle className="w-4 h-4" />,
          color: 'text-red-500',
          bg: 'bg-red-50',
          label: 'Failed',
        };
      default:
        return {
          icon: <AlertCircle className="w-4 h-4" />,
          color: 'text-gray-500',
          bg: 'bg-gray-50',
          label: state,
        };
    }
  };

  const stateInfo = getStateInfo(deploy.state);
  const isProduction = deploy.context === 'production';
  const isPreview = deploy.context === 'deploy-preview';

  return (
    <button
      onClick={onClick}
      disabled={!deploy.deploy_url || deploy.state !== 'ready'}
      className={cn(
        'w-full p-4 rounded-lg border text-left transition-all',
        deploy.deploy_url && deploy.state === 'ready'
          ? 'border-gray-200 bg-white hover:border-teal-500 hover:bg-teal-50'
          : 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Status and context */}
          <div className="flex items-center gap-2 mb-2">
            <span className={cn('flex items-center gap-1', stateInfo.color)}>
              {stateInfo.icon}
              <span className="text-sm">{stateInfo.label}</span>
            </span>
            {isProduction && (
              <span className="flex items-center gap-1 text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full">
                <Rocket className="w-3 h-3" />
                Production
              </span>
            )}
            {isPreview && deploy.review_id && (
              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                PR #{deploy.review_id}
              </span>
            )}
            {deploy.context === 'branch-deploy' && (
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                Branch Deploy
              </span>
            )}
          </div>

          {/* Deploy URL */}
          {deploy.deploy_url && (
            <div className="flex items-center gap-1 mb-2">
              <a
                href={deploy.deploy_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="text-teal-600 hover:underline text-sm truncate flex items-center gap-1"
              >
                {deploy.deploy_url}
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            </div>
          )}

          {/* Branch and commit info */}
          <div className="flex items-center gap-3 text-sm text-gray-500">
            {deploy.branch && (
              <span className="flex items-center gap-1">
                <GitBranch className="w-3 h-3" />
                {deploy.branch}
              </span>
            )}
            {deploy.title && (
              <span className="truncate max-w-[200px]">{deploy.title}</span>
            )}
          </div>

          {/* Error message */}
          {deploy.error_message && deploy.state === 'error' && (
            <div className="text-sm text-red-600 mt-2 truncate">
              {deploy.error_message}
            </div>
          )}

          {/* Timestamp and build time */}
          <div className="text-xs text-gray-400 mt-2 flex items-center gap-3">
            <span>{new Date(deploy.created_at).toLocaleString()}</span>
            {deploy.deploy_time && (
              <span>Built in {deploy.deploy_time}s</span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}