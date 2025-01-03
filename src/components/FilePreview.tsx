import React from 'react';

interface FilePreviewProps {
  file: File | null;
  preview: string;
}

export default function FilePreview({ file, preview }: FilePreviewProps) {
  if (!file) return null;

  if (file.type === 'application/pdf') {
    return (
      <div className="mt-4 bg-gray-50 rounded-lg p-4 text-center">
        <p className="text-sm text-gray-600">
          PDF file selected: {file.name}
        </p>
      </div>
    );
  }

  if (preview) {
    return (
      <div className="mt-4">
        <img 
          src={preview} 
          alt="Preview" 
          className="max-h-48 mx-auto rounded-lg object-contain" 
        />
      </div>
    );
  }

  return null;
}