'use client';

import { useState } from 'react';
import { NetlifySiteList } from '@/components/netlify/NetlifySiteList';
import { NetlifyDeployList } from '@/components/netlify/NetlifyDeployList';
import { Header } from '@/components/dashboard/Header';

interface NetlifySite {
  id: string;
  name: string;
  connection_id: string;
  [key: string]: any;
}

interface NetlifyDeploy {
  id: string;
  url: string;
  deploy_url: string;
  [key: string]: any;
}

export default function NetlifyPage() {
  const [selectedSite, setSelectedSite] = useState<NetlifySite | null>(null);
  const [selectedDeploy, setSelectedDeploy] = useState<NetlifyDeploy | null>(null);

  const handleSelectDeploy = (deploy: NetlifyDeploy) => {
    setSelectedDeploy(deploy);
    // Copy URL to clipboard
    if (deploy.deploy_url) {
      navigator.clipboard.writeText(deploy.deploy_url);
    }
  };

  return (
    <>
      <Header title="Netlify" />
      <div className="p-8">
        <div className="max-w-4xl mx-auto">
          {selectedSite ? (
            <>
              <NetlifyDeployList
                siteId={selectedSite.id}
                siteName={selectedSite.name}
                connectionId={selectedSite.connection_id}
                onBack={() => {
                  setSelectedSite(null);
                  setSelectedDeploy(null);
                }}
                onSelectDeploy={handleSelectDeploy}
              />

              {selectedDeploy && selectedDeploy.deploy_url && (
                <div className="mt-6 p-4 bg-teal-50 border border-teal-200 rounded-lg">
                  <div className="text-sm text-teal-700 font-medium mb-1">
                    Selected Deployment (copied to clipboard)
                  </div>
                  <div className="text-teal-800 font-mono text-sm">{selectedDeploy.deploy_url}</div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-semibold">Netlify Sites</h1>
                <p className="text-gray-600 mt-1">Select a site to view deployments</p>
              </div>

              <NetlifySiteList onSelectSite={setSelectedSite} />
            </>
          )}
        </div>
      </div>
    </>
  );
}