export interface BoundingBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface DetectedText {
  text: string;
  confidence: number;
  bbox: BoundingBox;
  fontSize: number;
  font?: string;
  color?: string;
}

export interface TextReplacement {
  original: DetectedText;
  newText: string;
}