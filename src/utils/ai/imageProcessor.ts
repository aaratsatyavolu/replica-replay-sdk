import Replicate from 'replicate';
import { DetectedText, TextReplacement } from '../../types/ai';
import { detectTextInImage } from './textDetection';
import { analyzeFontInRegion } from './fontAnalysis';
import { extractColorFromRegion } from './colorExtraction';

const TEXT_DETECTION_BATCH_SIZE = 5;

export class AIImageProcessor {
  private replicate: Replicate;
  private processingQueue: Promise<any>[] = [];

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('Replicate API key is required');
    }
    
    this.replicate = new Replicate({
      auth: apiKey,
    });
  }

  async processImage(imageUrl: string): Promise<DetectedText[]> {
    try {
      // First detect text and layout
      const detectedTexts = await detectTextInImage(imageUrl);

      // Process texts in batches to avoid overwhelming the API
      const enrichedTexts: DetectedText[] = [];
      
      for (let i = 0; i < detectedTexts.length; i += TEXT_DETECTION_BATCH_SIZE) {
        const batch = detectedTexts.slice(i, i + TEXT_DETECTION_BATCH_SIZE);
        const batchResults = await Promise.all(
          batch.map(async (text) => {
            try {
              const [font, color] = await Promise.all([
                analyzeFontInRegion(this.replicate, imageUrl, text.bbox),
                extractColorFromRegion(imageUrl, text.bbox)
              ]);

              return {
                ...text,
                font,
                color
              };
            } catch (error) {
              console.error('Text analysis error:', error);
              return {
                ...text,
                font: 'Arial',
                color: '#000000'
              };
            }
          })
        );
        
        enrichedTexts.push(...batchResults);
      }

      return enrichedTexts;
    } catch (error) {
      console.error('Image processing error:', error);
      throw new Error('Failed to process image');
    }
  }

  async replaceText(imageUrl: string, replacements: TextReplacement[]): Promise<string> {
    try {
      const result = await this.replicate.run(
        "stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
        {
          input: {
            prompt: this.buildReplacementPrompt(replacements),
            image: imageUrl,
            guidance_scale: 7.5,
            strength: 0.5,
            num_inference_steps: 50,
            seed: Math.floor(Math.random() * 1000000)
          }
        }
      );

      if (!result || !Array.isArray(result) || result.length === 0) {
        throw new Error('Failed to generate edited image');
      }

      return result[0];
    } catch (error) {
      console.error('Text replacement error:', error);
      throw new Error('Failed to replace text in image');
    }
  }

  private buildReplacementPrompt(replacements: TextReplacement[]): string {
    const changes = replacements.map(r => 
      `Replace text "${r.original.text}" with "${r.newText}" using the same font (${r.original.font}), style, and color (${r.original.color}). Maintain exact position and size.`
    ).join(' ');

    return `Edit this image: ${changes} Keep all other visual elements, textures, and lighting exactly the same. Preserve image quality and resolution.`;
  }
}