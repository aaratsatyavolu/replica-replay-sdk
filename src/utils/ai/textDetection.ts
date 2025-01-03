import { createWorker } from 'tesseract.js';
import { DetectedText } from '../../types/ai';

export async function detectTextInImage(imageUrl: string): Promise<DetectedText[]> {
  try {
    const worker = await createWorker();
    await worker.loadLanguage('eng');
    await worker.initialize('eng');
    
    const { data: { words } } = await worker.recognize(imageUrl, {
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?@#$%&*()[]{}/<>-+=:;"\'',
    });
    
    await worker.terminate();

    return words
      .filter(word => word.confidence > 60)
      .map(word => ({
        text: word.text,
        confidence: word.confidence,
        bbox: {
          x0: word.bbox.x0,
          y0: word.bbox.y0,
          x1: word.bbox.x1,
          y1: word.bbox.y1
        },
        fontSize: Math.round((word.bbox.y1 - word.bbox.y0) * 0.8),
        font: 'Arial',
        color: '#000000'
      }));
  } catch (error) {
    console.error('Text detection error:', error);
    throw new Error('Failed to detect text in image');
  }
}