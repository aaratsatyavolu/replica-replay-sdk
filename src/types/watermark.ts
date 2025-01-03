export type ProcessingStatus = 'idle' | 'processing' | 'completed' | 'error';

export interface WatermarkOptions {
  text: string;
  opacity?: number;
  fontSize?: number;
  color?: { r: number; g: number; b: number };
  rotation?: number;
}