import { supabase } from '../lib/supabaseClient';
import { ChatMessage } from '../types';
import { mapMessageFromSupabase, mapMessageToSupabase, isValidUuid } from './mappers';

/**
 * Send a direct message between two users via public.messages.
 */
export async function sendMessage(payload: {
  senderId?: string;
  receiverId?: string;
  propertyId?: string;
  content: string;
}): Promise<ChatMessage> {
  const cleanContent = payload.content.trim();
  if (!cleanContent) {
    throw new Error('Message content cannot be empty.');
  }

  const dbPayload = mapMessageToSupabase({
    ...payload,
    content: cleanContent,
    isRead: false,
  });

  const { data, error } = await supabase
    .from('messages')
    .insert(dbPayload)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to send message');
  }

  return mapMessageFromSupabase(data);
}

/**
 * Fetch messages for a property conversation or between two users.
 */
export async function getMessagesForProperty(propertyId: string, userId?: string): Promise<ChatMessage[]> {
  if (!isValidUuid(propertyId)) return [];
  try {
    let query = supabase
      .from('messages')
      .select('*')
      .eq('property_id', propertyId)
      .order('created_at', { ascending: true });

    if (isValidUuid(userId)) {
      query = query.or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data.map(mapMessageFromSupabase);
  } catch (err) {
    console.error('getMessagesForProperty error:', err);
    return [];
  }
}

/**
 * Fetch all messages involving a user (sent or received).
 */
export async function getMessagesForUser(userId: string): Promise<ChatMessage[]> {
  if (!isValidUuid(userId)) return [];
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(mapMessageFromSupabase);
  } catch (err) {
    console.error('getMessagesForUser error:', err);
    return [];
  }
}

/**
 * Mark unread messages for a receiver as read.
 */
export async function markMessagesRead(messageIds: string[]): Promise<void> {
  const validIds = messageIds.filter((id) => isValidUuid(id));
  if (validIds.length === 0) return;
  try {
    await supabase.from('messages').update({ is_read: true }).in('id', validIds);
  } catch (err) {
    console.warn('markMessagesRead notice:', err);
  }
}
