import React from 'react';
import { Trash2 } from 'lucide-react';
import { EditableArea } from '../../types/template';

interface EditableAreaSettingsProps {
  area: EditableArea;
  onChange: (changes: Partial<EditableArea>) => void;
  onDelete: () => void;
}

export function EditableAreaSettings({
  area,
  onChange,
  onDelete
}: EditableAreaSettingsProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-white">
          {area.type === 'text' ? 'Text Area' : 'Image Area'} Settings
        </h3>
        <button
          onClick={onDelete}
          className="p-2 text-white/60 hover:text-white transition-colors"
          title="Delete Area"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {area.type === 'text' && (
        <>
          <div>
            <label className="block text-sm font-medium text-white/80 mb-2">
              Default Text
            </label>
            <input
              type="text"
              value={area.defaultValue}
              onChange={e => onChange({ defaultValue: e.target.value })}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white/80 mb-2">
              Font Family
            </label>
            <select
              value={area.fontFamily}
              onChange={e => onChange({ fontFamily: e.target.value })}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white"
            >
              <option value="Arial">Arial</option>
              <option value="Helvetica">Helvetica</option>
              <option value="Times New Roman">Times New Roman</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-white/80 mb-2">
              Font Size
            </label>
            <input
              type="number"
              value={area.fontSize}
              onChange={e => onChange({ fontSize: parseInt(e.target.value) })}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white/80 mb-2">
              Color
            </label>
            <input
              type="color"
              value={area.color}
              onChange={e => onChange({ color: e.target.value })}
              className="w-full h-10 rounded-xl cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white/80 mb-2">
              Alignment
            </label>
            <select
              value={area.alignment}
              onChange={e => onChange({ alignment: e.target.value as 'left' | 'center' | 'right' })}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white"
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
        </>
      )}

      {area.type === 'image' && (
        <div className="text-white/60 text-center py-4">
          Image areas will be customizable by users when editing the template
        </div>
      )}
    </div>
  );
}