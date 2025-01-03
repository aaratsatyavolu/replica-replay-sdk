export interface Template {
  id: string;
  name: string;
  preview: string;
  editableAreas: EditableArea[];
  watermarkSettings: WatermarkSettings;
  createdAt: string;
  updatedAt: string;
}

export interface EditableArea {
  id: string;
  type: 'text' | 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  defaultValue?: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  alignment?: 'left' | 'center' | 'right';
}

export interface WatermarkSettings {
  text: string;
  opacity: number;
  density: number;
  angle: number;
  size: number;
}