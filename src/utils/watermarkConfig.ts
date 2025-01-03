export const watermarkConfig = {
  fontSize: (dimension: number) => dimension / 25,
  opacity: 0.5,  // Increased from 0.3 for better visibility
  color: {
    r: 0.3,
    g: 0.3,
    b: 0.3
  },
  spacing: {
    x: (textWidth: number) => textWidth * 2.5,
    y: (fontSize: number) => fontSize * 3
  },
  rotation: -45
}; 