import { supabase } from '../lib/supabaseClient';
import { UserProfile, UserRole } from '../types';
import { mapProfileFromSupabase, mapProfileToSupabase } from './mappers';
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

export async function getCurrentUserProfile(): Promise<UserProfile> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError || !session?.user) {
      // Check if temporary guest session or demo session is saved in local memory
      return GUEST_USER;
    }

    const authUser = session.user;
    
    // Fetch profile from user_profiles table
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      console.warn('Could not fetch user profile from Supabase:', error.message);
      // Fallback profile based on auth user
      return {
        id: authUser.id,
        name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Member',
        email: authUser.email || '',
        phone: authUser.phone || authUser.user_metadata?.phone || '',
        isPhoneVerified: Boolean(authUser.user_metadata?.is_phone_verified),
        avatar: authUser.user_metadata?.avatar || CHARACTER_AVATARS[0].svgDataUri,
        characterId: authUser.user_metadata?.character_id || 'student-maria',
        role: (authUser.user_metadata?.role || 'renter') as UserRole,
        isHost: authUser.user_metadata?.role === 'host',
        savedListingIds: [],
        createdAt: authUser.created_at || new Date().toISOString(),
        privacyPreferences: {
          sharePhoneWithHost: true,
          allowLocationTracking: true,
        },
      };
    }

    if (!data) {
      // Auto-create initial profile for the authenticated user
      const initialProfile: UserProfile = {
        id: authUser.id,
        name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Verified Renter',
        email: authUser.email || '',
        phone: authUser.phone || authUser.user_metadata?.phone || '+63 917 000 0000',
        isPhoneVerified: Boolean(authUser.user_metadata?.is_phone_verified),
        avatar: authUser.user_metadata?.avatar || CHARACTER_AVATARS[0].svgDataUri,
        characterId: authUser.user_metadata?.character_id || 'student-maria',
        role: (authUser.user_metadata?.role || 'renter') as UserRole,
        isHost: authUser.user_metadata?.role === 'host',
        savedListingIds: [],
        createdAt: new Date().toISOString(),
        privacyPreferences: {
          sharePhoneWithHost: true,
          allowLocationTracking: true,
        },
      };

      await supabase.from('user_profiles').insert(mapProfileToSupabase(initialProfile));
      return initialProfile;
    }

    const profile = mapProfileFromSupabase(data);

    // Fetch saved listings from saved_listings table
    const { data: savedData } = await supabase
      .from('saved_listings')
      .select('listing_id')
      .eq('renter_id', authUser.id);

    if (savedData && Array.isArray(savedData)) {
      profile.savedListingIds = savedData.map(s => s.listing_id);
    }

    return profile;
  } catch (err) {
    console.error('getCurrentUserProfile exception:', err);
    return GUEST_USER;
  }
}

export async function getProfileById(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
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
  const { data, error } = await supabase
    .from('user_profiles')
    .update(payload)
    .eq('id', current.id)
    .select()
    .single();

  if (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }

  return mapProfileFromSupabase(data);
}

export async function deleteProfile(userId: string): Promise<void> {
  // Delete user profile record
  await supabase.from('saved_listings').delete().eq('renter_id', userId);
  await supabase.from('user_profiles').delete().eq('id', userId);
  await supabase.auth.signOut();
}

export async function saveListing(renterId: string, listingId: string): Promise<string[]> {
  try {
    // Insert into saved_listings
    await supabase
      .from('saved_listings')
      .insert({ renter_id: renterId, listing_id: listingId });

    const { data } = await supabase
      .from('saved_listings')
      .select('listing_id')
      .eq('renter_id', renterId);

    return (data || []).map(d => d.listing_id);
  } catch (e) {
    console.error('saveListing error:', e);
    return [];
  }
}

export async function unsaveListing(renterId: string, listingId: string): Promise<string[]> {
  try {
    await supabase
      .from('saved_listings')
      .delete()
      .eq('renter_id', renterId)
      .eq('listing_id', listingId);

    const { data } = await supabase
      .from('saved_listings')
      .select('listing_id')
      .eq('renter_id', renterId);

    return (data || []).map(d => d.listing_id);
  } catch (e) {
    console.error('unsaveListing error:', e);
    return [];
  }
}

export async function getSavedListingIds(renterId: string): Promise<string[]> {
  if (!renterId || renterId === 'guest') return [];
  const { data, error } = await supabase
    .from('saved_listings')
    .select('listing_id')
    .eq('renter_id', renterId);

  if (error || !data) return [];
  return data.map(d => d.listing_id);
}
