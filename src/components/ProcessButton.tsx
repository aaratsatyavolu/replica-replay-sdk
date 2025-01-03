import React from 'react';
import { Download, Loader, PartyPopper } from 'lucide-react';
import { ProcessingStatus } from '../utils/watermark';

interface ProcessButtonProps {
  status: ProcessingStatus;
  onClick: () => void;
  disabled: boolean;
}

export default function ProcessButton({ status, onClick, disabled }: ProcessButtonProps) {
  const getButtonStyles = () => {
    switch (status) {
      case 'completed':
        return 'bg-green-600 hover:bg-green-700 animate-bounce';
      case 'processing':
        return 'bg-indigo-600 opacity-50 cursor-not-allowed';
      default:
        return disabled 
          ? 'bg-gray-600 opacity-50 cursor-not-allowed' 
          : 'bg-indigo-600 hover:bg-indigo-700';
    }
  };

  const getButtonContent = () => {
    switch (status) {
      case 'processing':
        return (
          <>
            <Loader className="mr-2 h-5 w-5 animate-spin" />
            Processing...
          </>
        );
      case 'completed':
        return (
          <>
            <PartyPopper className="mr-2 h-5 w-5" />
            Download is Ready, Click Here!
          </>
        );
      default:
        return (
          <>
            <Download className="mr-2 h-5 w-5" />
            {disabled ? 'Complete Required Fields' : 'Process'}
          </>
        );
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || status === 'processing'}
      className={`w-full flex items-center justify-center px-8 py-4 mt-4 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-300 ${getButtonStyles()}`}
    >
      {getButtonContent()}
    </button>
  );
}