import { WatermarkOptions } from '../types/watermark';
import { watermarkConfig } from './watermarkConfig';

export async function applyImageWatermark(
  file: File,
  options: WatermarkOptions
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      // Draw original image
      ctx.drawImage(img, 0, 0);
      
      // Configure watermark
      const fontSize = watermarkConfig.fontSize(Math.min(canvas.width, canvas.height));
      ctx.font = `${fontSize}px Helvetica-Bold, Arial-Bold, sans-serif`;
      ctx.fillStyle = `rgba(
        ${Math.round(watermarkConfig.color.r * 255)},
        ${Math.round(watermarkConfig.color.g * 255)},
        ${Math.round(watermarkConfig.color.b * 255)},
        ${watermarkConfig.opacity}
      )`;
      
      // Measure text for spacing
      const textWidth = ctx.measureText(options.text).width;
      const spacingX = watermarkConfig.spacing.x(textWidth);
      const spacingY = watermarkConfig.spacing.y(fontSize);
      
      // Calculate grid
      const numRows = Math.ceil(canvas.height / spacingY) + 1;
      const numCols = Math.ceil(canvas.width / spacingX) + 1;

      // Draw watermarks
      for (let row = 0; row < numRows; row++) {
        const rowOffset = (row % 2) * (spacingX / 2);
        
        for (let col = 0; col < numCols; col++) {
          const x = (col * spacingX) - rowOffset;
          const y = row * spacingY;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate((watermarkConfig.rotation * Math.PI) / 180);
          ctx.fillText(options.text, 0, 0);
          ctx.restore();
        }
      }

      // Convert to blob
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to create image blob'));
        },
        file.type,
        1.0
      );
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}