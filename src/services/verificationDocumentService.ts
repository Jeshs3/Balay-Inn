import { supabase } from '../lib/supabaseClient';
import { VerificationDocument, VerificationDocumentStatus } from '../types';
import { mapVerificationDocumentFromSupabase, isValidUuid } from './mappers';

/**
 * Submit a verification document record into public.verification_documents.
 */
export async function createVerificationDocument(payload: {
  userId?: string;
  propertyId?: string;
  documentType: string;
  documentUrl: string;
  adminNotes?: string;
}): Promise<VerificationDocument> {
  const { data, error } = await supabase
    .from('verification_documents')
    .insert({
      user_id: isValidUuid(payload.userId) ? payload.userId : null,
      property_id: isValidUuid(payload.propertyId) ? payload.propertyId : null,
      document_type: payload.documentType,
      document_url: payload.documentUrl,
      status: 'pending',
      admin_notes: payload.adminNotes || null,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save verification document');
  }

  return mapVerificationDocumentFromSupabase(data);
}

/**
 * Fetch verification documents for a specific property.
 */
export async function getVerificationDocumentsForProperty(propertyId: string): Promise<VerificationDocument[]> {
  if (!isValidUuid(propertyId)) return [];
  try {
    const { data, error } = await supabase
      .from('verification_documents')
      .select('*')
      .eq('property_id', propertyId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(mapVerificationDocumentFromSupabase);
  } catch (err) {
    console.error('getVerificationDocumentsForProperty error:', err);
    return [];
  }
}

/**
 * Fetch all verification documents for admin review.
 */
export async function getAllVerificationDocuments(): Promise<VerificationDocument[]> {
  const { data, error } = await supabase
    .from('verification_documents')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load verification documents: ${error.message}`);
  }
  return (data || []).map(mapVerificationDocumentFromSupabase);
}

/**
 * Admin reviews a verification document.
 */
export async function reviewVerificationDocument(
  id: string,
  status: VerificationDocumentStatus,
  adminNotes?: string
): Promise<VerificationDocument> {
  const { data, error } = await supabase
    .from('verification_documents')
    .update({
      status,
      admin_notes: adminNotes || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to review verification document');
  }

  return mapVerificationDocumentFromSupabase(data);
}
