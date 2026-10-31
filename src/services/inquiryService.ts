import { supabase } from '../lib/supabaseClient';
import { Inquiry } from '../types';
import { mapInquiryFromSupabase, mapInquiryToSupabase } from './mappers';

export async function createInquiry(payload: Partial<Inquiry>): Promise<Inquiry> {
  const dbPayload = mapInquiryToSupabase(payload);
  const { data, error } = await supabase
    .from('inquiries')
    .insert(dbPayload)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to submit inquiry');
  }

  return mapInquiryFromSupabase(data);
}

export async function getRenterInquiries(renterId: string): Promise<Inquiry[]> {
  try {
    const { data, error } = await supabase
      .from('inquiries')
      .select('*')
      .eq('renter_id', renterId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(mapInquiryFromSupabase);
  } catch (err) {
    console.error('getRenterInquiries error:', err);
    return [];
  }
}

export async function getHostInquiries(hostId: string): Promise<Inquiry[]> {
  try {
    const { data, error } = await supabase
      .from('inquiries')
      .select('*')
      .eq('host_id', hostId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(mapInquiryFromSupabase);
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
  const updatePayload: any = { status };
  if (hostReply !== undefined) updatePayload.host_reply = hostReply;

  const { data, error } = await supabase
    .from('inquiries')
    .update(updatePayload)
    .eq('id', inquiryId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update inquiry');
  }

  return mapInquiryFromSupabase(data);
}
