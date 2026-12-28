import { supabase } from '../lib/supabaseClient';
import { Inquiry, ViewingRequest, ViewingRequestStatus } from '../types';
import {
  mapInquiryFromSupabase,
  mapInquiryToSupabase,
  mapViewingRequestFromSupabase,
  mapInquiryStatusToViewingStatus,
  isValidUuid,
  toSqlDateOrNull,
  toSqlTimeOrNull,
} from './mappers';

/**
 * Creates a viewing request in public.viewing_requests.
 */
export async function createViewingRequest(payload: {
  propertyId: string;
  userId?: string;
  recipientEmail?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  notes?: string;
  status?: ViewingRequestStatus;
}): Promise<ViewingRequest> {
  const { data, error } = await supabase
    .from('viewing_requests')
    .insert({
      property_id: isValidUuid(payload.propertyId) ? payload.propertyId : null,
      user_id: isValidUuid(payload.userId) ? payload.userId : null,
      recipient_email: payload.recipientEmail || null,
      scheduled_date: toSqlDateOrNull(payload.scheduledDate),
      scheduled_time: toSqlTimeOrNull(payload.scheduledTime),
      status: payload.status || 'pending',
      notes: payload.notes || null,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to create viewing request');
  }

  return mapViewingRequestFromSupabase(data);
}

/**
 * Fetches viewing requests for a given renter user_id.
 */
export async function getViewingRequestsForUser(userId: string): Promise<ViewingRequest[]> {
  if (!isValidUuid(userId)) return [];
  try {
    const { data, error } = await supabase
      .from('viewing_requests')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(mapViewingRequestFromSupabase);
  } catch (err) {
    console.error('getViewingRequestsForUser error:', err);
    return [];
  }
}

/**
 * Fetches viewing requests belonging to a list of property_ids.
 */
export async function getViewingRequestsForProperties(propertyIds: string[]): Promise<ViewingRequest[]> {
  const validIds = propertyIds.filter((id) => isValidUuid(id));
  if (validIds.length === 0) return [];
  try {
    const { data, error } = await supabase
      .from('viewing_requests')
      .select('*')
      .in('property_id', validIds)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(mapViewingRequestFromSupabase);
  } catch (err) {
    console.error('getViewingRequestsForProperties error:', err);
    return [];
  }
}

/**
 * Updates a viewing request status, optionally recording cancellation metadata.
 */
export async function updateViewingRequestStatus(
  id: string,
  status: ViewingRequestStatus,
  options?: {
    notes?: string;
    cancelledBy?: string;
    cancellationReason?: string;
  }
): Promise<ViewingRequest> {
  const updatePayload: Record<string, any> = {
    status,
    updated_at: new Date().toISOString(),
  };

  if (options?.notes !== undefined) updatePayload.notes = options.notes;
  if (status === 'cancelled') {
    updatePayload.cancelled_at = new Date().toISOString();
    if (isValidUuid(options?.cancelledBy)) updatePayload.cancelled_by = options!.cancelledBy;
    if (options?.cancellationReason) updatePayload.cancellation_reason = options.cancellationReason;
  }

  const { data, error } = await supabase
    .from('viewing_requests')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update viewing request');
  }

  return mapViewingRequestFromSupabase(data);
}

/**
 * Backwards-compatible Inquiry API backed by public.viewing_requests.
 */
export async function createInquiry(payload: Partial<Inquiry>): Promise<Inquiry> {
  const dbPayload = mapInquiryToSupabase(payload);
  const { data, error } = await supabase
    .from('viewing_requests')
    .insert(dbPayload)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to submit viewing request');
  }

  return mapInquiryFromSupabase(data, {
    title: payload.listingTitle,
    address: payload.listingAddress,
    hostId: payload.hostId,
  });
}

export async function getRenterInquiries(renterId: string): Promise<Inquiry[]> {
  if (!isValidUuid(renterId)) return [];
  try {
    const { data, error } = await supabase
      .from('viewing_requests')
      .select('*')
      .eq('user_id', renterId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => mapInquiryFromSupabase(row));
  } catch (err) {
    console.error('getRenterInquiries error:', err);
    return [];
  }
}

export async function getHostInquiries(hostId: string): Promise<Inquiry[]> {
  try {
    const { data: hostProps } = await supabase
      .from('properties')
      .select('property_id, title, location, barangay, city, host_id')
      .or(`host_id.eq.${hostId},owner_id.eq.${hostId},poster_id.eq.${hostId}`);

    const propIds = (hostProps || []).map((p: any) => p.property_id).filter((id: any) => isValidUuid(id));
    if (propIds.length === 0) return [];

    const propMeta = new Map<string, { title?: string; address?: string; hostId?: string }>();
    for (const p of hostProps || []) {
      propMeta.set(p.property_id, {
        title: p.title,
        address: p.location || [p.barangay, p.city].filter(Boolean).join(', '),
        hostId: p.host_id || hostId,
      });
    }

    const { data, error } = await supabase
      .from('viewing_requests')
      .select('*')
      .in('property_id', propIds)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => mapInquiryFromSupabase(row, propMeta.get(row.property_id)));
  } catch (err) {
    console.error('getHostInquiries error:', err);
    return [];
  }
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: Inquiry['status'],
  hostReply?: string
): Promise<Inquiry> {
  const updatePayload: Record<string, any> = {
    status: mapInquiryStatusToViewingStatus(status),
    updated_at: new Date().toISOString(),
  };
  if (hostReply !== undefined) updatePayload.notes = hostReply;
  if (status === 'cancelled_by_renter') {
    updatePayload.cancelled_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('viewing_requests')
    .update(updatePayload)
    .eq('id', inquiryId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update viewing request');
  }

  return mapInquiryFromSupabase(data);
}
