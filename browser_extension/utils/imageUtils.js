// Utility functions for image manipulation
class ImageUtils {
  constructor() {
    console.log('ImageUtils initialized');
  }

  // Create canvas from image element
  createCanvasFromImage(image) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    
    return canvas;
  }

  // Extract region from image
  extractRegion(image, rect) {
    const canvas = this.createCanvasFromImage(image);
    const ctx = canvas.getContext('2d');
    
    const extractedCanvas = document.createElement('canvas');
    extractedCanvas.width = rect.width;
    extractedCanvas.height = rect.height;
    
    const extractedCtx = extractedCanvas.getContext('2d');
    extractedCtx.drawImage(canvas, rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height);
    
    return extractedCanvas;
  }

  // Preprocess image for OCR
  preprocessForOCR(canvas) {
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Convert to grayscale and enhance contrast
    for (let i = 0; i < data.length; i += 4) {
      // RGB to grayscale: Y = 0.299R + 0.587G + 0.114B
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      
      // Contrast enhancement
      const enhanced = Math.min(255, (gray - 128) * 1.5 + 128);
      
      data[i] = enhanced;
      data[i + 1] = enhanced;
      data[i + 2] = enhanced;
      data[i + 3] = data[i + 3]; // Preserve alpha
    }
    
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  // Convert canvas to base64
  canvasToBase64(canvas, mimeType = 'image/png') {
    return canvas.toDataURL(mimeType);
  }

  // Downsample image to optimize processing
  downsampleImage(canvas, maxDimension = 1024) {
    const width = canvas.width;
    const height = canvas.height;
    
    const scale = Math.min(1, maxDimension / Math.max(width, height));
    
    if (scale >= 1) return canvas;
    
    const newCanvas = document.createElement('canvas');
    newCanvas.width = Math.round(width * scale);
    newCanvas.height = Math.round(height * scale);
    
    const ctx = newCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    ctx.drawImage(canvas, 0, 0, newCanvas.width, newCanvas.height);
    
    return newCanvas;
  }

  // Add padding to image
  addPadding(canvas, padding = 10) {
    const newCanvas = document.createElement('canvas');
    newCanvas.width = canvas.width + padding * 2;
    newCanvas.height = canvas.height + padding * 2;
    
    const ctx = newCanvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, newCanvas.width, newCanvas.height);
    
    ctx.drawImage(canvas, padding, padding);
    
    return newCanvas;
  }

  // Crop image to content
  cropToContent(canvas, threshold = 50) {
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    let top = canvas.height;
    let bottom = 0;
    let left = canvas.width;
    let right = 0;
    
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const index = (y * canvas.width + x) * 4;
        const alpha = data[index + 3];
        
        if (alpha > threshold) {
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
          left = Math.min(left, x);
          right = Math.max(right, x);
        }
      }
    }
    
    if (top > bottom || left > right) {
      return canvas;
    }
    
    const width = right - left + 1;
    const height = bottom - top + 1;
    
    const croppedCanvas = document.createElement('canvas');
    croppedCanvas.width = width;
    croppedCanvas.height = height;
    
    const croppedCtx = croppedCanvas.getContext('2d');
    croppedCtx.drawImage(canvas, left, top, width, height, 0, 0, width, height);
    
    return croppedCanvas;
  }

  // Enhance text clarity
  enhanceTextClarity(canvas) {
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Apply simple thresholding
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      
      // Binarize with margin
      if (gray > 128) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
      } else {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
      }
    }
    
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  // Get image statistics
  getImageStats(canvas) {
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    let total = 0;
    let sum = 0;
    let min = 255;
    let max = 0;
    
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      sum += gray;
      total++;
      min = Math.min(min, gray);
      max = Math.max(max, gray);
    }
    
    return {
      width: canvas.width,
      height: canvas.height,
      mean: sum / total,
      min,
      max,
      contrast: max - min
    };
  }

  // Create blob from canvas
  canvasToBlob(canvas, type = 'image/png', quality = 1.0) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve(blob);
      }, type, quality);
    });
  }

  // Load image from URL
  loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (error) => reject(error);
      img.src = url;
    });
  }

  // Create image from base64
  loadImageFromBase64(base64) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (error) => reject(error);
      img.src = base64;
    });
  }
}

// Export for use in other modules
const imageUtils = new ImageUtils();

// Debug helper
console.log('ImageUtils ready');