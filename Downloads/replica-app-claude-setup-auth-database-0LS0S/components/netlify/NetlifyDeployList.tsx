'use client';

import { useState, useEffect } from 'react';
import { NetlifyDeployCard } from './NetlifyDeployCard';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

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

interface NetlifyDeployListProps {
  siteId: string;
  siteName: string;
  connectionId: string;
  onBack: () => void;
  onSelectDeploy?: (deploy: NetlifyDeploy) => void;
}

export function NetlifyDeployList({
  siteId,
  siteName,
  connectionId,
  onBack,
  onSelectDeploy,
}: NetlifyDeployListProps) {
  const [deploys, setDeploys] = useState<NetlifyDeploy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDeploys() {
      try {
        const res = await fetch(
          `/api/netlify/sites/${siteId}/deploys?connectionId=${connectionId}`
        );
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to fetch deploys');
        }
        const data = await res.json();
        setDeploys(data);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    fetchDeploys();
  }, [siteId, connectionId]);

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
        <Button variant="outline" onClick={onBack} className="h-8 px-3 text-xs">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <div>
          <h2 className="text-lg font-medium">{siteName}</h2>
          <p className="text-sm text-gray-500">Select a deployment</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg mb-4">
          {error}
        </div>
      )}

      {deploys.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          No deployments found
        </div>
      ) : (
        <div className="space-y-3">
          {deploys.map(deploy => (
            <NetlifyDeployCard
              key={deploy.id}
              deploy={deploy}
              onClick={() => onSelectDeploy?.(deploy)}
            />
          ))}
        </div>
      )}
    </div>
  );
}