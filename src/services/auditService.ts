import { supabase } from '../lib/supabaseClient';
import { AuditLog } from '../types';
import { mapAuditLogFromSupabase, mapAuditLogToSupabase } from './mappers';

export async function createAuditLog(payload: Partial<AuditLog>): Promise<AuditLog> {
  const dbPayload = mapAuditLogToSupabase(payload);
  const { data, error } = await supabase
    .from('audit_logs')
    .insert(dbPayload)
    .select()
    .single();

  if (error || !data) {
    console.warn('createAuditLog warning:', error?.message);
    // Non-blocking for critical UI flow
    return {
      id: 'local-' + Date.now(),
      timestamp: new Date().toISOString(),
      actorId: payload.actorId || 'anon',
      actorName: payload.actorName || 'User',
      actorRole: payload.actorRole || 'renter',
      action: payload.action || 'ACTION',
      targetId: payload.targetId || '',
      targetType: payload.targetType || 'listing',
      details: payload.details || '',
    };
  }

  return mapAuditLogFromSupabase(data);
}

export async function getAuditLogs(): Promise<AuditLog[]> {
  try {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(100);

    if (error || !data) return [];
    return data.map(mapAuditLogFromSupabase);
  } catch (err) {
    console.error('getAuditLogs error:', err);
    return [];
  }
}
