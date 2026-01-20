'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Loader2, Play, CheckCircle, AlertCircle } from 'lucide-react';
import { SimulationStatus } from './SimulationStatus';
import { cn } from '@/lib/utils';

interface AvailableUrl {
  id: string;
  url: string;
  label: string;
  source: string;
  created_at?: string;
}

export function SimulationForm() {
  const [availableUrls, setAvailableUrls] = useState<AvailableUrl[]>([]);
  const [loadingUrls, setLoadingUrls] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runId, setRunId] = useState<number | null>(null);

  // Form state
  const [controlUrl, setControlUrl] = useState('');
  const [treatmentUrl, setTreatmentUrl] = useState('');
  const [controlUrlMode, setControlUrlMode] = useState<'select' | 'manual'>('select');
  const [treatmentUrlMode, setTreatmentUrlMode] = useState<'select' | 'manual'>('select');
  const [task, setTask] = useState('');
  const [termination, setTermination] = useState('');
  const [urlPurpose, setUrlPurpose] = useState('');
  const [numRuns, setNumRuns] = useState('2');

  // JSON fields
  const [metricsJson, setMetricsJson] = useState('[\n  {\n    "name": "example_metric",\n    "description": "Example metric description",\n    "source": "visited_urls",\n    "patterns": [["/start", "/end"]]\n  }\n]');
  const [attributesJson, setAttributesJson] = useState('[\n  {\n    "name": "age",\n    "distribution": {\n      "18-24": 0.4,\n      "25-34": 0.6\n    }\n  }\n]');
  const [personasJson, setPersonasJson] = useState('[\n  {\n    "name": "Early Adopter",\n    "description": "Tech-savvy users eager to try new products",\n    "points": 1.0\n  }\n]');

  useEffect(() => {
    async function fetchUrls() {
      try {
        const res = await fetch('/api/deployments/available-urls');
        if (!res.ok) throw new Error('Failed to fetch URLs');
        const data = await res.json();
        setAvailableUrls(data);
      } catch (e: any) {
        console.error('Error fetching URLs:', e);
      } finally {
        setLoadingUrls(false);
      }
    }
    fetchUrls();
  }, []);

  const validateJson = (jsonString: string, fieldName: string): string | null => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!Array.isArray(parsed)) {
        return `${fieldName} must be a JSON array`;
      }
      return null;
    } catch (e) {
      return `Invalid JSON in ${fieldName}`;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validate JSON fields
    const metricsError = validateJson(metricsJson, 'metrics_json');
    const attributesError = validateJson(attributesJson, 'attributes_json');
    const personasError = validateJson(personasJson, 'personas_json');

    if (metricsError || attributesError || personasError) {
      setError(metricsError || attributesError || personasError);
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/replica-simulate/simulations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          control_url: controlUrl,
          treatment_url: treatmentUrl,
          task,
          termination,
          metrics_json: metricsJson,
          attributes_json: attributesJson,
          personas_json: personasJson,
          url_purpose: urlPurpose,
          num_runs: numRuns,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.details || 'Failed to trigger simulation');
      }

      if (data.success) {
        if (data.run_id) {
          setRunId(data.run_id);
          setSuccess(true);
        } else {
          setSuccess(true);
          // Reset form after success
          setTimeout(() => {
            setSuccess(false);
            setControlUrl('');
            setTreatmentUrl('');
            setTask('');
            setTermination('');
            setUrlPurpose('');
          }, 3000);
        }
      }
    } catch (e: any) {
      setError(e.message || 'Failed to trigger simulation');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* URL Selection */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Control URL <span className="text-red-500">*</span>
          </label>
          {loadingUrls ? (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading available URLs...
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setControlUrlMode('select');
                    setControlUrl('');
                  }}
                  className={cn(
                    'px-3 py-2 text-sm rounded-lg border transition-colors',
                    controlUrlMode === 'select'
                      ? 'bg-blue-50 border-blue-500 text-blue-700'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  )}
                >
                  Select from list
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setControlUrlMode('manual');
                    setControlUrl('');
                  }}
                  className={cn(
                    'px-3 py-2 text-sm rounded-lg border transition-colors',
                    controlUrlMode === 'manual'
                      ? 'bg-blue-50 border-blue-500 text-blue-700'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  )}
                >
                  Enter manually
                </button>
              </div>

              {controlUrlMode === 'select' ? (
                <select
                  value={controlUrl}
                  onChange={(e) => setControlUrl(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm"
                  required
                >
                  <option value="">Select control URL...</option>
                  {availableUrls.length > 0 && (
                    <optgroup label="Available Deployments">
                      {availableUrls.map((url) => (
                        <option key={url.id} value={url.url}>
                          {url.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              ) : (
                <input
                  type="url"
                  value={controlUrl}
                  onChange={(e) => setControlUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm"
                  required
                />
              )}

              {controlUrl && controlUrl.startsWith('http') && (
                <div className="text-xs text-gray-500 p-2 bg-gray-50 rounded">
                  {controlUrl}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Treatment URL <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setTreatmentUrlMode('select');
                  setTreatmentUrl('');
                }}
                className={cn(
                  'px-3 py-2 text-sm rounded-lg border transition-colors',
                  treatmentUrlMode === 'select'
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                )}
              >
                Select from list
              </button>
              <button
                type="button"
                onClick={() => {
                  setTreatmentUrlMode('manual');
                  setTreatmentUrl('');
                }}
                className={cn(
                  'px-3 py-2 text-sm rounded-lg border transition-colors',
                  treatmentUrlMode === 'manual'
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                )}
              >
                Enter manually
              </button>
            </div>

            {treatmentUrlMode === 'select' ? (
              <select
                value={treatmentUrl}
                onChange={(e) => setTreatmentUrl(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg text-sm"
                required
              >
                <option value="">Select treatment URL...</option>
                {availableUrls.length > 0 && (
                  <optgroup label="Available Deployments">
                    {availableUrls.map((url) => (
                      <option key={url.id} value={url.url}>
                        {url.label}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            ) : (
              <input
                type="url"
                value={treatmentUrl}
                onChange={(e) => setTreatmentUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full p-3 border border-gray-300 rounded-lg text-sm"
                required
              />
            )}

            {treatmentUrl && treatmentUrl.startsWith('http') && (
              <div className="text-xs text-gray-500 p-2 bg-gray-50 rounded">
                {treatmentUrl}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Task */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Task <span className="text-red-500">*</span>
        </label>
        <textarea
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="e.g., Sign up for an account and explore the main features"
          className="w-full p-3 border border-gray-300 rounded-lg text-sm"
          rows={3}
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          Instructions for the simulation agents
        </p>
      </div>

      {/* Termination */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Termination Clause <span className="text-red-500">*</span>
        </label>
        <textarea
          value={termination}
          onChange={(e) => setTermination(e.target.value)}
          placeholder="e.g., When the user reaches the dashboard or completes onboarding"
          className="w-full p-3 border border-gray-300 rounded-lg text-sm"
          rows={2}
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          When to stop the simulation
        </p>
      </div>

      {/* URL Purpose */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          URL Purpose <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={urlPurpose}
          onChange={(e) => setUrlPurpose(e.target.value)}
          placeholder="e.g., A SaaS platform for project management"
          className="w-full p-3 border border-gray-300 rounded-lg text-sm"
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          Brief description of the website's main purpose
        </p>
      </div>

      {/* Number of Runs */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Number of Runs
        </label>
        <input
          type="number"
          value={numRuns}
          onChange={(e) => setNumRuns(e.target.value)}
          min="1"
          max="20"
          className="w-full p-3 border border-gray-300 rounded-lg text-sm"
        />
        <p className="mt-1 text-xs text-gray-500">
          Number of runs per URL (default: 2)
        </p>
      </div>

      {/* Metrics JSON */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Metrics JSON <span className="text-red-500">*</span>
        </label>
        <textarea
          value={metricsJson}
          onChange={(e) => setMetricsJson(e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg text-sm font-mono"
          rows={8}
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          JSON array of metric definitions
        </p>
      </div>

      {/* Attributes JSON */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Attributes JSON <span className="text-red-500">*</span>
        </label>
        <textarea
          value={attributesJson}
          onChange={(e) => setAttributesJson(e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg text-sm font-mono"
          rows={6}
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          JSON array of persona attribute distributions (values should sum to 1.0)
        </p>
      </div>

      {/* Personas JSON */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Personas JSON <span className="text-red-500">*</span>
        </label>
        <textarea
          value={personasJson}
          onChange={(e) => setPersonasJson(e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg text-sm font-mono"
          rows={6}
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          JSON array of persona segments (points should sum to 1.0)
        </p>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-medium text-red-700">Error</div>
            <div className="text-sm text-red-600 mt-1">{error}</div>
          </div>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-medium text-green-700">Simulation Triggered Successfully</div>
            <div className="text-sm text-green-600 mt-1">
              Workflow has been triggered in runreplica/replica-simulate
            </div>
          </div>
        </div>
      )}

      {/* Submit Button */}
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={submitting || success}
          className="min-w-[200px]"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Triggering Simulation...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Trigger Simulation
            </>
          )}
        </Button>
      </div>

      {/* Show status when run is triggered */}
      {runId && (
        <div className="mt-6">
          <SimulationStatus
            runId={runId}
            controlUrl={controlUrl}
            treatmentUrl={treatmentUrl}
            task={task}
            onComplete={() => {
              // Optionally refresh or do something when complete
            }}
          />
        </div>
      )}
    </form>
  );
}