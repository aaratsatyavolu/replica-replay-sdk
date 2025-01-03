import { PDFDocument, PDFFont, PDFPage, rgb } from 'pdf-lib';
import { WatermarkOptions } from '../types/watermark';

export async function loadPdfDocument(arrayBuffer: ArrayBuffer): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(arrayBuffer, {
      updateMetadata: false,
      ignoreEncryption: true
    });
  } catch (error) {
    console.error('PDF Loading Error:', error);
    throw new Error('Invalid or corrupted PDF file');
  }
}

export function calculateTextDimensions(
  page: PDFPage,
  font: PDFFont,
  text: string,
  fontSize: number
) {
  const { width, height } = page.getSize();
  const textWidth = font.widthOfTextAtSize(text, fontSize);
  const textHeight = font.heightAtSize(fontSize);
  
  return {
    textWidth,
    textHeight,
    pageWidth: width,
    pageHeight: height
  };
}

export function calculateWatermarkParameters(
  dimensions: ReturnType<typeof calculateTextDimensions>
) {
  const { pageWidth, pageHeight } = dimensions;
  const baseFontSize = Math.max(24, Math.min(pageWidth, pageHeight) / 20);
  const spacing = Math.max(baseFontSize * 3, Math.min(pageWidth, pageHeight) / 8);
  
  return {
    fontSize: baseFontSize,
    spacing,
    rows: Math.ceil(pageHeight / spacing) + 2,
    cols: Math.ceil(pageWidth / spacing) + 2
  };
}

export function getWatermarkStyle(options: WatermarkOptions) {
  return {
    color: rgb(0.3, 0.3, 0.3),
    opacity: 0.3,
    rotation: -Math.PI / 4,
    ...options
  };
}