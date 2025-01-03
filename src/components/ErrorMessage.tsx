import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorMessageProps {
  message: string;
}

export default function ErrorMessage({ message }: ErrorMessageProps) {
  if (!message) return null;
  
  return (
    <div className="flex items-center text-red-600 bg-red-50 p-4 rounded-md">
      <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
      <span className="text-sm">{message}</span>
    </div>
  );
}