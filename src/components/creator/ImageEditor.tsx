import React, { useState, useEffect, useCallback } from 'react';
import { Loader } from 'lucide-react';
import { useAIImageProcessor } from '../../hooks/useAIImageProcessor';
import { DetectedText, TextReplacement } from '../../types/ai';

interface ImageEditorProps {
  imageUrl: string;
  onUpdate?: (newImageUrl: string) => void;
}

export function ImageEditor({ imageUrl, onUpdate }: ImageEditorProps) {
  const [detectedTexts, setDetectedTexts] = useState<DetectedText[]>([]);
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(imageUrl);
  const { processor, error } = useAIImageProcessor();

  const processImage = useCallback(async () => {
    if (!processor || !imageUrl) return;

    setIsProcessing(true);
    try {
      const texts = await processor.processImage(imageUrl);
      setDetectedTexts(texts);
      const initialEdits = texts.reduce((acc, text) => ({
        ...acc,
        [text.text]: text.text
      }), {});
      setEditedTexts(initialEdits);
    } catch (err) {
      console.error('Failed to process image:', err);
    } finally {
      setIsProcessing(false);
    }
  }, [imageUrl, processor]);

  useEffect(() => {
    processImage();
  }, [processImage]);

  const handleTextEdit = async (originalText: string, newText: string) => {
    if (!processor || originalText === newText) return;

    setEditedTexts(prev => ({
      ...prev,
      [originalText]: newText
    }));

    const replacements: TextReplacement[] = detectedTexts
      .filter(text => text.text === originalText)
      .map(text => ({
        original: text,
        newText
      }));

    if (replacements.length === 0) return;

    setIsProcessing(true);
    try {
      const newImageUrl = await processor.replaceText(previewUrl, replacements);
      setPreviewUrl(newImageUrl);
      onUpdate?.(newImageUrl);
    } catch (err) {
      console.error('Failed to update image:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (error) {
    return (
      <div className="p-4 bg-red-500/10 rounded-xl">
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <img 
        src={previewUrl} 
        alt="Editable template"
        className="w-full h-full object-contain rounded-xl"
      />

      {!isProcessing && detectedTexts.map((text, index) => (
        <div
          key={index}
          className="absolute bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg p-2"
          style={{
            left: `${(text.bbox.x0 / text.bbox.x1) * 100}%`,
            top: `${(text.bbox.y0 / text.bbox.y1) * 100}%`,
            minWidth: '200px'
          }}
        >
          <input
            type="text"
            value={editedTexts[text.text] || text.text}
            onChange={(e) => handleTextEdit(text.text, e.target.value)}
            className="w-full bg-transparent border-none text-white focus:outline-none focus:ring-2 focus:ring-neon-pink rounded px-2 py-1"
            style={{
              fontFamily: text.font || 'Arial',
              fontSize: `${text.fontSize}px`,
              color: text.color || '#FFFFFF'
            }}
          />
          <div className="text-xs text-white/60 mt-1">
            Font: {text.font || 'Arial'} • Size: {text.fontSize}px
          </div>
        </div>
      ))}

      {isProcessing && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-xl">
          <div className="flex flex-col items-center gap-4 text-white">
            <Loader className="w-8 h-8 animate-spin" />
            <p className="text-lg font-medium">Processing image...</p>
            <p className="text-sm text-white/60">
              {detectedTexts.length === 0 ? 'Analyzing text and fonts...' : 'Applying changes...'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}