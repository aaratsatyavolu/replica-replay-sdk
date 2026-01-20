'use client';

import { useState, useEffect } from 'react';
import { Loader2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { PersonaBreakdown } from './PersonaBreakdown';

interface SimulationResultsProps {
  results: any;
  runId: number;
}

export function SimulationResults({ results, runId }: SimulationResultsProps) {
  const [summary, setSummary] = useState<any>(null);
  const [personas, setPersonas] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch summary and personas in parallel
        const [summaryRes, personasRes] = await Promise.all([
          fetch(`/api/replica-simulate/runs/${runId}/summary`),
          fetch(`/api/replica-simulate/runs/${runId}/personas`),
        ]);

        if (summaryRes.ok) {
          const summaryData = await summaryRes.json();
          setSummary(summaryData);
        }

        if (personasRes.ok) {
          const personasData = await personasRes.json();
          setPersonas(personasData);
        }
      } catch (e) {
        console.error('Failed to fetch summary/personas:', e);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [runId]);

  if (loading) {
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
          <div>
            <div className="font-medium">Loading results...</div>
          </div>
        </div>
      </div>
    );
  }

  // Parse results structure
  // Results typically contain control and treatment metrics
  const controlResults = results.control || results.control_metrics || {};
  const treatmentResults = results.treatment || results.treatment_metrics || {};
  const metrics = results.metrics || [];

  return (
    <div className="space-y-6 mt-4">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">A/B Test Results</h3>

        {/* Metrics comparison */}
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
              <div key={metricName} className="p-4 bg-white rounded-lg border border-gray-200">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900">{metricName}</h4>
                    {metric.description && (
                      <p className="text-sm text-gray-500 mt-1">{metric.description}</p>
                    )}
                  </div>
                  <div className={`flex items-center gap-1 text-sm font-medium ${
                    isImprovement ? 'text-green-600' : isDecline ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {isImprovement && <TrendingUp className="w-4 h-4" />}
                    {isDecline && <TrendingDown className="w-4 h-4" />}
                    {!isImprovement && !isDecline && <Minus className="w-4 h-4" />}
                    {percentChange !== '0' && `${isImprovement ? '+' : ''}${percentChange}%`}
                    {percentChange === '0' && 'No change'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Control</div>
                    <div className="text-2xl font-semibold text-gray-900">
                      {typeof controlValue === 'number' ? controlValue.toFixed(2) : controlValue}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Treatment</div>
                    <div className="text-2xl font-semibold text-gray-900">
                      {typeof treatmentValue === 'number' ? treatmentValue.toFixed(2) : treatmentValue}
                    </div>
                  </div>
                </div>

                {difference !== 0 && (
                  <div className="mt-2 text-sm text-gray-600">
                    Difference: {difference > 0 ? '+' : ''}
                    {typeof difference === 'number' ? difference.toFixed(2) : difference}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Statistical significance */}
      {results.statistical_significance && (
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-medium text-blue-900 mb-2">Statistical Significance</h4>
          <pre className="text-sm text-blue-800 overflow-auto">
            {JSON.stringify(results.statistical_significance, null, 2)}
          </pre>
        </div>
      )}

      {/* Persona breakdown */}
      {personas && (
        <PersonaBreakdown personas={personas} />
      )}

      {/* Full results JSON (collapsible) */}
      <details className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <summary className="font-medium text-gray-900 cursor-pointer">
          View full results JSON
        </summary>
        <pre className="mt-4 text-xs text-gray-600 overflow-auto max-h-96">
          {JSON.stringify(results, null, 2)}
        </pre>
      </details>
    </div>
  );
}
