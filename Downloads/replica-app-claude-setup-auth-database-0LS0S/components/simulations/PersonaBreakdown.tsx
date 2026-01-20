'use client';

interface PersonaBreakdownProps {
  personas: any;
}

export function PersonaBreakdown({ personas }: PersonaBreakdownProps) {
  // Parse persona data - could be array or object
  const personaList = Array.isArray(personas) ? personas : personas.personas || [];
  const attributes = personas.attributes || {};

  return (
    <div className="space-y-6 mt-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Persona Breakdown</h3>

        {/* Personas */}
        {personaList.length > 0 && (
          <div className="space-y-4 mb-6">
            {personaList.map((persona: any, idx: number) => (
              <div key={idx} className="p-4 bg-white rounded-lg border border-gray-200">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900">
                      {persona.name || `Persona ${idx + 1}`}
                    </h4>
                    {persona.description && (
                      <p className="text-sm text-gray-500 mt-1">{persona.description}</p>
                    )}
                  </div>
                  {persona.points !== undefined && (
                    <div className="text-sm font-medium text-gray-600">
                      {typeof persona.points === 'number' ? (persona.points * 100).toFixed(1) : persona.points}%
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Attributes */}
        {Object.keys(attributes).length > 0 && (
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Attribute Distributions</h4>
            <div className="space-y-4">
              {Object.entries(attributes).map(([attrName, distribution]: [string, any]) => (
                <div key={attrName} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <h5 className="font-medium text-gray-900 mb-3 capitalize">{attrName}</h5>
                  <div className="space-y-2">
                    {typeof distribution === 'object' && Object.entries(distribution).map(([key, value]: [string, any]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">{key}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-32 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-500 h-2 rounded-full"
                              style={{ width: `${(typeof value === 'number' ? value : parseFloat(value || 0)) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-700 w-12 text-right">
                            {typeof value === 'number' ? (value * 100).toFixed(1) : value}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Raw data (collapsible) */}
        <details className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <summary className="font-medium text-gray-900 cursor-pointer">
            View persona plan JSON
          </summary>
          <pre className="mt-4 text-xs text-gray-600 overflow-auto max-h-96">
            {JSON.stringify(personas, null, 2)}
          </pre>
        </details>
      </div>
    </div>
  );
}
