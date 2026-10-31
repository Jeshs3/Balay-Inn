import { supabase } from '../lib/supabaseClient';
import { ListingReport } from '../types';
import { mapReportFromSupabase, mapReportToSupabase } from './mappers';

export async function createListingReport(payload: Partial<ListingReport>): Promise<ListingReport> {
  const dbPayload = mapReportToSupabase({
    ...payload,
    status: 'pending_review',
  });

  const { data, error } = await supabase
    .from('listing_reports')
    .insert(dbPayload)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to submit report');
  }

  return mapReportFromSupabase(data);
}

export async function getAdminReports(): Promise<ListingReport[]> {
  try {
    const { data, error } = await supabase
      .from('listing_reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(mapReportFromSupabase);
  } catch (err) {
    console.error('getAdminReports error:', err);
    return [];
  }
}

export async function resolveReport(
  reportId: string, 
  status: 'action_taken' | 'dismissed', 
  adminDecisionNote?: string
): Promise<ListingReport> {
  const { data, error } = await supabase
    .from('listing_reports')
    .update({
      status,
      admin_decision_note: adminDecisionNote,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', reportId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to resolve report');
  }

  return mapReportFromSupabase(data);
}
