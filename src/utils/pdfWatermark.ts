import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { WatermarkOptions } from '../types/watermark';
import { watermarkConfig } from './watermarkConfig';

export async function applyPdfWatermark(
  file: File,
  options: WatermarkOptions
): Promise<Blob> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pages = pdfDoc.getPages();

    for (const page of pages) {
      const { width, height } = page.getSize();
      const fontSize = watermarkConfig.fontSize(Math.min(width, height));
      const textWidth = font.widthOfTextAtSize(options.text, fontSize);
      
      const spacingX = watermarkConfig.spacing.x(textWidth);
      const spacingY = watermarkConfig.spacing.y(fontSize);
      
      const numRows = Math.ceil(height / (spacingY * 0.5)) + 1;
      const numCols = Math.ceil(width / spacingX) + 1;

      for (let row = 0; row < numRows; row++) {
        const rowOffset = (row % 2) * (spacingX / 2);
        
        for (let col = 0; col < numCols; col++) {
          const x = (col * spacingX) - rowOffset;
          const y = row * (spacingY * 0.5);

          if (x < -textWidth || x > width + textWidth || y < -fontSize || y > height + fontSize) {
            continue;
          }

          try {
            page.drawText(options.text, {
              x,
              y,
              size: fontSize,
              font,
              opacity: watermarkConfig.opacity,
              rotate: degrees(watermarkConfig.rotation),
              color: rgb(
                watermarkConfig.color.r,
                watermarkConfig.color.g,
                watermarkConfig.color.b
              )
            });
          } catch (error) {
            console.error('Error drawing watermark:', error);
          }
        }
      }
    }

    const pdfBytes = await pdfDoc.save();
    return new Blob([pdfBytes], { type: 'application/pdf' });
  } catch (error) {
    console.error('PDF Processing Error:', error);
    throw new Error('Failed to process PDF file. Please ensure it is a valid PDF.');
  }
}