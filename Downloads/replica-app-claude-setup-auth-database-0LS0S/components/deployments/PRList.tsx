"use client";

import { useState, useEffect } from "react";
import { PRCardWithPreflight } from "./PRCardWithPreflight";

interface PR {
  id: number;
  number: number;
  title: string;
  branch: string;
  baseBranch: string;
  sha: string;
  author: {
    login: string;
    avatar_url: string;
  };
  createdAt: string;
  updatedAt: string;
  isDraft: boolean;
  installation_id: string;
}

interface VercelConnection {
  id: string;
  team_name: string | null;
  team_id: string | null;
}

interface NetlifyConnection {
  id: string;
  account_name: string | null;
  account_id: string | null;
}

interface PRListProps {
  repoFullName: string;
  vercelConnections: VercelConnection[];
  netlifyConnections?: NetlifyConnection[];
}

export function PRList({ repoFullName, vercelConnections, netlifyConnections = [] }: PRListProps) {
  const [prs, setPRs] = useState<PR[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPRs() {
      try {
        const [owner, repo] = repoFullName.split("/");
        const res = await fetch(
          `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/prs`
        );
        if (!res.ok) {
          throw new Error("Failed to fetch PRs");
        }
        const data = await res.json();
        setPRs(data);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    fetchPRs();
  }, [repoFullName]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>
    );
  }

  if (prs.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        No open pull requests found
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {prs.map((pr) => (
        <PRCardWithPreflight
          key={pr.id}
          pr={pr}
          repoFullName={repoFullName}
          vercelConnections={vercelConnections}
          netlifyConnections={netlifyConnections}
        />
      ))}
    </div>
  );
}
