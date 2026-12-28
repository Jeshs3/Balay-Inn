import { supabase } from '../lib/supabaseClient';
import { ListingReport } from '../types';
import {
  mapReportFromSupabase,
  mapReportToSupabase,
  mapReportStatusToDb,
  isValidUuid,
} from './mappers';

export async function createListingReport(payload: Partial<ListingReport>): Promise<ListingReport> {
  const dbPayload = mapReportToSupabase({
    ...payload,
    status: 'pending_review',
    rawStatus: 'PENDING',
    targetType: payload.targetType || 'PROPERTY',
  });

  const { data, error } = await supabase
    .from('reports')
    .insert(dbPayload)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to submit report');
  }

  return mapReportFromSupabase(data);
}

export async function getAdminReports(): Promise<ListingReport[]> {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load reports: ${error.message}`);
  }
  return (data || []).map(mapReportFromSupabase);
}

export async function resolveReport(
  reportId: string,
  status: 'action_taken' | 'dismissed' | 'ACTIONED' | 'DISMISSED' | 'REVIEWED',
  adminDecisionNote?: string,
  reviewedBy?: string
): Promise<ListingReport> {
  const updatePayload: Record<string, any> = {
    status: mapReportStatusToDb(status),
    admin_decision_note: adminDecisionNote || null,
    reviewed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  if (isValidUuid(reviewedBy)) {
    updatePayload.reviewed_by = reviewedBy;
  }

  const { data, error } = await supabase
    .from('reports')
    .update(updatePayload)
    .eq('id', reportId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to resolve report');
  }

  return mapReportFromSupabase(data);
}
