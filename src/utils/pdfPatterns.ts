import { PDFPage, rgb } from 'pdf-lib';
import { WatermarkOptions } from '../types/watermark';

export interface WatermarkGrid {
  width: number;
  height: number;
  spacing: number;
  fontSize: number;
}

export function calculateGrid(page: PDFPage, fontSize: number): WatermarkGrid {
  const { width, height } = page.getSize();
  return {
    width,
    height,
    spacing: Math.min(width, height) / 6, // Decreased spacing for denser pattern
    fontSize: Math.max(24, fontSize) // Ensure minimum readable size
  };
}

export function getWatermarkStyle(options: WatermarkOptions) {
  return {
    color: rgb(0.3, 0.3, 0.3), // Darker gray for better visibility
    opacity: Math.min(0.3, options.opacity ?? 0.3), // Cap opacity
    fontSize: options.fontSize ?? 36
  };
}