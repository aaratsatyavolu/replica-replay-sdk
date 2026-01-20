'use client';

import { useState, useEffect } from 'react';
import { NetlifySiteCard } from './NetlifySiteCard';
import { Loader2 } from 'lucide-react';

interface NetlifySite {
  id: string;
  name: string;
  url: string;
  ssl_url: string;
  admin_url: string;
  screenshot_url: string | null;
  created_at: string;
  updated_at: string;
  published_deploy: {
    id: string;
    state: string;
    url: string;
    created_at: string;
    published_at: string;
    branch: string;
    commit_ref: string;
  } | null;
  repo: {
    provider: string;
    repo_url: string;
    repo_branch: string;
    repo_path: string;
  } | null;
  connection_id: string;
  account_name: string | null;
}

interface NetlifySiteListProps {
  onSelectSite?: (site: NetlifySite) => void;
}

export function NetlifySiteList({ onSelectSite }: NetlifySiteListProps) {
  const [sites, setSites] = useState<NetlifySite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSites() {
      try {
        const res = await fetch('/api/netlify/sites');
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to fetch sites');
        }
        const data = await res.json();
        setSites(data);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    fetchSites();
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
      <div className="p-4 bg-red-50 text-red-700 rounded-lg">
        {error}
      </div>
    );
  }

  if (sites.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        No Netlify sites found
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {sites.map(site => (
        <NetlifySiteCard
          key={site.id}
          site={site}
          onClick={() => onSelectSite?.(site)}
        />
      ))}
    </div>
  );
}