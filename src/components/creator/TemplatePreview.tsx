import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import { Template, EditableArea } from '../../types/template';
import { applyWatermark } from '../../utils/watermark';

export default function TemplatePreview() {
  const { id } = useParams();
  const [template, setTemplate] = useState<Template | null>(null);
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    // TODO: Fetch template data
    // For now using mock data
    setTemplate({
      id: id!,
      name: 'Sample Template',
      preview: 'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba',
      editableAreas: [],
      watermarkSettings: {
        text: '© 2024 Preview',
        opacity: 0.3,
        density: 1,
        angle: -45,
        size: 24
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }, [id]);

  const handleValueChange = (areaId: string, value: string) => {
    setEditedValues(prev => ({
      ...prev,
      [areaId]: value
    }));
  };

  const handleDownload = async () => {
    if (!template) return;

    try {
      // TODO: Generate final image with edited values
      // For now just applying watermark
      const response = await fetch(template.preview);
      const blob = await response.blob();
      const file = new File([blob], 'template.jpg', { type: 'image/jpeg' });
      const watermarkedBlob = await applyWatermark(file, template.watermarkSettings.text);
      
      // Create download link
      const url = URL.createObjectURL(watermarkedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `watermarked-${template.name}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating preview:', error);
    }
  };

  if (!template) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="h-16 bg-white/5 border-b border-white/10 px-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/creator"
            className="flex items-center text-white/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-white text-lg font-medium">{template.name}</h1>
        </div>
        
        <button
          onClick={handleDownload}
          className="inline-flex items-center gap-2 bg-neon-pink px-4 py-2 rounded-full text-white hover:bg-neon-purple transition-colors"
        >
          <Download className="w-4 h-4" />
          Download
        </button>
      </div>

      {/* Preview Area */}
      <div className="flex h-[calc(100vh-64px)]">
        {/* Canvas */}
        <div className="flex-1 overflow-auto p-8">
          <div className="relative w-[800px] h-[600px] mx-auto bg-white rounded-2xl shadow-2xl">
            {template.editableAreas.map(area => (
              <EditableField
                key={area.id}
                area={area}
                value={editedValues[area.id] || area.defaultValue || ''}
                onChange={value => handleValueChange(area.id, value)}
              />
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="w-80 bg-white/5 border-l border-white/10 p-6">
          <h3 className="text-lg font-medium text-white mb-6">Edit Content</h3>
          <div className="space-y-6">
            {template.editableAreas.map(area => (
              <div key={area.id}>
                <label className="block text-sm font-medium text-white/80 mb-2">
                  {area.type === 'text' ? 'Text Content' : 'Image'}
                </label>
                {area.type === 'text' ? (
                  <input
                    type="text"
                    value={editedValues[area.id] || area.defaultValue || ''}
                    onChange={e => handleValueChange(area.id, e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white"
                  />
                ) : (
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          handleValueChange(area.id, reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EditableField({
  area,
  value,
  onChange
}: {
  area: EditableArea;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div
      className="absolute"
      style={{
        left: area.x,
        top: area.y,
        width: area.width,
        height: area.height
      }}
    >
      {area.type === 'text' ? (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{
            fontFamily: area.fontFamily,
            fontSize: area.fontSize,
            color: area.color,
            textAlign: area.alignment || 'left'
          }}
          className="w-full h-full border-none outline-none bg-transparent"
        />
      ) : (
        <div className="w-full h-full">
          {value ? (
            <img
              src={value}
              alt="User uploaded"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full border-2 border-dashed border-gray-300 flex items-center justify-center">
              <span className="text-gray-400">Click to upload image</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}