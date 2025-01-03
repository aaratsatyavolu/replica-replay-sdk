export async function extractColorFromRegion(imageUrl: string, bbox: {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}): Promise<string> {
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const imageElement = document.createElement('img');
    
    return new Promise((resolve) => {
      imageElement.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          resolve('rgb(0,0,0)');
          return;
        }

        const width = Math.floor(bbox.x1 - bbox.x0);
        const height = Math.floor(bbox.y1 - bbox.y0);
        
        canvas.width = width;
        canvas.height = height;
        
        ctx.drawImage(
          imageElement,
          bbox.x0, bbox.y0, width, height,
          0, 0, width, height
        );
        
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        
        let r = 0, g = 0, b = 0;
        const total = data.length / 4;
        
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        
        resolve(`rgb(${Math.round(r/total)},${Math.round(g/total)},${Math.round(b/total)})`);
      };
      
      imageElement.src = imageUrl;
    });
  } catch (error) {
    console.error('Color extraction error:', error);
    return 'rgb(0,0,0)';
  }
}