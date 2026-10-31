/**
 * AI Image Detection Service for Balay-Inn
 * Uses server-side Gemini 3.8 Flash to detect and verify that uploaded pictures
 * depict genuine houses, rental rooms, comfort rooms, kitchens, or furniture/fixtures,
 * preventing unrelated images (selfies, memes, animals, food, cars, documents, etc.) from being uploaded.
 */

export interface AiImageDetectionResult {
  isValidPropertyImage: boolean;
  confidence: number;
  detectedCategory: string; // 'bedroom' | 'furniture' | 'bathroom' | 'kitchen' | 'exterior' | 'hallway' | 'unrelated'
  detectedItems: string[];
  reason: string;
  warning?: string;
}

/**
 * Convert a File object to a base64 string
 */
export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result as string);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Verify an uploaded image using Free Server-Side AI Detection
 */
export async function verifyPropertyImageWithAi(
  fileOrBase64: File | string,
  fileName?: string
): Promise<AiImageDetectionResult> {
  try {
    let base64String: string;
    let mimeType = 'image/jpeg';
    let name = fileName || 'image.jpg';

    if (fileOrBase64 instanceof File) {
      base64String = await fileToBase64(fileOrBase64);
      mimeType = fileOrBase64.type || 'image/jpeg';
      name = fileOrBase64.name;
    } else {
      base64String = fileOrBase64;
      const match = base64String.match(/data:(.*?);base64,/);
      if (match && match[1]) {
        mimeType = match[1];
      }
    }

    const response = await fetch('/api/detect-house-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageBase64: base64String,
        mimeType,
        fileName: name,
      }),
    });

    if (!response.ok) {
      console.warn('AI detection service returned non-200 status:', response.status);
      try {
        const errorData = await response.json();
        return {
          isValidPropertyImage: false,
          confidence: 0,
          detectedCategory: errorData.detectedCategory || 'unverified',
          detectedItems: errorData.detectedItems || [],
          reason: errorData.reason || 'Image verification failed. Please provide a clear picture of the house exterior, bedroom, comfort room, kitchen, or furniture.',
        };
      } catch {
        return {
          isValidPropertyImage: false,
          confidence: 0,
          detectedCategory: 'unverified',
          detectedItems: [],
          reason: 'Photo could not be verified by the AI filter. Please upload a clear JPG/PNG of the room or furniture.',
        };
      }
    }

    const data: AiImageDetectionResult = await response.json();
    return data;
  } catch (err: any) {
    console.error('Error contacting AI image detection endpoint:', err);
    // If client connection failed completely (e.g. offline)
    return {
      isValidPropertyImage: false,
      confidence: 0,
      detectedCategory: 'network_error',
      detectedItems: [],
      reason: 'Network error contacting AI image classifier. Please check your connection and try again.',
    };
  }
}
