import React from 'react';

export function FloatingElements() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute -top-1/2 -right-1/2 w-[800px] h-[800px] opacity-20 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full blur-3xl animate-pulse" />
      <div className="absolute -bottom-1/2 -left-1/2 w-[800px] h-[800px] opacity-20 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full blur-3xl animate-pulse delay-1000" />
    </div>
  );
}