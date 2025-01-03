import Replicate from 'replicate';
import { BoundingBox } from '../../types/ai';

const FONT_RECOGNITION_MODEL = "zsxkib/font-recognition:97a115f8b5c83c2b22a272e0a1cd52dc5e309b43b9b96015e342ad13a1a8484b";
const COMMON_FONTS = ['Arial', 'Helvetica', 'Times New Roman', 'Georgia', 'Verdana'];

interface FontAnalysisResult {
  font_name: string;
  confidence: number;
}

export async function analyzeFontInRegion(
  replicate: Replicate,
  imageUrl: string,
  bbox: BoundingBox
): Promise<string> {
  try {
    // Extract the text region from the image
    const croppedImage = await cropImageRegion(imageUrl, bbox);
    
    // Run font recognition model
    const output = await replicate.run(
      FONT_RECOGNITION_MODEL,
      {
        input: {
          image: croppedImage,
          min_confidence: 0.7
        }
      }
    ) as FontAnalysisResult;

    // Validate result
    if (!output || !output.font_name || output.confidence < 0.7) {
      console.warn('Low confidence font detection, using fallback');
      return findClosestCommonFont(output?.font_name);
    }

    return output.font_name;
  } catch (error) {
    console.error('Font analysis error:', error);
    return COMMON_FONTS[0]; // Fallback to first common font
  }
}

async function cropImageRegion(imageUrl: string, bbox: BoundingBox): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      const width = bbox.x1 - bbox.x0;
      const height = bbox.y1 - bbox.y0;
      
      canvas.width = width;
      canvas.height = height;

      // Draw the cropped region
      ctx.drawImage(
        img,
        bbox.x0, bbox.y0, width, height,
        0, 0, width, height
      );

      // Convert to base64
      resolve(canvas.toDataURL('image/png'));
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = imageUrl;
  });
}

function findClosestCommonFont(detectedFont?: string): string {
  if (!detectedFont) return COMMON_FONTS[0];
  
  // Simple string similarity check
  const similarity = (a: string, b: string) => {
    const aLower = a.toLowerCase();
    const bLower = b.toLowerCase();
    return aLower.includes(bLower) || bLower.includes(aLower);
  };

  const match = COMMON_FONTS.find(font => 
    similarity(font, detectedFont)
  );

  return match || COMMON_FONTS[0];
}