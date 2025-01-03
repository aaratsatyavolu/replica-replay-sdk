import React, { useCallback } from 'react';
import { Upload, CheckCircle } from 'lucide-react';

interface FileUploadProps {
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  hasFile: boolean;
  preview?: string;
  fileName?: string;
}

export default function FileUpload({
  onFileChange,
  fileInputRef,
  hasFile,
  fileName,
}: FileUploadProps) {
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0 && fileInputRef.current) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(files[0]);
      fileInputRef.current.files = dataTransfer.files;
      onFileChange({ target: { files: dataTransfer.files } } as any);
    }
  }, [fileInputRef, onFileChange]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  return (
    <div className="relative group">
      <div className="absolute -inset-0.5 bg-gradient-to-r from-neon-pink via-neon-purple to-neon-blue rounded-2xl opacity-75 group-hover:opacity-100 transition-opacity blur-lg"></div>
      
      <div className="relative bg-black/50 backdrop-blur-xl p-8 rounded-xl">
        <div 
          className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${
            hasFile 
              ? 'border-neon-pink bg-neon-pink/5' 
              : 'border-white/20 hover:border-neon-pink/50 group-hover:bg-white/5'
          }`}
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileChange}
            accept=".pdf,.jpg,.jpeg,.png,.gif,.heic,.heif"
            className="hidden"
          />
          
          {hasFile ? (
            <CheckCircle className="mx-auto h-12 w-12 text-neon-pink" />
          ) : (
            <Upload className="mx-auto h-12 w-12 text-white/60 group-hover:text-neon-pink transition-colors" />
          )}
          
          <p className="mt-4 text-sm text-white/80 group-hover:text-white transition-colors">
            {hasFile ? 'File uploaded successfully' : 'Click to upload or drag and drop'}
          </p>
          
          <p className="mt-2 text-xs text-white/60">
            PDF, JPG, PNG, GIF, HEIC up to 10MB
          </p>
          
          {fileName && (
            <p className="mt-4 text-sm font-medium text-neon-pink">
              {fileName}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}