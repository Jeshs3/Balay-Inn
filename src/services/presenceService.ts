import { useEffect, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import { isValidUuid } from './mappers';

const PRESENCE_CHANNEL_NAME = 'balay-inn-presence';

let sharedChannel: RealtimeChannel | null = null;
let subscribed = false;
let currentTrackedUserId: string | null = null;
let onlineIds = new Set<string>();
const listeners = new Set<(ids: Set<string>) => void>();

function notifyListeners() {
  const snapshot = new Set(onlineIds);
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

function syncFromChannelState(channel: RealtimeChannel) {
  const state = channel.presenceState<{ userId?: string; role?: string }>();
  const next = new Set<string>();
  Object.entries(state).forEach(([key, metas]) => {
    if (isValidUuid(key)) {
      next.add(key);
    }
    if (Array.isArray(metas)) {
      metas.forEach((meta) => {
        if (meta?.userId && isValidUuid(meta.userId)) {
          next.add(meta.userId);
        }
      });
    }
  });
  onlineIds = next;
  notifyListeners();
}

function ensureChannel(): RealtimeChannel {
  if (sharedChannel) return sharedChannel;

  const channel = supabase.channel(PRESENCE_CHANNEL_NAME, {
    config: {
      presence: {
        key: currentTrackedUserId || `viewer-${Math.random().toString(36).slice(2, 10)}`,
      },
    },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      syncFromChannelState(channel);
    })
    .on('presence', { event: 'join' }, () => {
      syncFromChannelState(channel);
    })
    .on('presence', { event: 'leave' }, () => {
      syncFromChannelState(channel);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        subscribed = true;
        if (currentTrackedUserId && isValidUuid(currentTrackedUserId)) {
          try {
            await channel.track({
              userId: currentTrackedUserId,
              onlineAt: new Date().toISOString(),
            });
          } catch {
            // Presence track failure is non-fatal
          }
        }
      }
    });

  sharedChannel = channel;
  return channel;
}

/**
 * Track the signed-in user's real online presence via Supabase Realtime Presence.
 * Safe to call repeatedly; recreates the channel only if the active user ID changes.
 */
export function startPresenceTracking(userId?: string | null, role?: string): () => void {
  if (!userId || !isValidUuid(userId) || role === 'guest') {
    stopPresenceTracking();
    return () => {};
  }

  if (currentTrackedUserId !== userId) {
    if (sharedChannel) {
      supabase.removeChannel(sharedChannel);
      sharedChannel = null;
      subscribed = false;
    }
    currentTrackedUserId = userId;
  }

  const channel = ensureChannel();
  if (subscribed) {
    channel
      .track({
        userId,
        role: role || 'renter',
        onlineAt: new Date().toISOString(),
      })
      .catch(() => {});
  }

  return () => {
    stopPresenceTracking();
  };
}

export function stopPresenceTracking(): void {
  const prevUser = currentTrackedUserId;
  currentTrackedUserId = null;
  if (sharedChannel && prevUser) {
    sharedChannel.untrack().catch(() => {});
  }
}

export function subscribeToOnlineUsers(listener: (ids: Set<string>) => void): () => void {
  listeners.add(listener);
  ensureChannel();
  listener(new Set(onlineIds));
  return () => {
    listeners.delete(listener);
  };
}

/**
 * React hook returning the live Set of currently connected Supabase user IDs.
 */
export function useOnlineUserIds(): Set<string> {
  const [ids, setIds] = useState<Set<string>>(() => new Set(onlineIds));

  useEffect(() => {
    return subscribeToOnlineUsers(setIds);
  }, []);

  return ids;
}

/**
 * React hook returning whether a specific host/user is currently connected online.
 */
export function useIsUserOnline(userId?: string | null): boolean {
  const ids = useOnlineUserIds();
  if (!userId || !isValidUuid(userId)) return false;
  return ids.has(userId);
}
