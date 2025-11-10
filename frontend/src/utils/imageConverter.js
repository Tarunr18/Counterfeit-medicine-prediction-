/**
 * Utility functions for image format conversion and optimization
 * Converts images to formats supported by ML models (JPEG/PNG)
 */

/**
 * Converts an image file to a supported format (JPEG or PNG)
 * @param {File|Blob} file - The input image file
 * @param {string} targetFormat - Target format ('jpeg' or 'png'), defaults to 'jpeg'
 * @param {number} quality - Quality for JPEG compression (0-1), defaults to 0.9
 * @returns {Promise<Blob>} - Converted image as Blob
 */
export const convertImageFormat = (file, targetFormat = 'jpeg', quality = 0.9) => {
  return new Promise((resolve, reject) => {
    // Check if file is valid
    if (!file) {
      reject(new Error('No file provided'));
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        // Create canvas
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        
        const ctx = canvas.getContext('2d');
        
        // Fill white background for JPEG (transparency not supported)
        if (targetFormat === 'jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        
        // Draw image
        ctx.drawImage(img, 0, 0);
        
        // Convert to blob
        const mimeType = targetFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to convert image'));
            }
          },
          mimeType,
          quality
        );
      };
      
      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };
      
      img.src = e.target.result;
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsDataURL(file);
  });
};

/**
 * Checks if the file format is supported
 * @param {File} file - The input file
 * @returns {boolean} - True if supported, false otherwise
 */
export const isSupportedFormat = (file) => {
  const supportedFormats = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/bmp',
    'image/tiff',
    'image/heic',
    'image/heif'
  ];
  
  return supportedFormats.includes(file.type.toLowerCase());
};

/**
 * Converts image to model-compatible format with optimization
 * @param {File|Blob} file - The input image file
 * @returns {Promise<{blob: File, dataUrl: string}>} - Converted image as File object and data URL
 */
export const prepareImageForModel = async (file) => {
  try {
    // Check if conversion is needed
    const needsConversion = !['image/jpeg', 'image/png'].includes(file.type);
    
    let finalBlob;
    if (needsConversion) {
      console.log(`Converting ${file.type} to JPEG for model compatibility`);
      finalBlob = await convertImageFormat(file, 'jpeg', 0.92);
    } else {
      finalBlob = file;
    }
    
    // Convert Blob to File object with proper filename and type
    const finalFile = finalBlob instanceof File 
      ? finalBlob 
      : new File([finalBlob], 'image.jpg', { type: 'image/jpeg' });
    
    // Create data URL for preview
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(finalFile);
    });
    
    return { blob: finalFile, dataUrl };
  } catch (error) {
    console.error('Error preparing image:', error);
    throw error;
  }
};

/**
 * Resize image if it exceeds maximum dimensions
 * @param {File|Blob} file - The input image file
 * @param {number} maxWidth - Maximum width in pixels
 * @param {number} maxHeight - Maximum height in pixels
 * @returns {Promise<Blob>} - Resized image blob
 */
export const resizeImage = (file, maxWidth = 1920, maxHeight = 1920) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        let { width, height } = img;
        
        // Calculate new dimensions
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.floor(width * ratio);
          height = Math.floor(height * ratio);
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to resize image'));
            }
          },
          'image/jpeg',
          0.9
        );
      };
      
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target.result;
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};
