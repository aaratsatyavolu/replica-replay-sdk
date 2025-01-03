import React from 'react';
import { Shield } from 'lucide-react';

export function SecurityBadge() {
  return (
    <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl p-4">
      <div className="flex-shrink-0">
        <Shield className="w-5 h-5 text-neon-pink" />
      </div>
      <p className="text-sm text-white/80">
        We never store any of your files. All processing happens in your browser.
      </p>
    </div>
  );
}