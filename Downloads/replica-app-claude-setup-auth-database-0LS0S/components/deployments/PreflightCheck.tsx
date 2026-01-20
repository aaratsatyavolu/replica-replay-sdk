"use client";

import { useState, useEffect } from "react";
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Shield,
  Terminal,
  FolderTree,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PreflightResult {
  canDeploy: boolean;
  confidence: "high" | "medium" | "low";
  framework: {
    detected: boolean;
    name: string | null;
    slug: string | null;
    version: string | null;
  };
  buildConfig: {
    command: string | null;
    outputDirectory: string | null;
    installCommand: string | null;
    rootDirectory: string;
  };
  checks: Array<{
    name: string;
    status: "pass" | "warn" | "fail";
    message: string;
  }>;
  envVars: {
    required: string[];
    detected: boolean;
  };
  warnings: string[];
  errors: string[];
}

interface PreflightCheckProps {
  repoFullName: string;
  branch: string;
  onComplete: (result: PreflightResult) => void;
  initialResult?: PreflightResult | null;
  initialLoading?: boolean;
  initialError?: string | null;
}

export function PreflightCheck({
  repoFullName,
  branch,
  onComplete,
  initialResult,
  initialLoading,
  initialError,
}: PreflightCheckProps) {
  const [loading, setLoading] = useState(initialLoading ?? true);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [result, setResult] = useState<PreflightResult | null>(initialResult ?? null);

  useEffect(() => {
    // If we already have a result, use it
    if (initialResult) {
      setResult(initialResult);
      setLoading(false);
      setError(null);
      return;
    }

    // If we have initial loading/error state, use it
    if (initialLoading !== undefined) {
      setLoading(initialLoading);
    }
    if (initialError !== undefined) {
      setError(initialError);
    }

    // Only fetch if we don't have a result
    if (!initialResult && !initialLoading) {
      async function runPreflight() {
        try {
          const [owner, repo] = repoFullName.split("/");
          const res = await fetch(
            `/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/preflight?branch=${encodeURIComponent(branch)}`
          );

          if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || "Failed to run preflight checks");
          }

          const data = await res.json();
          setResult(data);
          onComplete(data);
        } catch (e: any) {
          setError(e.message);
        } finally {
          setLoading(false);
        }
      }

      runPreflight();
    }
  }, [repoFullName, branch, onComplete, initialResult, initialLoading, initialError]);

  if (loading) {
    return (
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
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 rounded-lg border border-red-200">
        <div className="flex items-center gap-3">
          <XCircle className="w-5 h-5 text-red-500" />
          <div>
            <div className="font-medium text-red-700">Preflight check failed</div>
            <div className="text-sm text-red-600">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!result) return null;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pass":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "warn":
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case "fail":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getConfidenceBadge = () => {
    const colors = {
      high: "bg-green-100 text-green-700",
      medium: "bg-yellow-100 text-yellow-700",
      low: "bg-red-100 text-red-700",
    };

    const labels = {
      high: "High confidence",
      medium: "Medium confidence",
      low: "Low confidence",
    };

    return (
      <span
        className={cn("text-xs px-2 py-1 rounded-full", colors[result.confidence])}
      >
        {labels[result.confidence]}
      </span>
    );
  };

  return (
    <div
      className={cn(
        "rounded-lg border overflow-hidden",
        result.canDeploy
          ? "bg-green-50 border-green-200"
          : "bg-red-50 border-red-200"
      )}
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield
            className={cn(
              "w-5 h-5",
              result.canDeploy ? "text-green-600" : "text-red-600"
            )}
          />
          <div>
            <div className="font-medium">
              {result.canDeploy ? "Ready to deploy" : "Deployment may fail"}
            </div>
            <div className="text-sm text-gray-600">
              {result.framework.detected
                ? `${result.framework.name}${result.framework.version ? ` ${result.framework.version}` : ""}`
                : "Unknown framework"}
            </div>
          </div>
        </div>
        {getConfidenceBadge()}
      </div>

      {/* Checks */}
      <div className="border-t border-gray-200 bg-white p-4">
        <div className="space-y-2">
          {result.checks.map((check, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              {getStatusIcon(check.status)}
              <span className="text-gray-700">{check.message}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="border-t border-yellow-200 bg-yellow-50 p-4">
          <div className="text-sm text-yellow-800">
            <div className="font-medium mb-1">Warnings</div>
            <ul className="list-disc list-inside space-y-1">
              {result.warnings.map((warning, i) => (
                <li key={i}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Errors */}
      {result.errors.length > 0 && (
        <div className="border-t border-red-200 bg-red-50 p-4">
          <div className="text-sm text-red-800">
            <div className="font-medium mb-1">Issues detected</div>
            <ul className="list-disc list-inside space-y-1">
              {result.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Build Config Summary */}
      {result.canDeploy && (
        <div className="border-t border-gray-200 bg-gray-50 p-4">
          <div className="text-xs text-gray-500 space-y-1">
            <div className="flex items-center gap-2">
              <Terminal className="w-3 h-3" />
              <span>
                Build: {result.buildConfig.command || "Auto-detected"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <FolderTree className="w-3 h-3" />
              <span>
                Output: {result.buildConfig.outputDirectory || "Auto-detected"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
