import heic2any from 'heic2any';

export async function convertHeicToJpeg(file: File): Promise<File> {
  try {
    const blob = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.9
    });

    // Convert blob array to single blob if necessary
    const resultBlob = Array.isArray(blob) ? blob[0] : blob;
    
    // Create a new file with the converted blob
    return new File([resultBlob], file.name.replace(/\.heic$/i, '.jpg'), {
      type: 'image/jpeg'
    });
  } catch (error) {
    console.error('HEIC Conversion Error:', error);
    throw new Error('Failed to convert HEIC file. Please ensure it is a valid HEIC image.');
  }
}