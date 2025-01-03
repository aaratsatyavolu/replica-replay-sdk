import React from 'react';

export function AdUnit() {
  return (
    <div className="min-h-[100px] bg-white/5 rounded-xl border border-white/10 overflow-hidden">
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client="ca-pub-6755099584547041"
        data-ad-slot="auto"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}