import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Upload, Type, Download, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { applyWatermark, ProcessingStatus } from '../utils/watermark';
import { triggerConfetti } from '../utils/confetti';
import FileUpload from './FileUpload';
import ProcessButton from './ProcessButton';
import ErrorMessage from './ErrorMessage';
import FilePreview from './FilePreview';
import { SecurityBadge } from './ui/SecurityBadge';
import { CopyrightInput } from './watermark/CopyrightInput';

function StepHeader({ 
  number, 
  title, 
  icon: Icon,
  required
}: { 
  number: number; 
  title: string; 
  icon: React.ElementType;
  required?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-8 h-8 rounded-full bg-white/10 text-white/60 flex items-center justify-center">
        {number}
      </div>
      <h2 className="text-lg font-medium text-white">{title}</h2>
      <Icon className="w-5 h-5 text-white/40" />
      {required && (
        <span className="ml-auto text-xs text-neon-pink">Required</span>
      )}
    </div>
  );
}

export default function ToolPage() {
  const [file, setFile] = useState<File | null>(null);
  const [copyrightText, setCopyrightText] = useState('');
  const [preview, setPreview] = useState<string>('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<ProcessingStatus>('idle');
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [hasTriggeredConfetti, setHasTriggeredConfetti] = useState(false);

  useEffect(() => {
    if (status === 'completed' && !hasTriggeredConfetti) {
      triggerConfetti();
      setHasTriggeredConfetti(true);
    }
  }, [status, hasTriggeredConfetti]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    setError('');
    setStatus('idle');
    setProcessedBlob(null);
    setHasTriggeredConfetti(false);

    if (!selectedFile) return;

    setFile(selectedFile);

    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview('');
    }
  };

  const handleProcess = async () => {
    if (!file || !copyrightText.trim()) {
      setError('Please provide both a file and watermark text.');
      return;
    }

    try {
      setStatus('processing');
      setError('');
      const watermarkedBlob = await applyWatermark(file, copyrightText.trim());
      setProcessedBlob(watermarkedBlob);
      setStatus('completed');
    } catch (err) {
      console.error('Processing error:', err);
      setError(err instanceof Error ? err.message : 'Error processing file. Please try again.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!processedBlob || !file) return;
    
    const url = URL.createObjectURL(processedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `watermarked-${file.name}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFile(null);
    setCopyrightText('');
    setPreview('');
    setError('');
    setStatus('idle');
    setProcessedBlob(null);
    setHasTriggeredConfetti(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const isFormValid = file && copyrightText.trim().length > 0;

  return (
    <div className="min-h-screen bg-black py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center mb-8">
          <Link 
            to="/" 
            className="flex items-center text-neon-pink hover:text-neon-purple transition-colors"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back to Home
          </Link>
        </div>

        <div className="text-center mb-4">
          <h1 className="text-4xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-neon-pink to-neon-purple">
            Protect Your Work
          </h1>
          <SecurityBadge />
        </div>

        <div className="space-y-6">
          {/* Step 1: Upload */}
          <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-xl">
            <StepHeader
              number={1}
              title="Upload Your File"
              icon={Upload}
              required
            />
            {!file ? (
              <FileUpload
                onFileChange={handleFileChange}
                fileInputRef={fileInputRef}
                hasFile={!!file}
                preview={preview}
                fileName={file?.name}
              />
            ) : (
              <div className="text-sm text-white/80 flex items-center gap-2">
                <span>Selected file:</span>
                <span className="text-neon-pink font-medium">{file.name}</span>
              </div>
            )}
          </div>

          {/* Step 2: Copyright Text */}
          <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-xl">
            <StepHeader
              number={2}
              title="Add Watermark Text"
              icon={Type}
              required
            />
            <input
              type="text"
              value={copyrightText}
              onChange={(e) => setCopyrightText(e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-neon-pink focus:border-transparent outline-none transition-all"
              placeholder="Your watermark text here..."
              required
            />
          </div>

          {/* Step 3: Download */}
          <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-xl">
            <StepHeader
              number={3}
              title="Download Watermarked File"
              icon={Download}
            />
            <div className="mt-6">
              <ErrorMessage message={error} />
              <ProcessButton
                status={status}
                onClick={status === 'completed' ? handleDownload : handleProcess}
                disabled={!isFormValid}
              />
            </div>
          </div>

          {/* Reset Button */}
          {status === 'completed' && (
            <button
              onClick={handleReset}
              className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white px-8 py-4 rounded-xl transition-colors"
            >
              <RefreshCw className="w-5 h-5" />
              Watermark Another File
            </button>
          )}
        </div>
      </div>
    </div>
  );
}