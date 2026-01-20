"use client";

import { useState, useEffect } from "react";
import { BranchCard } from "./BranchCard";

interface Branch {
  name: string;
  sha: string;
  protected: boolean;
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

interface BranchListProps {
  repoFullName: string;
  vercelConnections: VercelConnection[];
  netlifyConnections?: NetlifyConnection[];
}

export function BranchList({ repoFullName, vercelConnections, netlifyConnections = [] }: BranchListProps) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchBranches() {
      try {
        const [owner, repo] = repoFullName.split("/");
        const res = await fetch(
          `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`
        );
        if (!res.ok) {
          throw new Error("Failed to fetch branches");
        }
        const data = await res.json();
        setBranches(data);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    fetchBranches();
  }, [repoFullName]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>
    );
  }

  if (branches.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        No branches found
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {branches.map((branch) => (
        <BranchCard 
          key={branch.name} 
          branch={branch} 
          repoFullName={repoFullName}
          vercelConnections={vercelConnections}
          netlifyConnections={netlifyConnections}
        />
      ))}
    </div>
  );
}
