import { useEffect, useState } from 'react';
import { AIImageProcessor } from '../utils/ai/imageProcessor';
import { config } from '../config/env';

export function useAIImageProcessor() {
  const [processor, setProcessor] = useState<AIImageProcessor | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const processor = new AIImageProcessor(config.replicate.apiKey);
      setProcessor(processor);
    } catch (err) {
      setError('Failed to initialize AI processor');
      console.error('AI processor initialization error:', err);
    }
  }, []);

  return { processor, error };
}