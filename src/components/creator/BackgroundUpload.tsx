import React, { useState, useCallback } from 'react';
import { Upload, Image as ImageIcon, Loader } from 'lucide-react';
import { detectTextAreas } from '../../utils/textDetection';
import { EditableArea } from '../../types/template';

interface BackgroundUploadProps {
  preview: string | null;
  onUpload: (file: File) => void;
  onTextDetection?: (areas: EditableArea[]) => void;
}

export function BackgroundUpload({ preview, onUpload, onTextDetection }: BackgroundUploadProps) {
  const [isDetecting, setIsDetecting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file');
      return;
    }

    setError(null);
    onUpload(file);
    
    if (onTextDetection) {
      try {
        setIsDetecting(true);
        const imageUrl = URL.createObjectURL(file);
        const textAreas = await detectTextAreas(imageUrl);
        URL.revokeObjectURL(imageUrl);
        onTextDetection(textAreas);
      } catch (error) {
        console.error('Text detection error:', error);
        setError('Failed to detect text in image. Please try again.');
      } finally {
        setIsDetecting(false);
      }
    }
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFile(file);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  return (
    <div className="relative w-full h-full">
      {preview ? (
        <>
          <img
            src={preview}
            alt="Template background"
            className="w-full h-full object-cover"
          />
          {isDetecting && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <div className="flex flex-col items-center gap-4 text-white">
                <Loader className="w-8 h-8 animate-spin" />
                <div className="text-center">
                  <p className="font-medium">Analyzing image...</p>
                  <p className="text-sm text-white/60">Detecting text and layout</p>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div
          className={`w-full h-full bg-white/5 rounded-2xl border-2 border-dashed transition-colors duration-200 flex flex-col items-center justify-center cursor-pointer
            ${isDragging ? 'border-neon-pink bg-neon-pink/10' : 'border-white/20 hover:border-white/40'}`}
          onClick={() => document.getElementById('background-upload')?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <div className={`w-16 h-16 rounded-xl flex items-center justify-center mb-4 transition-colors duration-200
            ${isDragging ? 'bg-neon-pink/20' : 'bg-white/10'}`}>
            {isDragging ? (
              <Upload className="w-8 h-8 text-neon-pink" />
            ) : (
              <ImageIcon className="w-8 h-8 text-white/60" />
            )}
          </div>
          <p className={`text-center mb-2 transition-colors duration-200
            ${isDragging ? 'text-neon-pink' : 'text-white/60'}`}>
            {isDragging ? 'Drop image here' : 'Upload template background'}
          </p>
          <p className="text-white/40 text-sm">
            Drag and drop or click to upload
          </p>
          {error && (
            <p className="mt-4 text-red-400 text-sm">{error}</p>
          )}
        </div>
      )}
      <input
        id="background-upload"
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}