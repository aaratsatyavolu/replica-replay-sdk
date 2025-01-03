import { fabric } from 'fabric';
import { DetectedText } from '../../types/ai';
import { detectTextInImage } from './textDetection';
import { extractColorFromRegion } from './colorExtraction';

export async function analyzeImage(
  imageUrl: string,
  canvas: fabric.Canvas | null
): Promise<DetectedText[]> {
  try {
    // 1. Detect text locations and content
    const detectedTexts = await detectTextInImage(imageUrl);
    
    // 2. Analyze each text region in parallel
    const enrichedTexts = await Promise.all(
      detectedTexts.map(async (text) => {
        const color = await extractColorFromRegion(imageUrl, text.bbox);

        // Add text to canvas if available
        if (canvas) {
          const fabricText = new fabric.Text(text.text, {
            left: text.bbox.x0,
            top: text.bbox.y0,
            fontSize: text.fontSize,
            fontFamily: 'Arial', // Default font
            fill: color,
            selectable: true,
            editable: true
          });
          canvas.add(fabricText);
        }

        return {
          ...text,
          color,
          font: 'Arial' // Default font for now
        };
      })
    );

    return enrichedTexts;
  } catch (error) {
    console.error('Image analysis error:', error);
    throw error;
  }
}