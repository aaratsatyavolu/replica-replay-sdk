'use client';

import { useState, useEffect } from 'react';
import { Loader2, CheckCircle, XCircle, Clock, AlertCircle, ExternalLink } from 'lucide-react';
import { SimulationResults } from './SimulationResults';

interface Simulation {
  id: string;
  control_url: string;
  treatment_url: string;
  task: string;
  workflow_status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  workflow_conclusion: string | null;
  workflow_run_url: string | null;
  results_json: any;
  control_metrics: any;
  treatment_metrics: any;
  statistical_significance: any;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

interface SimulationStatusProps {
  runId: number;
  controlUrl?: string;
  treatmentUrl?: string;
  task?: string;
  onComplete?: () => void;
}

interface WorkflowRunStatus {
  id: number;
  status: string;
  conclusion: string | null;
  started_at: string | null;
  completed_at: string | null;
  html_url: string;
  run_number: number;
  created_at: string;
}

export function SimulationStatus({ runId, controlUrl, treatmentUrl, task, onComplete }: SimulationStatusProps) {
  const [status, setStatus] = useState<WorkflowRunStatus | null>(null);
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`/api/replica-simulate/runs/${runId}/status`);
      if (!res.ok) {
        throw new Error('Failed to fetch simulation status');
      }

      const data = await res.json();
      setStatus(data);
      setError(null);

      // If completed, try to fetch results
      if (data.status === 'completed' && data.conclusion === 'success') {
        try {
          const resultsRes = await fetch(`/api/replica-simulate/runs/${runId}/results`);
          if (resultsRes.ok) {
            const resultsData = await resultsRes.json();
            setResults(resultsData);
          }
        } catch (e) {
          console.error('Failed to fetch results:', e);
        }
      }

      // If completed or failed, stop polling
      if (data.status === 'completed' || data.conclusion === 'failure' || data.conclusion === 'cancelled') {
        if (onComplete) {
          onComplete();
        }
      }
    } catch (e: any) {
      setError(e.message || 'Failed to fetch simulation status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();

    // Poll every 5 seconds while running or pending
    const interval = setInterval(() => {
      if (status) {
        if (status.status === 'queued' || status.status === 'in_progress') {
          fetchStatus();
        }
      } else if (loading) {
        fetchStatus();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [runId, status?.status]);

  if (loading && !status) {
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
          <div>
            <div className="font-medium">Loading simulation status...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !simulation) {
    return (
      <div className="p-4 bg-red-50 rounded-lg border border-red-200">
        <div className="flex items-center gap-3">
          <XCircle className="w-5 h-5 text-red-500" />
          <div>
            <div className="font-medium text-red-700">Error</div>
            <div className="text-sm text-red-600">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!status) {
    return null;
  }

  const getStatusIcon = () => {
    if (status.status === 'completed' && status.conclusion === 'success') {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    } else if (status.conclusion === 'failure') {
      return <XCircle className="w-5 h-5 text-red-500" />;
    } else if (status.conclusion === 'cancelled') {
      return <AlertCircle className="w-5 h-5 text-gray-500" />;
    } else if (status.status === 'in_progress') {
      return <Loader2 className="w-5 h-5 animate-spin text-blue-500" />;
    } else if (status.status === 'queued') {
      return <Clock className="w-5 h-5 text-yellow-500" />;
    }
    return <AlertCircle className="w-5 h-5 text-gray-400" />;
  };

  const getStatusText = () => {
    if (status.status === 'completed' && status.conclusion === 'success') {
      return 'Completed';
    } else if (status.conclusion === 'failure') {
      return 'Failed';
    } else if (status.conclusion === 'cancelled') {
      return 'Cancelled';
    } else if (status.status === 'in_progress') {
      return 'Running simulation...';
    } else if (status.status === 'queued') {
      return 'Queued';
    }
    return 'Unknown';
  };

  const getStatusColor = () => {
    if (status.status === 'completed' && status.conclusion === 'success') {
      return 'bg-green-50 border-green-200';
    } else if (status.conclusion === 'failure') {
      return 'bg-red-50 border-red-200';
    } else if (status.conclusion === 'cancelled') {
      return 'bg-gray-50 border-gray-200';
    } else if (status.status === 'in_progress') {
      return 'bg-blue-50 border-blue-200';
    } else if (status.status === 'queued') {
      return 'bg-yellow-50 border-yellow-200';
    }
    return 'bg-gray-50 border-gray-200';
  };

  return (
    <div className={`p-4 rounded-lg border ${getStatusColor()}`}>
      <div className="flex items-start gap-3 mb-4">
        {getStatusIcon()}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium">{getStatusText()}</span>
            {status.html_url && (
              <a
                href={status.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:underline flex items-center gap-1"
              >
                View workflow <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          {status.status === 'in_progress' && (
            <div className="text-sm text-gray-600">
              The simulation is running. This may take several minutes...
            </div>
          )}
          {status.conclusion === 'failure' && (
            <div className="text-sm text-red-600 mt-2">The simulation failed. Check the workflow logs for details.</div>
          )}
        </div>
      </div>

      {/* Simulation details */}
      {(controlUrl || treatmentUrl || task) && (
        <div className="space-y-2 text-sm text-gray-600 mb-4">
          {controlUrl && (
            <div>
              <span className="font-medium">Control URL:</span>{' '}
              <a href={controlUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                {controlUrl}
              </a>
            </div>
          )}
          {treatmentUrl && (
            <div>
              <span className="font-medium">Treatment URL:</span>{' '}
              <a href={treatmentUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                {treatmentUrl}
              </a>
            </div>
          )}
          {task && (
            <div>
              <span className="font-medium">Task:</span> {task}
            </div>
          )}
          {status.started_at && (
            <div>
              <span className="font-medium">Started:</span>{' '}
              {new Date(status.started_at).toLocaleString()}
            </div>
          )}
          {status.completed_at && (
            <div>
              <span className="font-medium">Completed:</span>{' '}
              {new Date(status.completed_at).toLocaleString()}
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {status.status === 'completed' && status.conclusion === 'success' && results && (
        <SimulationResults results={results} runId={runId} />
      )}
    </div>
  );
}
