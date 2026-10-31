import { supabase } from '../lib/supabaseClient';

export interface UploadPhotoResult {
  photoUrl: string;
  storagePath: string;
}

/**
 * Upload a listing photo to Supabase Storage bucket 'listing-photos'
 * and return the public URL.
 */
export async function uploadListingPhoto(
  file: File | Blob, 
  listingId: string,
  fileName?: string
): Promise<UploadPhotoResult> {
  const cleanName = fileName || (file instanceof File ? file.name : `photo-${Date.now()}.jpg`);
  const safeName = cleanName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const path = `${listingId}/${Date.now()}-${safeName}`;

  const { data, error } = await supabase.storage
    .from('listing-photos')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (error) {
    console.error('Supabase storage upload error:', error);
    // If bucket doesn't exist yet, we can convert to base64 data URL as fallback so user experience doesn't crash
    if (file instanceof File || file instanceof Blob) {
      const dataUrl = await fileToDataUrl(file);
      return { photoUrl: dataUrl, storagePath: path };
    }
    throw new Error(`Failed to upload photo to Supabase: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from('listing-photos')
    .getPublicUrl(data.path);

  return {
    photoUrl: publicUrlData.publicUrl,
    storagePath: data.path,
  };
}

/**
 * Upload a Base64 Data URL to Supabase Storage bucket 'listing-photos'
 * Returns the public HTTP URL, or original string if upload fails.
 */
export async function uploadDataUrlToStorage(
  dataUrl: string,
  listingId: string,
  idx: number
): Promise<string> {
  if (!dataUrl || dataUrl.startsWith('http://') || dataUrl.startsWith('https://')) {
    return dataUrl;
  }

  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = (blob.type || 'image/jpeg').split('/')[1] || 'jpg';
    const fileName = `photo_${idx}_${Date.now()}.${ext}`;
    const result = await uploadListingPhoto(blob, listingId, fileName);
    return result.photoUrl;
  } catch (err) {
    console.warn('Notice uploading data URL to Supabase storage:', err);
    return dataUrl;
  }
}

/**
 * Upload a private verification document to Supabase Storage bucket 'verification-docs'
 * (Private bucket, access restricted to owner and admin).
 */
export async function uploadVerificationDoc(
  file: File | Blob,
  listingId: string,
  docType: string
): Promise<{ storagePath: string; docName: string }> {
  const originalName = file instanceof File ? file.name : `${docType}-${Date.now()}.pdf`;
  const safeName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const path = `${listingId}/docs/${Date.now()}-${safeName}`;

  const { data, error } = await supabase.storage
    .from('verification-docs')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (error) {
    console.warn('Supabase verification doc storage upload warning:', error.message);
    return {
      storagePath: path,
      docName: originalName,
    };
  }

  return {
    storagePath: data.path,
    docName: originalName,
  };
}

function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
