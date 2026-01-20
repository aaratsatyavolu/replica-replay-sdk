"use client";

import { useState, useEffect, useCallback } from "react";
import { GitBranch, Shield, Loader2, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PreflightCheck } from "./PreflightCheck";
import { DeployTargetSelector } from "./DeployTargetSelector";
import { DeploymentStatus } from "./DeploymentStatus";
import { DeploymentLinks } from "./DeploymentLinks";
import { cn } from "@/lib/utils";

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

interface BranchCardProps {
  branch: Branch;
  repoFullName: string;
  vercelConnections: VercelConnection[];
  netlifyConnections?: NetlifyConnection[];
}

export function BranchCard({ branch, repoFullName, vercelConnections, netlifyConnections = [] }: BranchCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [preflightResult, setPreflightResult] = useState<any>(null);
  const [preflightLoading, setPreflightLoading] = useState(true);
  const [preflightError, setPreflightError] = useState<string | null>(null);
  const hasVercel = vercelConnections.length > 0;
  const hasNetlify = netlifyConnections.length > 0;
  const [deployTarget, setDeployTarget] = useState<"replica" | "user" | "netlify">(
    hasVercel ? "user" : hasNetlify ? "netlify" : "replica"
  );
  const [selectedConnectionId, setSelectedConnectionId] = useState(
    hasVercel ? vercelConnections[0]?.id : hasNetlify ? netlifyConnections[0]?.id : undefined
  );
  const [deploying, setDeploying] = useState(false);
  const [deployment, setDeployment] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Run pre-flight checks automatically on mount
  useEffect(() => {
    async function runPreflight() {
      setPreflightLoading(true);
      setPreflightError(null);
      try {
        const [owner, repo] = repoFullName.split("/");
        const res = await fetch(
          `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/preflight?branch=${encodeURIComponent(branch.name)}`
        );

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to run preflight checks");
        }

        const data = await res.json();
        setPreflightResult(data);
      } catch (e: any) {
        setPreflightError(e.message);
      } finally {
        setPreflightLoading(false);
      }
    }

    runPreflight();
  }, [repoFullName, branch.name]);

  const handlePreflightComplete = useCallback((result: any) => {
    setPreflightResult(result);
  }, []);

  const handleDeploy = async () => {
    setDeploying(true);
    setError(null);

    try {
      const res = await fetch("/api/deployments/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoFullName,
          branch: branch.name,
          prNumber: null, // No PR for branch deployments
          sha: branch.sha,
          installationId: branch.installation_id,
          deployTarget,
          vercelConnectionId: deployTarget === "user" ? selectedConnectionId : null,
          netlifyConnectionId: deployTarget === "netlify" ? selectedConnectionId : null,
          buildConfig: preflightResult?.buildConfig,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Deployment failed");
      }

      const data = await res.json();
      setDeployment(data);
      setExpanded(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDeploying(false);
    }
  };

  // Get pre-flight status badge
  const getPreflightBadge = () => {
    if (preflightLoading) {
      return (
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Loader2 className="w-3 h-3 animate-spin" />
          <span>Checking...</span>
        </div>
      );
    }

    if (preflightError) {
      return (
        <div className="flex items-center gap-1.5 text-xs text-red-600">
          <XCircle className="w-3 h-3" />
          <span>Check failed</span>
        </div>
      );
    }

    if (!preflightResult) {
      return null;
    }

    if (preflightResult.canDeploy) {
      const confidenceColor = {
        high: "text-green-600",
        medium: "text-yellow-600",
        low: "text-red-600",
      }[preflightResult.confidence];

      return (
        <div className={cn("flex items-center gap-1.5 text-xs", confidenceColor)}>
          <CheckCircle className="w-3 h-3" />
          <span className="capitalize">{preflightResult.confidence} confidence</span>
        </div>
      );
    } else {
      return (
        <div className="flex items-center gap-1.5 text-xs text-red-600">
          <XCircle className="w-3 h-3" />
          <span>Issues detected</span>
        </div>
      );
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg bg-white overflow-hidden">
      {/* Branch Header - Clickable */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-start gap-3">
          <GitBranch
            className={cn(
              "w-5 h-5 mt-0.5",
              branch.protected ? "text-orange-600" : "text-blue-600"
            )}
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-gray-900 truncate">
                {branch.name}
              </span>
              {branch.protected && (
                <span className="flex items-center gap-1 text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                  <Shield className="w-3 h-3" />
                  Protected
                </span>
              )}
              {getPreflightBadge()}
            </div>

            <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
              <span className="font-mono text-xs">
                {branch.sha.substring(0, 7)}
              </span>
            </div>
          </div>
        </div>
      </button>

      {/* Expanded Content */}
      {expanded && (
        <div className="border-t border-gray-100 p-4 bg-gray-50 space-y-4">
          {/* Preflight Checks - Show full details */}
          {preflightLoading ? (
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                <div>
                  <div className="font-medium">Running preflight checks...</div>
                  <div className="text-sm text-gray-500">
                    Analyzing repository structure
                  </div>
                </div>
              </div>
            </div>
          ) : preflightError ? (
            <div className="p-4 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-center gap-3">
                <XCircle className="w-5 h-5 text-red-500" />
                <div>
                  <div className="font-medium text-red-700">Preflight check failed</div>
                  <div className="text-sm text-red-600">{preflightError}</div>
                </div>
              </div>
            </div>
          ) : preflightResult ? (
            <PreflightCheck
              repoFullName={repoFullName}
              branch={branch.name}
              onComplete={handlePreflightComplete}
              initialResult={preflightResult}
              initialLoading={false}
              initialError={null}
            />
          ) : null}

          {/* Deployment Links */}
          <DeploymentLinks
            repoFullName={repoFullName}
            branch={branch.name}
          />

          {/* Deploy Options - Only show if pre-flight checks passed */}
          {!preflightLoading && !preflightError && preflightResult?.canDeploy && !deployment && (
            <>
              <DeployTargetSelector
                selected={deployTarget}
                onSelect={setDeployTarget}
                vercelConnections={vercelConnections}
                selectedConnectionId={selectedConnectionId}
                onSelectConnection={setSelectedConnectionId}
                disabled={deploying}
              />

              {error && (
                <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <Button onClick={handleDeploy} disabled={deploying} className="w-full">
                {deploying ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Starting deployment...
                  </>
                ) : (
                  "Deploy Preview"
                )}
              </Button>
            </>
          )}

          {/* Cannot deploy - Show when checks complete but failed */}
          {!preflightLoading && !preflightError && preflightResult && !preflightResult.canDeploy && !deployment && (
            <div className="space-y-3">
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-medium text-yellow-800 mb-1">
                      Pre-flight checks failed
                    </div>
                    <div className="text-sm text-yellow-700">
                      Please resolve the issues above before deploying. You can still deploy manually if needed.
                    </div>
                  </div>
                </div>
              </div>
              <DeployTargetSelector
                selected={deployTarget}
                onSelect={setDeployTarget}
                vercelConnections={vercelConnections}
                selectedConnectionId={selectedConnectionId}
                onSelectConnection={setSelectedConnectionId}
                disabled={deploying}
              />
              {error && (
                <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}
              <div className="flex gap-2">
                {vercelConnections.length === 0 && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      window.location.href = "/api/vercel/auth";
                    }}
                  >
                    Connect Vercel
                  </Button>
                )}
                <Button variant="outline" onClick={handleDeploy} disabled={deploying} className="flex-1">
                  {deploying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Starting deployment...
                    </>
                  ) : (
                    "Deploy Anyway"
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Still loading checks - Show message */}
          {preflightLoading && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                <span>Pre-flight checks must complete before deployment</span>
              </div>
            </div>
          )}

          {/* Deployment Status */}
          {deployment && (
            <DeploymentStatus
              deploymentId={deployment.id}
              onDelete={() => setDeployment(null)}
            />
          )}
        </div>
      )}
    </div>
  );
}
