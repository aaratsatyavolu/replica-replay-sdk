'use client';

import { useState, useEffect } from 'react';
import { Loader2, CheckCircle, XCircle, Clock, AlertCircle, ExternalLink, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { PersonaBreakdown } from './PersonaBreakdown';

interface SimulationDetailViewProps {
  runId: number;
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

export function SimulationDetailView({ runId }: SimulationDetailViewProps) {
  const [status, setStatus] = useState<WorkflowRunStatus | null>(null);
  const [results, setResults] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [personas, setPersonas] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'results' | 'personas'>('summary');

  useEffect(() => {
    fetchAllData();
  }, [runId]);

  const fetchAllData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch status first
      const statusRes = await fetch(`/api/replica-simulate/runs/${runId}/status`);
      if (!statusRes.ok) {
        throw new Error('Failed to fetch simulation status');
      }
      const statusData = await statusRes.json();
      setStatus(statusData);

      // If completed, fetch results, summary, and personas in parallel
      if (statusData.status === 'completed' && statusData.conclusion === 'success') {
        const [resultsRes, summaryRes, personasRes] = await Promise.all([
          fetch(`/api/replica-simulate/runs/${runId}/results`),
          fetch(`/api/replica-simulate/runs/${runId}/summary`),
          fetch(`/api/replica-simulate/runs/${runId}/personas`),
        ]);

        if (resultsRes.ok) {
          const resultsData = await resultsRes.json();
          setResults(resultsData);
        }

        if (summaryRes.ok) {
          const summaryData = await summaryRes.json();
          setSummary(summaryData);
        }

        if (personasRes.ok) {
          const personasData = await personasRes.json();
          setPersonas(personasData);
        }
      }
    } catch (e: any) {
      setError(e.message || 'Failed to fetch simulation data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
        <p className="mt-4 text-gray-500">Loading simulation details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 text-red-700 rounded-lg border border-red-200">
        <div className="flex items-center gap-3">
          <XCircle className="w-5 h-5" />
          <div>
            <div className="font-medium">Error</div>
            <div className="text-sm mt-1">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="p-6 bg-gray-50 text-gray-700 rounded-lg border border-gray-200">
        Simulation not found
      </div>
    );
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

  return (
    <div className="space-y-6">
      {/* Status Header */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {getStatusIcon()}
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-lg text-gray-900">{getStatusText()}</span>
                {status.html_url && (
                  <a
                    href={status.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                  >
                    View on GitHub <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="text-sm text-gray-500 mt-1">
                Run #{status.run_number} • Created {new Date(status.created_at).toLocaleString()}
              </div>
              {status.started_at && (
                <div className="text-sm text-gray-500">
                  Started {new Date(status.started_at).toLocaleString()}
                </div>
              )}
              {status.completed_at && (
                <div className="text-sm text-gray-500">
                  Completed {new Date(status.completed_at).toLocaleString()}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      {status.status === 'completed' && status.conclusion === 'success' && (
        <>
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('summary')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'summary'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Summary
              </button>
              <button
                onClick={() => setActiveTab('results')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'results'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Results
              </button>
              <button
                onClick={() => setActiveTab('personas')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'personas'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Personas & Attributes
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            {activeTab === 'summary' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Simulation Summary</h2>
                {summary ? (
                  <div className="space-y-6">
                    {/* Formatted Summary Display */}
                    <SummaryDisplay summary={summary} />
                    
                    {/* Raw JSON (collapsible) */}
                    <details className="mt-6">
                      <summary className="font-medium text-gray-900 cursor-pointer mb-4">
                        View raw summary.json
                      </summary>
                      <pre className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-xs text-gray-600 overflow-auto max-h-96">
                        {JSON.stringify(summary, null, 2)}
                      </pre>
                    </details>
                  </div>
                ) : (
                  <div className="text-gray-500">Summary not available</div>
                )}
              </div>
            )}

            {activeTab === 'results' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">A/B Test Results</h2>
                {results ? (
                  <div className="space-y-6">
                    <ResultsDisplay results={results} />
                    
                    {/* Raw JSON (collapsible) */}
                    <details className="mt-6">
                      <summary className="font-medium text-gray-900 cursor-pointer mb-4">
                        View raw results.json
                      </summary>
                      <pre className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-xs text-gray-600 overflow-auto max-h-96">
                        {JSON.stringify(results, null, 2)}
                      </pre>
                    </details>
                  </div>
                ) : (
                  <div className="text-gray-500">Results not available</div>
                )}
              </div>
            )}

            {activeTab === 'personas' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Personas & Attributes</h2>
                {personas ? (
                  <PersonaBreakdown personas={personas} />
                ) : (
                  <div className="text-gray-500">Persona data not available</div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {status.status !== 'completed' && (
        <div className="bg-blue-50 rounded-lg border border-blue-200 p-6 text-center">
          <p className="text-blue-700">
            Simulation is still {status.status === 'in_progress' ? 'running' : 'queued'}. 
            Check back later to view results.
          </p>
        </div>
      )}
    </div>
  );
}

// Component to display summary nicely
function SummaryDisplay({ summary }: { summary: any }) {
  return (
    <div className="space-y-6">
      {/* Overview */}
      {summary.overview && (
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h3 className="font-medium text-blue-900 mb-2">Overview</h3>
          <p className="text-blue-800">{summary.overview}</p>
        </div>
      )}

      {/* Key Metrics */}
      {summary.key_metrics && Object.keys(summary.key_metrics).length > 0 && (
        <div>
          <h3 className="font-medium text-gray-900 mb-3">Key Metrics</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(summary.key_metrics).map(([key, value]: [string, any]) => (
              <div key={key} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="text-sm text-gray-500 mb-1 capitalize">{key.replace(/_/g, ' ')}</div>
                <div className="text-2xl font-semibold text-gray-900">
                  {typeof value === 'number' ? value.toFixed(2) : String(value)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comparison */}
      {summary.comparison && (
        <div>
          <h3 className="font-medium text-gray-900 mb-3">Comparison</h3>
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <pre className="text-sm text-gray-700 whitespace-pre-wrap">
              {typeof summary.comparison === 'string' 
                ? summary.comparison 
                : JSON.stringify(summary.comparison, null, 2)}
            </pre>
          </div>
        </div>
      )}

      {/* Insights */}
      {summary.insights && (
        <div>
          <h3 className="font-medium text-gray-900 mb-3">Insights</h3>
          <div className="space-y-2">
            {Array.isArray(summary.insights) ? (
              summary.insights.map((insight: string, idx: number) => (
                <div key={idx} className="p-3 bg-green-50 rounded-lg border border-green-200 text-green-800">
                  {insight}
                </div>
              ))
            ) : (
              <div className="p-3 bg-green-50 rounded-lg border border-green-200 text-green-800">
                {summary.insights}
              </div>
            )}
          </div>
        </div>
      )}

      {/* General display for any other fields */}
      {Object.entries(summary).map(([key, value]: [string, any]) => {
        if (['overview', 'key_metrics', 'comparison', 'insights'].includes(key)) {
          return null;
        }
        
        return (
          <div key={key}>
            <h3 className="font-medium text-gray-900 mb-2 capitalize">{key.replace(/_/g, ' ')}</h3>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              {typeof value === 'object' ? (
                <pre className="text-sm text-gray-700 overflow-auto">
                  {JSON.stringify(value, null, 2)}
                </pre>
              ) : (
                <p className="text-gray-700">{String(value)}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Component to display results nicely
function ResultsDisplay({ results }: { results: any }) {
  const controlResults = results.control || results.control_metrics || {};
  const treatmentResults = results.treatment || results.treatment_metrics || {};
  const metrics = results.metrics || [];

  return (
    <div className="space-y-6">
      {/* Metrics comparison */}
      {metrics.length > 0 && (
        <div className="space-y-4">
          {metrics.map((metric: any) => {
            const metricName = metric.name || metric.metric_name;
            const controlValue = controlResults[metricName] || 0;
            const treatmentValue = treatmentResults[metricName] || 0;
            const difference = treatmentValue - controlValue;
            const percentChange = controlValue > 0 ? ((difference / controlValue) * 100).toFixed(2) : '0';

            const isImprovement = difference > 0;
            const isDecline = difference < 0;

            return (
              <div key={metricName} className="p-6 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-gray-900">{metricName}</h4>
                    {metric.description && (
                      <p className="text-sm text-gray-500 mt-1">{metric.description}</p>
                    )}
                  </div>
                  <div className={`flex items-center gap-2 text-lg font-semibold ${
                    isImprovement ? 'text-green-600' : isDecline ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {isImprovement && <TrendingUp className="w-5 h-5" />}
                    {isDecline && <TrendingDown className="w-5 h-5" />}
                    {!isImprovement && !isDecline && <Minus className="w-5 h-5" />}
                    {percentChange !== '0' && (
                      <span>{isImprovement ? '+' : ''}{percentChange}%</span>
                    )}
                    {percentChange === '0' && <span>No change</span>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Control</div>
                    <div className="text-3xl font-bold text-gray-900">
                      {typeof controlValue === 'number' ? controlValue.toFixed(2) : controlValue}
                    </div>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="text-xs text-blue-600 mb-2 uppercase tracking-wide font-medium">Treatment</div>
                    <div className="text-3xl font-bold text-blue-900">
                      {typeof treatmentValue === 'number' ? treatmentValue.toFixed(2) : treatmentValue}
                    </div>
                  </div>
                </div>

                {difference !== 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Absolute difference:</span>{' '}
                      <span className={isImprovement ? 'text-green-600 font-semibold' : isDecline ? 'text-red-600 font-semibold' : ''}>
                        {difference > 0 ? '+' : ''}
                        {typeof difference === 'number' ? difference.toFixed(2) : difference}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Statistical significance */}
      {results.statistical_significance && (
        <div className="p-6 bg-blue-50 rounded-lg border border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-3">Statistical Significance</h3>
          <div className="space-y-2">
            {Object.entries(results.statistical_significance).map(([key, value]: [string, any]) => (
              <div key={key} className="flex justify-between items-center">
                <span className="text-sm text-blue-800 capitalize">{key.replace(/_/g, ' ')}</span>
                <span className="font-medium text-blue-900">
                  {typeof value === 'number' ? value.toFixed(4) : String(value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
