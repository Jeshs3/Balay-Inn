import { supabase } from '../lib/supabaseClient';
import { AppNotification, NotificationCategory } from '../types';
import { mapNotificationFromSupabase, mapNotificationToSupabase, isValidUuid } from './mappers';

/**
 * Create a notification row in public.notifications (PK: notif_id).
 */
export async function createNotification(payload: {
  userId?: string;
  propertyId?: string;
  viewingRequestId?: string;
  senderId?: string;
  recipientRole?: 'host' | 'renter' | 'admin' | 'all';
  title: string;
  message: string;
  category?: NotificationCategory;
  metadata?: Record<string, any>;
}): Promise<AppNotification | null> {
  try {
    const dbPayload = mapNotificationToSupabase({
      ...payload,
      isRead: false,
      category: payload.category || 'SYSTEM',
    });

    const { data, error } = await supabase
      .from('notifications')
      .insert(dbPayload)
      .select()
      .single();

    if (error || !data) {
      console.warn('createNotification notice:', error?.message);
      return null;
    }

    return mapNotificationFromSupabase(data);
  } catch (err) {
    console.warn('createNotification exception:', err);
    return null;
  }
}

/**
 * Fetch notifications for a user (and/or broadcast role notifications).
 */
export async function getNotificationsForUser(
  userId?: string,
  role?: 'host' | 'renter' | 'admin'
): Promise<AppNotification[]> {
  try {
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (isValidUuid(userId) && role) {
      query = query.or(`user_id.eq.${userId},recipient_role.eq.${role},recipient_role.eq.all`);
    } else if (isValidUuid(userId)) {
      query = query.eq('user_id', userId);
    } else if (role) {
      query = query.in('recipient_role', [role, 'all']);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data.map(mapNotificationFromSupabase);
  } catch (err) {
    console.error('getNotificationsForUser error:', err);
    return [];
  }
}

/**
 * Mark a single notification as read by notif_id.
 */
export async function markNotificationRead(notifId: string): Promise<void> {
  if (!isValidUuid(notifId)) return;
  try {
    await supabase
      .from('notifications')
      .update({ is_read: true, updated_at: new Date().toISOString() })
      .eq('notif_id', notifId);
  } catch (err) {
    console.warn('markNotificationRead notice:', err);
  }
}

/**
 * Mark all notifications for a user as read.
 */
export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (!isValidUuid(userId)) return;
  try {
    await supabase
      .from('notifications')
      .update({ is_read: true, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('is_read', false);
  } catch (err) {
    console.warn('markAllNotificationsRead notice:', err);
  }
}
