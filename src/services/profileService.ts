import { supabase } from '../lib/supabaseClient';
import { UserProfile, UserRole } from '../types';
import { mapProfileFromSupabase, mapProfileToSupabase, isValidUuid } from './mappers';
import { CHARACTER_AVATARS } from '../utils/characterAvatars';

export const GUEST_USER: UserProfile = {
  id: 'guest',
  name: 'Guest Explorer',
  email: '',
  role: 'guest',
  isHost: false,
  savedListingIds: [],
  createdAt: new Date().toISOString(),
  privacyPreferences: {
    sharePhoneWithHost: false,
    allowLocationTracking: true,
  },
};

/**
 * Checks whether the given Auth user ID exists in public.admin_users.
 */
export async function isUserInAdminUsers(userId?: string | null): Promise<boolean> {
  if (!isValidUuid(userId)) return false;
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();
    return !error && Boolean(data?.user_id);
  } catch {
    return false;
  }
}

export async function getCurrentUserProfile(): Promise<UserProfile> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session?.user) {
      return GUEST_USER;
    }

    const authUser = session.user;

    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', authUser.id)
      .maybeSingle();

    const inAdminTable = await isUserInAdminUsers(authUser.id);

    if (error) {
      console.warn('Could not fetch user profile from Supabase:', error.message);
      const role: UserRole = inAdminTable ? 'admin' : ((authUser.user_metadata?.role || 'renter') as UserRole);
      return {
        id: authUser.id,
        name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Member',
        email: authUser.email || '',
        phone: authUser.phone || authUser.user_metadata?.phone || '',
        isPhoneVerified: Boolean(authUser.phone && authUser.phone_confirmed_at),
        isEmailVerified: false,
        avatar: authUser.user_metadata?.avatar || CHARACTER_AVATARS[0].svgDataUri,
        role,
        isHost: role === 'host',
        savedListingIds: [],
        createdAt: authUser.created_at || new Date().toISOString(),
        privacyPreferences: {
          sharePhoneWithHost: true,
          allowLocationTracking: true,
        },
      };
    }

    if (!data) {
      const role: UserRole = inAdminTable ? 'admin' : ((authUser.user_metadata?.role || 'renter') as UserRole);
      const initialProfile: UserProfile = {
        id: authUser.id,
        name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Verified Renter',
        email: authUser.email || '',
        phone: authUser.phone || authUser.user_metadata?.phone || '',
        isPhoneVerified: Boolean(authUser.phone && authUser.phone_confirmed_at),
        isEmailVerified: false,
        avatar: authUser.user_metadata?.avatar || CHARACTER_AVATARS[0].svgDataUri,
        role,
        isHost: role === 'host',
        savedListingIds: [],
        createdAt: new Date().toISOString(),
        privacyPreferences: {
          sharePhoneWithHost: true,
          allowLocationTracking: true,
        },
      };

      await supabase.from('user_profiles').upsert(mapProfileToSupabase(initialProfile), { onConflict: 'user_id' });
      return initialProfile;
    }

    const profile = mapProfileFromSupabase(data);
    profile.isPhoneVerified = Boolean((authUser.phone && authUser.phone_confirmed_at) || profile.isPhoneVerified);
    if (inAdminTable) {
      profile.role = 'admin';
      profile.isHost = false;
    }
    return profile;
  } catch (err) {
    console.error('getCurrentUserProfile exception:', err);
    return GUEST_USER;
  }
}

export async function getProfileById(userId: string): Promise<UserProfile | null> {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return mapProfileFromSupabase(data);
}

export async function updateCurrentUserProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
  const current = await getCurrentUserProfile();
  if (current.role === 'guest') {
    return { ...current, ...updates };
  }

  const payload = mapProfileToSupabase({ ...updates, id: current.id });
  delete payload.user_id;

  const { data, error } = await supabase
    .from('user_profiles')
    .update(payload)
    .eq('user_id', current.id)
    .select()
    .single();

  if (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }

  return mapProfileFromSupabase(data);
}

export async function deleteProfile(userId: string): Promise<void> {
  if (!userId || userId === 'guest') return;
  await supabase.from('user_profiles').delete().eq('user_id', userId);
  await supabase.auth.signOut();
}

export async function saveListing(renterId: string, listingId: string): Promise<string[]> {
  try {
    const existing = await getSavedListingIds(renterId);
    const updated = Array.from(new Set([...existing, listingId]));
    await supabase
      .from('user_profiles')
      .update({ saved_listing_ids: updated, updated_at: new Date().toISOString() })
      .eq('user_id', renterId);
    return updated;
  } catch (e) {
    console.error('saveListing error:', e);
    return [];
  }
}

export async function unsaveListing(renterId: string, listingId: string): Promise<string[]> {
  try {
    const existing = await getSavedListingIds(renterId);
    const updated = existing.filter((id) => id !== listingId);
    await supabase
      .from('user_profiles')
      .update({ saved_listing_ids: updated, updated_at: new Date().toISOString() })
      .eq('user_id', renterId);
    return updated;
  } catch (e) {
    console.error('unsaveListing error:', e);
    return [];
  }
}

export async function getSavedListingIds(renterId: string): Promise<string[]> {
  if (!renterId || renterId === 'guest') return [];
  const { data, error } = await supabase
    .from('user_profiles')
    .select('saved_listing_ids')
    .eq('user_id', renterId)
    .maybeSingle();

  if (error || !data || !Array.isArray(data.saved_listing_ids)) return [];
  return Array.from(
    new Set(
      data.saved_listing_ids
        .map((item: any) =>
          typeof item === 'string'
            ? item.trim()
            : item && typeof item === 'object'
            ? String(item.property_id || item.id || '').trim()
            : ''
        )
        .filter(Boolean)
    )
  );
}
