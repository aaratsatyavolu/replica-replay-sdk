import { WatermarkOptions } from '../types/watermark';
import { applyImageWatermark } from './imageWatermark';
import { applyPdfWatermark } from './pdfWatermark';
import { convertHeicToJpeg } from './heicConverter';
import { trackEvent } from './analytics/posthog';

export type { ProcessingStatus } from '../types/watermark';

const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/heic',
  'image/heif'
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export async function applyWatermark(
  file: File,
  watermarkText: string
): Promise<Blob> {
  if (!file) {
    throw new Error('No file provided');
  }

  const fileType = file.type.toLowerCase();
  if (!ALLOWED_TYPES.includes(fileType)) {
    throw new Error('Unsupported file type. Please upload PDF, JPG, PNG, GIF, or HEIC files only');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('File size exceeds 10MB limit');
  }

  if (!watermarkText.trim()) {
    throw new Error('Please provide watermark text');
  }

  const options: WatermarkOptions = {
    text: watermarkText,
    opacity: 0.3,
    rotation: -Math.PI / 4,
    color: { r: 0.3, g: 0.3, b: 0.3 } // Darker gray for better visibility
  };

  try {
    let processableFile = file;
    
    if (fileType === 'image/heic' || fileType === 'image/heif') {
      processableFile = await convertHeicToJpeg(file);
    }

    const result = processableFile.type === 'application/pdf' 
      ? await applyPdfWatermark(processableFile, options)
      : await applyImageWatermark(processableFile, options);

    // Track successful watermark application
    trackEvent('watermark_applied', {
      file_type: fileType,
      file_size: file.size,
      watermark_length: watermarkText.length
    });
    
    return result;
  } catch (error) {
    // Track watermark failure
    trackEvent('watermark_failed', {
      file_type: fileType,
      file_size: file.size,
      error_message: error instanceof Error ? error.message : 'Unknown error'
    });

    console.error('Processing Error:', error);
    throw new Error(
      `Failed to process ${fileType === 'application/pdf' ? 'PDF' : 'image'} file. ` +
      'Please ensure the file is not corrupted and try again.'
    );
  }
}