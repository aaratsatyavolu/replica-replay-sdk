'use client';

import { useState, useEffect } from 'react';
import { Loader2, CheckCircle, XCircle, Clock, AlertCircle, ExternalLink, Eye } from 'lucide-react';
import Link from 'next/link';

interface WorkflowRun {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  html_url: string;
  run_number: number;
}

interface PastSimulationsProps {
  onSelectRun?: (runId: number) => void;
}

export function PastSimulations({ onSelectRun }: PastSimulationsProps) {
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchRuns();
  }, [page]);

  const fetchRuns = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/replica-simulate/runs?page=${page}&per_page=20`);
      if (!res.ok) {
        throw new Error('Failed to fetch runs');
      }

      const data = await res.json();
      setRuns(data.workflow_runs || []);
      setTotalCount(data.total_count || 0);
    } catch (e: any) {
      setError(e.message || 'Failed to fetch runs');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string, conclusion: string | null) => {
    if (status === 'completed' && conclusion === 'success') {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    } else if (conclusion === 'failure') {
      return <XCircle className="w-4 h-4 text-red-500" />;
    } else if (conclusion === 'cancelled') {
      return <AlertCircle className="w-4 h-4 text-gray-500" />;
    } else if (status === 'in_progress') {
      return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
    } else if (status === 'queued') {
      return <Clock className="w-4 h-4 text-yellow-500" />;
    }
    return <AlertCircle className="w-4 h-4 text-gray-400" />;
  };

  const getStatusText = (status: string, conclusion: string | null) => {
    if (status === 'completed' && conclusion === 'success') {
      return 'Completed';
    } else if (conclusion === 'failure') {
      return 'Failed';
    } else if (conclusion === 'cancelled') {
      return 'Cancelled';
    } else if (status === 'in_progress') {
      return 'Running';
    } else if (status === 'queued') {
      return 'Queued';
    }
    return status;
  };

  const getStatusColor = (status: string, conclusion: string | null) => {
    if (status === 'completed' && conclusion === 'success') {
      return 'bg-green-50 border-green-200';
    } else if (conclusion === 'failure') {
      return 'bg-red-50 border-red-200';
    } else if (conclusion === 'cancelled') {
      return 'bg-gray-50 border-gray-200';
    } else if (status === 'in_progress') {
      return 'bg-blue-50 border-blue-200';
    } else if (status === 'queued') {
      return 'bg-yellow-50 border-yellow-200';
    }
    return 'bg-gray-50 border-gray-200';
  };

  if (loading && runs.length === 0) {
    return (
      <div className="p-8 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" />
        <p className="mt-2 text-sm text-gray-500">Loading simulations...</p>
      </div>
    );
  }

  if (error && runs.length === 0) {
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded-lg">
        {error}
      </div>
    );
  }

  if (runs.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        No past simulations found
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Past Simulations</h2>
        {totalCount > 0 && (
          <span className="text-sm text-gray-500">
            {totalCount} total
          </span>
        )}
      </div>

      <div className="space-y-3">
        {runs.map((run) => {
          const cardClassName = `p-4 rounded-lg border ${getStatusColor(run.status, run.conclusion)} transition-all hover:shadow-md`;
          
          if (onSelectRun) {
            return (
              <div
                key={run.id}
                onClick={() => onSelectRun(run.id)}
                className={cardClassName + ' cursor-pointer'}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      {getStatusIcon(run.status, run.conclusion)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">
                            Run #{run.run_number}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            run.status === 'completed' && run.conclusion === 'success'
                              ? 'bg-green-100 text-green-700'
                              : run.conclusion === 'failure'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {getStatusText(run.status, run.conclusion)}
                          </span>
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          Created: {new Date(run.created_at).toLocaleString()}
                        </div>
                        {run.completed_at && (
                          <div className="text-sm text-gray-500">
                            Completed: {new Date(run.completed_at).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div 
                    className="flex items-center gap-2 flex-shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => onSelectRun(run.id)}
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-white rounded-lg transition-colors"
                      title="View results"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <a
                      href={run.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-white rounded-lg transition-colors"
                      title="View on GitHub"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <Link
              key={run.id}
              href={`/simulate/${run.id}`}
              className={cardClassName + ' block'}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusIcon(run.status, run.conclusion)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">
                          Run #{run.run_number}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          run.status === 'completed' && run.conclusion === 'success'
                            ? 'bg-green-100 text-green-700'
                            : run.conclusion === 'failure'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {getStatusText(run.status, run.conclusion)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        Created: {new Date(run.created_at).toLocaleString()}
                      </div>
                      {run.completed_at && (
                        <div className="text-sm text-gray-500">
                          Completed: {new Date(run.completed_at).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div 
                  className="flex items-center gap-2 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-2 text-gray-600">
                    <Eye className="w-4 h-4" />
                  </div>
                  <a
                    href={run.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-white rounded-lg transition-colors"
                    title="View on GitHub"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Pagination */}
      {totalCount > 20 && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {page} of {Math.ceil(totalCount / 20)}
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page >= Math.ceil(totalCount / 20)}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
