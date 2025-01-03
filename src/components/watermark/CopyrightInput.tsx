import React from 'react';

interface CopyrightInputProps {
  value: string;
  onChange: (value: string) => void;
  isRequired?: boolean;
}

export function CopyrightInput({ value, onChange, isRequired = false }: CopyrightInputProps) {
  return (
    <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-xl">
      <div className="flex items-center justify-between mb-2">
        <label className="block text-sm font-medium text-gray-200">
          Watermark Text
        </label>
        {isRequired && (
          <span className="text-xs text-neon-pink">Required</span>
        )}
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-4 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-neon-pink focus:border-transparent outline-none transition-all ${
          isRequired && !value.trim() ? 'border-neon-pink/50' : ''
        }`}
        placeholder="Your watermark text here..."
        required={isRequired}
      />
    </div>
  );
}