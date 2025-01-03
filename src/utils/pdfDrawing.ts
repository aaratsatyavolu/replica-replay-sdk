import { PDFPage, PDFFont, rgb } from 'pdf-lib';
import { WatermarkOptions } from '../types/watermark';
import { WatermarkGrid } from './pdfPatterns';

export function drawGridWatermark(
  page: PDFPage,
  font: PDFFont,
  text: string,
  grid: WatermarkGrid,
  options: WatermarkOptions
): void {
  const { width, height } = page.getSize();
  const { spacing, fontSize } = grid;

  // Create a denser grid pattern
  for (let y = 0; y <= height + spacing; y += spacing) {
    for (let x = 0; x <= width + spacing; x += spacing) {
      try {
        page.drawText(text, {
          x,
          y,
          font,
          size: fontSize,
          opacity: options.opacity ?? 0.3,
          rotate: options.rotation ?? -Math.PI / 4,
          color: rgb(0.3, 0.3, 0.3)
        });
      } catch (error) {
        console.error('Error drawing watermark on page:', error);
      }
    }
  }
}