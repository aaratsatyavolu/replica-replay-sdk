import { createWorker } from 'tesseract.js';
import { EditableArea } from '../types/template';
import { nanoid } from 'nanoid';

export async function detectTextAreas(imageUrl: string): Promise<EditableArea[]> {
  try {
    // Initialize Tesseract worker
    const worker = await createWorker();
    
    // Load and initialize English language data
    await worker.loadLanguage('eng');
    await worker.initialize('eng');

    // Recognize text in the image
    const { data } = await worker.recognize(imageUrl);

    // Clean up worker
    await worker.terminate();

    // Convert Tesseract results to editable areas
    return data.words
      .filter(word => word.confidence > 60) // Only include high-confidence words
      .map(word => ({
        id: nanoid(),
        type: 'text' as const,
        x: word.bbox.x0,
        y: word.bbox.y0,
        width: word.bbox.x1 - word.bbox.x0,
        height: word.bbox.y1 - word.bbox.y0,
        defaultValue: word.text,
        fontFamily: 'Arial',
        fontSize: Math.round((word.bbox.y1 - word.bbox.y0) * 0.8),
        color: '#FFFFFF',
        alignment: 'left' as const
      }));
  } catch (error) {
    console.error('Text detection error:', error);
    throw new Error('Failed to detect text in image');
  }
}