import { supabase } from '../lib/supabaseClient';
import { UserProfile, UserRole } from '../types';
import { mapProfileFromSupabase, isValidUuid } from './mappers';
import { toFriendlyErrorMessage } from '../utils/friendlyError';

export interface EmailVerificationResult {
  success: boolean;
  error?: string;
  user?: UserProfile;
}

export interface LiveProfileStats {
  savedCount: number;
  viewingRequestsCount: number;
  propertiesCount: number;
  unreadMessagesCount: number;
  totalMessagesCount: number;
  pendingVerificationsCount: number;
}

/**
 * Extracts normalized listing ID strings from user_profiles.saved_listing_ids,
 * supporting both plain UUID strings (web) and { property_id, title } objects (mobile app).
 */
export function extractSavedListingIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const ids: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      ids.push(item.trim());
    } else if (item && typeof item === 'object') {
      const candidate = (item as any).property_id || (item as any).id;
      if (typeof candidate === 'string' && candidate.trim()) {
        ids.push(candidate.trim());
      }
    }
  }
  return Array.from(new Set(ids));
}

/**
 * Checks whether a user UUID is listed in public.admin_users.
 */
async function isAdminMember(userId?: string | null): Promise<boolean> {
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

/**
 * Fetches the latest live profile row from public.user_profiles by user_id.
 * Intentionally does NOT treat Supabase Auth's auto-confirmed `email_confirmed_at`
 * as verified — email verification is tracked in `user_profiles.is_email_verified`.
 */
export async function fetchLiveUserProfileFromSupabase(
  userId: string
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  if (!userId || userId === 'guest') {
    return { success: false, error: 'No signed-in account found.' };
  }

  try {
    const [{ data: row, error }, isAdmin] = await Promise.all([
      supabase.from('user_profiles').select('*').eq('user_id', userId).maybeSingle(),
      isAdminMember(userId),
    ]);

    if (error) {
      return {
        success: false,
        error: toFriendlyErrorMessage(error, 'Could not load your profile right now. Please try again.'),
      };
    }

    if (!row) {
      return { success: false, error: 'Profile record was not found in the database.' };
    }

    const mapped = mapProfileFromSupabase(row);
    if (isAdmin) {
      mapped.role = 'admin';
      mapped.isHost = false;
    }

    return { success: true, user: mapped };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(err, 'Could not load your profile right now. Please try again.'),
    };
  }
}

/**
 * Updates profile fields in public.user_profiles while safely merging existing
 * privacy_preferences keys (so mobile app keys like theme/all_notif_read are preserved).
 */
export async function updateLiveUserProfileInSupabase(
  userId: string,
  updates: {
    full_name?: string;
    phone_no?: string | null;
    avatar?: string;
    privacy_preferences?: Record<string, any>;
  }
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  if (!userId || userId === 'guest') {
    return { success: false, error: 'Sign in required to update your profile.' };
  }

  try {
    const { data: existingRow, error: readError } = await supabase
      .from('user_profiles')
      .select('privacy_preferences')
      .eq('user_id', userId)
      .maybeSingle();

    if (readError) {
      return {
        success: false,
        error: toFriendlyErrorMessage(readError, 'Could not reach your profile right now. Please try again.'),
      };
    }

    const existingPrefs =
      existingRow?.privacy_preferences && typeof existingRow.privacy_preferences === 'object'
        ? existingRow.privacy_preferences
        : {};

    const payload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (updates.full_name !== undefined) payload.full_name = updates.full_name.trim();
    if (updates.phone_no !== undefined) {
      payload.phone_no = updates.phone_no ? updates.phone_no.trim() : null;
    }
    if (updates.avatar !== undefined) payload.avatar = updates.avatar;
    if (updates.privacy_preferences !== undefined) {
      payload.privacy_preferences = {
        ...existingPrefs,
        ...updates.privacy_preferences,
      };
    }

    const { data, error } = await supabase
      .from('user_profiles')
      .update(payload)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error || !data) {
      return {
        success: false,
        error: toFriendlyErrorMessage(error, 'Could not save your profile changes. Please try again.'),
      };
    }

    return { success: true, user: mapProfileFromSupabase(data) };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(err, 'Could not save your profile changes. Please try again.'),
    };
  }
}

/**
 * Upgrades a renter account to a host account in public.user_profiles.
 * Strictly allows transitioning to 'host' (never self-escalates to 'admin').
 */
export async function upgradeUserRoleToHost(
  userId: string
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  if (!userId || userId === 'guest') {
    return { success: false, error: 'Please sign in first to become a host.' };
  }

  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({
        role: 'host',
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .neq('role', 'admin')
      .select('*')
      .single();

    if (error || !data) {
      return {
        success: false,
        error: toFriendlyErrorMessage(
          error,
          'Could not switch your account to Host right now. Please try again.'
        ),
      };
    }

    return { success: true, user: mapProfileFromSupabase(data) };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(
        err,
        'Could not switch your account to Host right now. Please try again.'
      ),
    };
  }
}

/**
 * Fetches live account metrics from Supabase for the Profile screen.
 */
export async function fetchLiveProfileStats(
  userId: string,
  role: UserRole
): Promise<LiveProfileStats> {
  const empty: LiveProfileStats = {
    savedCount: 0,
    viewingRequestsCount: 0,
    propertiesCount: 0,
    unreadMessagesCount: 0,
    totalMessagesCount: 0,
    pendingVerificationsCount: 0,
  };

  if (!userId || userId === 'guest' || !isValidUuid(userId)) {
    return empty;
  }

  try {
    const [profileRes, totalMsgsRes, unreadMsgsRes] = await Promise.all([
      supabase.from('user_profiles').select('saved_listing_ids').eq('user_id', userId).maybeSingle(),
      supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`),
      supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('receiver_id', userId)
        .eq('is_read', false),
    ]);

    const savedCount = extractSavedListingIds(profileRes.data?.saved_listing_ids).length;
    const totalMessagesCount = totalMsgsRes.count || 0;
    const unreadMessagesCount = unreadMsgsRes.count || 0;

    if (role === 'host') {
      const [propsRes, docsRes] = await Promise.all([
        supabase
          .from('properties')
          .select('property_id')
          .or(`host_id.eq.${userId},owner_id.eq.${userId},poster_id.eq.${userId}`),
        supabase
          .from('verification_documents')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('status', 'pending'),
      ]);

      const propIds = (propsRes.data || [])
        .map((p: any) => p.property_id)
        .filter((id: any) => isValidUuid(id));

      let viewingRequestsCount = 0;
      if (propIds.length > 0) {
        const { count } = await supabase
          .from('viewing_requests')
          .select('id', { count: 'exact', head: true })
          .in('property_id', propIds);
        viewingRequestsCount = count || 0;
      }

      return {
        savedCount,
        viewingRequestsCount,
        propertiesCount: propIds.length,
        unreadMessagesCount,
        totalMessagesCount,
        pendingVerificationsCount: docsRes.count || 0,
      };
    }

    const { count: viewingCount } = await supabase
      .from('viewing_requests')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    return {
      savedCount,
      viewingRequestsCount: viewingCount || 0,
      propertiesCount: 0,
      unreadMessagesCount,
      totalMessagesCount,
      pendingVerificationsCount: 0,
    };
  } catch (err) {
    console.warn('fetchLiveProfileStats notice:', err);
    return empty;
  }
}

/**
 * Sends a real email verification code / link via Supabase Auth OTP.
 * Works whether the project's Magic Link template includes {{ .Token }} (6-digit code)
 * or {{ .ConfirmationURL }} (clickable link back to /auth/callback?verify_email=1).
 */
export async function sendEmailVerificationCode(
  email: string
): Promise<EmailVerificationResult> {
  const normEmail = email.trim().toLowerCase();
  if (!normEmail || !normEmail.includes('@')) {
    return { success: false, error: 'A valid email address is required to verify your account.' };
  }

  try {
    const redirectTo =
      typeof window !== 'undefined'
        ? `${window.location.origin}/auth/callback?verify_email=1`
        : undefined;

    const { error } = await supabase.auth.signInWithOtp({
      email: normEmail,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: redirectTo,
      },
    });

    if (error) {
      return {
        success: false,
        error: toFriendlyErrorMessage(
          error,
          'Could not send verification email right now. Please try again in a moment.'
        ),
      };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(
        err,
        'Could not send verification email right now. Please try again in a moment.'
      ),
    };
  }
}

/**
 * Writes email verification state into public.user_profiles matching the mobile app format:
 *   is_email_verified = true
 *   email_verified_at = ISO timestamp
 *   privacy_preferences.email_verified = true
 *   privacy_preferences.email_verified_at = ISO timestamp
 */
export async function markUserEmailVerifiedInSupabase(
  userId: string
): Promise<EmailVerificationResult> {
  if (!userId || userId === 'guest') {
    return { success: false, error: 'No signed-in account found.' };
  }

  try {
    const nowIso = new Date().toISOString();
    const { data: existingRow } = await supabase
      .from('user_profiles')
      .select('privacy_preferences')
      .eq('user_id', userId)
      .maybeSingle();

    const existingPrefs =
      existingRow?.privacy_preferences && typeof existingRow.privacy_preferences === 'object'
        ? existingRow.privacy_preferences
        : {};

    const { data, error } = await supabase
      .from('user_profiles')
      .update({
        is_email_verified: true,
        email_verified_at: nowIso,
        privacy_preferences: {
          ...existingPrefs,
          email_verified: true,
          email_verified_at: nowIso,
        },
        updated_at: nowIso,
      })
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error || !data) {
      return {
        success: false,
        error: toFriendlyErrorMessage(
          error,
          'Your email was confirmed, but we could not save the verified status yet. Please refresh your profile.'
        ),
      };
    }

    return { success: true, user: mapProfileFromSupabase(data) };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(
        err,
        'Could not save your verified email status. Please refresh and try again.'
      ),
    };
  }
}

/**
 * Verifies the OTP token sent to the user's email and persists the verified status in user_profiles.
 */
export async function verifyEmailOtpCode(
  email: string,
  code: string
): Promise<EmailVerificationResult> {
  const normEmail = email.trim().toLowerCase();
  const cleanToken = code.replace(/\D/g, '');

  if (!normEmail || !normEmail.includes('@')) {
    return { success: false, error: 'Invalid email address.' };
  }
  if (cleanToken.length < 6) {
    return { success: false, error: 'Please enter the verification code from your email.' };
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email: normEmail,
      token: cleanToken,
      type: 'email',
    });

    if (error || !data?.user) {
      return {
        success: false,
        error: toFriendlyErrorMessage(
          error,
          'That verification code is invalid or expired. Please request a new code.'
        ),
      };
    }

    const markRes = await markUserEmailVerifiedInSupabase(data.user.id);
    if (!markRes.success) {
      return markRes;
    }

    return { success: true, user: markRes.user };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(
        err,
        'Unable to verify that code right now. Please try again.'
      ),
    };
  }
}
