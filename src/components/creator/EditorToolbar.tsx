import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';

interface EditorToolbarProps {
  templateName: string;
  onSave: () => void;
  onNameChange: (name: string) => void;
}

export function EditorToolbar({ templateName, onSave, onNameChange }: EditorToolbarProps) {
  return (
    <div className="h-16 bg-white/5 border-b border-white/10 px-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Link
          to="/creator"
          className="flex items-center text-white/80 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <input
          type="text"
          value={templateName}
          onChange={(e) => onNameChange(e.target.value)}
          className="bg-transparent text-white text-lg font-medium focus:outline-none focus:ring-2 focus:ring-neon-pink/50 px-2 py-1 rounded"
          placeholder="Enter template name"
        />
      </div>
      
      <button
        onClick={onSave}
        className="inline-flex items-center gap-2 bg-neon-pink px-4 py-2 rounded-full text-white hover:bg-neon-purple transition-colors"
      >
        <Save className="w-4 h-4" />
        Save Template
      </button>
    </div>
  );
}