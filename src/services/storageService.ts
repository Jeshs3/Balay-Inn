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
    throw new Error(`Failed to upload photo to storage: ${error.message}`);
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
 * Returns the public HTTP URL, or throws if upload fails.
 */
export async function uploadDataUrlToStorage(
  dataUrl: string,
  listingId: string,
  idx: number
): Promise<string> {
  if (!dataUrl || dataUrl.startsWith('http://') || dataUrl.startsWith('https://')) {
    return dataUrl;
  }

  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const ext = (blob.type || 'image/jpeg').split('/')[1] || 'jpg';
  const fileName = `photo_${idx}_${Date.now()}.${ext}`;
  const result = await uploadListingPhoto(blob, listingId, fileName);
  return result.photoUrl;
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
    console.error('Supabase verification doc storage upload error:', error.message);
    throw new Error(`Failed to upload verification document: ${error.message}`);
  }

  return {
    storagePath: data.path,
    docName: originalName,
  };
}

/**
 * Upload a user profile avatar photo to Supabase Storage bucket 'avatars'
 * matching the mobile app's path pattern: {userId}/avatar_{shortId}.{ext}
 */
export async function uploadAvatarPhoto(
  file: File,
  userId: string
): Promise<string> {
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Please choose an image smaller than 5 MB.');
  }
  const mime = (file.type || 'image/jpeg').toLowerCase();
  const ext =
    mime.includes('png') ? 'png' :
    mime.includes('webp') ? 'webp' :
    mime.includes('gif') ? 'gif' : 'jpg';
  const shortId = Math.random().toString(36).slice(2, 10);
  const path = `${userId}/avatar_${shortId}.${ext}`;

  const { data, error } = await supabase.storage
    .from('avatars')
    .upload(path, file, {
      cacheControl: '3600',
      contentType: file.type || 'image/jpeg',
      upsert: true,
    });

  if (error || !data) {
    console.error('Supabase avatar upload error:', error);
    throw new Error(error?.message || 'Could not upload profile picture right now.');
  }

  const { data: publicUrlData } = supabase.storage
    .from('avatars')
    .getPublicUrl(data.path);

  return publicUrlData.publicUrl;
}
