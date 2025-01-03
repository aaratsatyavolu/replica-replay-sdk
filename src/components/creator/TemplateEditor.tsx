import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { nanoid } from 'nanoid';
import { Plus, Type, Image as ImageIcon } from 'lucide-react';
import { Template, EditableArea } from '../../types/template';
import { BackgroundUpload } from './BackgroundUpload';
import { EditorToolbar } from './EditorToolbar';
import { EditableAreaSettings } from './EditableAreaSettings';
import { ImageEditor } from './ImageEditor';
import { saveTemplate, getTemplate } from '../../utils/storage';
import { useAIImageProcessor } from '../../hooks/useAIImageProcessor';
import Moveable from 'react-moveable';

export default function TemplateEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [isAIProcessing, setIsAIProcessing] = useState(false);
  const { processor, error: aiError } = useAIImageProcessor();
  
  const [template, setTemplate] = useState<Template>({
    id: id || nanoid(),
    name: 'Untitled Template',
    preview: '',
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

  useEffect(() => {
    if (id) {
      const existingTemplate = getTemplate(id);
      if (existingTemplate) {
        setTemplate(existingTemplate);
      }
    }
  }, [id]);

  const handleBackgroundUpload = async (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const imageUrl = reader.result as string;
      setTemplate(prev => ({
        ...prev,
        preview: imageUrl
      }));

      // Start AI processing if available
      if (processor) {
        setIsAIProcessing(true);
        processor.processImage(imageUrl)
          .then(detectedTexts => {
            const newAreas = detectedTexts.map(text => ({
              id: nanoid(),
              type: 'text' as const,
              x: text.bbox.x0,
              y: text.bbox.y0,
              width: text.bbox.x1 - text.bbox.x0,
              height: text.bbox.y1 - text.bbox.y0,
              defaultValue: text.text,
              fontFamily: text.font,
              fontSize: text.fontSize,
              color: text.color,
              alignment: 'left' as const
            }));

            setTemplate(prev => ({
              ...prev,
              editableAreas: [...prev.editableAreas, ...newAreas]
            }));
          })
          .catch(error => {
            console.error('AI processing error:', error);
          })
          .finally(() => {
            setIsAIProcessing(false);
          });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    const updatedTemplate = {
      ...template,
      updatedAt: new Date().toISOString()
    };
    saveTemplate(updatedTemplate);
    navigate('/creator');
  };

  const handleAreaChange = (areaId: string, changes: Partial<EditableArea>) => {
    setTemplate(prev => ({
      ...prev,
      editableAreas: prev.editableAreas.map(area =>
        area.id === areaId ? { ...area, ...changes } : area
      )
    }));
  };

  const handleAreaDelete = (areaId: string) => {
    setTemplate(prev => ({
      ...prev,
      editableAreas: prev.editableAreas.filter(area => area.id !== areaId)
    }));
    setSelectedArea(null);
  };

  return (
    <div className="h-screen flex flex-col bg-black">
      <EditorToolbar
        templateName={template.name}
        onSave={handleSave}
        onNameChange={name => setTemplate(prev => ({ ...prev, name }))}
      />

      <div className="flex-1 flex">
        {/* Canvas */}
        <div className="flex-1 p-8">
          <div 
            ref={containerRef}
            className="relative w-[800px] h-[600px] mx-auto bg-white/5 rounded-2xl overflow-hidden"
          >
            {template.preview ? (
              <ImageEditor imageUrl={template.preview} />
            ) : (
              <BackgroundUpload
                preview={template.preview}
                onUpload={handleBackgroundUpload}
              />
            )}
          </div>
        </div>

        {/* Settings Panel */}
        <div className="w-80 bg-white/5 border-l border-white/10 p-6">
          {aiError && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-red-400 text-sm">{aiError}</p>
            </div>
          )}
          
          {isAIProcessing ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/20 mx-auto mb-4" />
              <p className="text-white/60">Processing image with AI...</p>
            </div>
          ) : selectedArea ? (
            <EditableAreaSettings
              area={template.editableAreas.find(a => a.id === selectedArea)!}
              onChange={changes => handleAreaChange(selectedArea, changes)}
              onDelete={() => handleAreaDelete(selectedArea)}
            />
          ) : (
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white mb-4">Add Elements</h3>
              <button
                onClick={() => {/* Add text area logic */}}
                className="w-full flex items-center gap-2 bg-white/10 px-4 py-3 rounded-xl hover:bg-white/20 transition-colors text-white"
              >
                <Type className="w-5 h-5" />
                Add Text Area
              </button>
              <button
                onClick={() => {/* Add image area logic */}}
                className="w-full flex items-center gap-2 bg-white/10 px-4 py-3 rounded-xl hover:bg-white/20 transition-colors text-white"
              >
                <ImageIcon className="w-5 h-5" />
                Add Image Area
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}