import { supabase } from '../lib/supabaseClient';
import { AuthProviderLog, UserProfile, UserRole } from '../types';
import { mapProfileFromSupabase, isValidUuid } from './mappers';
import { CHARACTER_AVATARS } from '../utils/characterAvatars';
import { formatCapitalizedName } from '../utils/nameFormatter';
import { toFriendlyErrorMessage } from '../utils/friendlyError';

export interface UserSavePayload {
  user_id?: string;
  name: string;
  contact_no: string;
  email_ad: string;
  role: UserRole;
  log_at?: AuthProviderLog | null;
  avatar?: string;
}

export interface UserAuthResult {
  success: boolean;
  user?: UserProfile;
  needsContactNo?: boolean;
  needsEmailConfirmation?: boolean;
  error?: string;
}

/**
 * Signs out the active Supabase Auth session cleanly.
 */
export async function signOutFromSupabase(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('Supabase signOut notice:', err);
  }
}

/**
 * Checks whether a user UUID has admin privileges via public.is_admin() RPC
 * or a direct lookup in public.admin_users.
 */
export async function checkAdminMembership(userId?: string | null): Promise<boolean> {
  if (!isValidUuid(userId)) return false;
  try {
    const [tableResult, rpcResult] = await Promise.all([
      supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase.rpc('is_admin'),
    ]);

    const inTable = !tableResult.error && Boolean(tableResult.data?.user_id);
    const viaRpc = !rpcResult.error && rpcResult.data === true;
    return inTable || viaRpc;
  } catch {
    return false;
  }
}

/**
 * Saves or updates a user profile in public.user_profiles (PK: user_id).
 */
export async function saveUserToSupabase(
  payload: UserSavePayload
): Promise<{ success: boolean; data?: any; error?: string }> {
  const email = payload.email_ad.trim().toLowerCase();
  const fullName = formatCapitalizedName(payload.name);
  const phoneNo = (payload.contact_no || '').trim();
  const cleanRole: 'renter' | 'host' | 'admin' =
    payload.role === 'admin' ? 'admin' : payload.role === 'host' ? 'host' : 'renter';

  if (!email) {
    return { success: false, error: 'Email address is required.' };
  }
  if (!fullName) {
    return { success: false, error: 'Name is required.' };
  }

  let resolvedUserId = payload.user_id;
  if (!resolvedUserId) {
    const { data: authData } = await supabase.auth.getUser();
    resolvedUserId = authData?.user?.id || email;
  }

  const { data: existing, error: checkError } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', resolvedUserId)
    .maybeSingle();

  if (checkError) {
    console.error('user_profiles lookup failed:', checkError);
    return {
      success: false,
      error: toFriendlyErrorMessage(
        checkError,
        'Account service is temporarily unavailable. Please try again in a few moments.'
      ),
    };
  }

  const record: Record<string, any> = {
    user_id: resolvedUserId,
    full_name: fullName,
    email,
    phone_no: phoneNo || existing?.phone_no || null,
    // Prevent self-escalation to admin on client profile updates
    role: existing?.role === 'admin' ? 'admin' : cleanRole === 'admin' ? existing?.role || 'renter' : cleanRole,
    updated_at: new Date().toISOString(),
  };

  if (payload.avatar !== undefined) record.avatar = payload.avatar;
  if (payload.log_at !== undefined) record.log_at = payload.log_at;

  const { data, error } = await supabase
    .from('user_profiles')
    .upsert(record, { onConflict: 'user_id' })
    .select()
    .single();

  if (error) {
    console.error('user_profiles upsert failed:', error);
    return {
      success: false,
      error: toFriendlyErrorMessage(
        error,
        existing
          ? 'Could not update account profile. Please try again.'
          : 'Could not create user profile. Please try again.'
      ),
    };
  }

  return { success: true, data };
}

/**
 * Registers a new user via Supabase Auth and stores their profile in public.user_profiles.
 * Never stores plaintext passwords in browser storage.
 */
export async function signUpWithSupabaseAuth(params: {
  name: string;
  contact_no: string;
  email_ad: string;
  password?: string;
  role: UserRole;
}): Promise<UserAuthResult> {
  const { name, contact_no, email_ad, password, role } = params;
  const normEmail = email_ad.trim().toLowerCase();

  if (!normEmail || !normEmail.includes('@')) {
    return { success: false, error: 'Please enter a valid email address.' };
  }
  if (!password || password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  // Self-registration can only create renter or host accounts
  const cleanRole: 'renter' | 'host' = role === 'host' ? 'host' : 'renter';

  try {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: normEmail,
      password,
      options: {
        data: {
          name: formatCapitalizedName(name),
          full_name: formatCapitalizedName(name),
          contact_no: contact_no.trim(),
          role: cleanRole,
        },
      },
    });

    if (authError) {
      const lowerMsg = (authError.message || '').toLowerCase();
      const isExpectedAuthErr =
        authError.name === 'AuthRetryableFetchError' ||
        lowerMsg.includes('failed to fetch') ||
        lowerMsg.includes('already registered') ||
        lowerMsg.includes('already exists') ||
        lowerMsg.includes('rate limit') ||
        lowerMsg.includes('password');
      if (isExpectedAuthErr) {
        console.warn('Supabase signUp notice:', authError.message);
      } else {
        console.error('Supabase signUp error:', authError);
      }
      return {
        success: false,
        error: toFriendlyErrorMessage(authError, 'Unable to create your account. Please try again.'),
      };
    }

    // Supabase returns an empty identities array when the email is already registered (enumeration protection)
    if (authData.user && Array.isArray(authData.user.identities) && authData.user.identities.length === 0) {
      return {
        success: false,
        error: 'An account with this email address is already registered. Please sign in instead.',
      };
    }

    const userId = authData.user?.id;
    if (!userId) {
      return {
        success: false,
        error: 'Account registration did not return a user ID. Please check your Supabase Authentication settings.',
      };
    }

    // If email confirmation is required, there is no active session yet so profile writes may wait for first sign-in
    if (!authData.session) {
      return {
        success: false,
        needsEmailConfirmation: true,
        error: 'Account created! Please check your email inbox to confirm your email address, then sign in.',
      };
    }

    const saveRes = await saveUserToSupabase({
      user_id: userId,
      name,
      contact_no,
      email_ad: normEmail,
      role: cleanRole,
      log_at: 'manual',
    });

    if (!saveRes.success || !saveRes.data) {
      return {
        success: false,
        error:
          saveRes.error ||
          'Your login was created, but your profile could not be saved to user_profiles. Please check your database policies and try signing in.',
      };
    }

    const profile = mapProfileFromSupabase(saveRes.data);

    try {
      localStorage.setItem('balayinn_remembered_email', normEmail);
      localStorage.setItem('balayinn_current_user', JSON.stringify(profile));
    } catch {}

    return { success: true, user: profile };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(err, 'Unable to complete registration right now. Please try again.'),
    };
  }
}

/**
 * Signs in via Supabase Auth (GoTrue), reads public.user_profiles, and checks public.admin_users.
 * All password verification and admin elevation strictly require a verified Supabase Auth session.
 */
export async function signInWithSupabaseAuth(params: {
  email_ad: string;
  password?: string;
  selectedRole?: UserRole;
}): Promise<UserAuthResult> {
  const { email_ad, password, selectedRole } = params;

  if (!password || password.length === 0) {
    return { success: false, error: 'Please enter your password.' };
  }

  const normEmail = email_ad.trim().toLowerCase();
  const targetRole: 'renter' | 'host' = selectedRole === 'host' ? 'host' : 'renter';

  try {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normEmail,
      password,
    });

    if (authError || !authData?.user) {
      if (authError) {
        const lowerMsg = (authError.message || '').toLowerCase();
        const isExpectedAuthErr =
          authError.name === 'AuthRetryableFetchError' ||
          lowerMsg.includes('failed to fetch') ||
          lowerMsg.includes('invalid') ||
          lowerMsg.includes('email not confirmed') ||
          lowerMsg.includes('rate limit') ||
          lowerMsg.includes('too many requests');
        if (isExpectedAuthErr) {
          console.warn('Supabase signIn notice:', authError.message);
        } else {
          console.error('Supabase signIn error:', authError);
        }
      }
      return {
        success: false,
        error: authError?.message?.toLowerCase().includes('invalid')
          ? 'Incorrect email or password. Please check your details and try again, or select Forgot password? to reset it.'
          : toFriendlyErrorMessage(authError, 'Unable to sign in right now. Please try again.'),
      };
    }

    const authUser = authData.user;
    const isAdminMember = await checkAdminMembership(authUser.id);

    const { data: profileRow, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (profileError) {
      console.error('user_profiles fetch after signIn failed:', profileError);
    }

    const profileRoleRaw = String(profileRow?.role || '').trim().toLowerCase();
    const appMetaRoleRaw = String(authUser.app_metadata?.role || '').trim().toLowerCase();
    const metadataRole = String(authUser.user_metadata?.role || '').trim().toLowerCase() as UserRole;
    const isAdminFlag = Boolean(
      isAdminMember ||
        profileRoleRaw === 'admin' ||
        appMetaRoleRaw === 'admin' ||
        profileRow?.is_admin === true ||
        authUser.app_metadata?.is_admin === true
    );

    if (selectedRole === 'admin' && !isAdminFlag) {
      console.warn('Admin access check returned false for signed-in user:', {
        userId: authUser.id,
        isAdminMember,
        profileRole: profileRow?.role ?? null,
        hasProfileRow: Boolean(profileRow),
        appMetaRole: authUser.app_metadata?.role ?? null,
      });
    }

    let resolvedRole: UserRole = isAdminFlag
      ? 'admin'
      : profileRoleRaw === 'host' || profileRoleRaw === 'renter'
      ? (profileRoleRaw as UserRole)
      : metadataRole === 'host' || metadataRole === 'renter'
      ? metadataRole
      : targetRole;

    const profile: UserProfile = profileRow
      ? mapProfileFromSupabase(profileRow)
      : {
          id: authUser.id,
          name: formatCapitalizedName(
            authUser.user_metadata?.full_name || authUser.user_metadata?.name || normEmail.split('@')[0]
          ),
          email: normEmail,
          phone: authUser.user_metadata?.contact_no || authUser.phone || '',
          isPhoneVerified: Boolean(authUser.phone && authUser.phone_confirmed_at),
          isEmailVerified: false,
          emailVerifiedAt: undefined,
          logAt: 'manual',
          role: resolvedRole,
          isHost: resolvedRole === 'host',
          savedListingIds: [],
          createdAt: authUser.created_at || new Date().toISOString(),
          avatar: resolvedRole === 'host' ? CHARACTER_AVATARS[1].svgDataUri : CHARACTER_AVATARS[0].svgDataUri,
          characterId: resolvedRole === 'host' ? 'host-carlos' : 'student-maria',
          privacyPreferences: { sharePhoneWithHost: true, allowLocationTracking: true },
        };

    profile.role = resolvedRole;
    profile.isHost = resolvedRole === 'host';
    profile.isPhoneVerified = Boolean(authUser.phone && authUser.phone_confirmed_at);
    // Do NOT override with authUser.email_confirmed_at because mailer_autoconfirm is enabled on this project.

    if (!profileRow) {
      await saveUserToSupabase({
        user_id: authUser.id,
        name: profile.name,
        contact_no: profile.phone || '',
        email_ad: normEmail,
        role: resolvedRole,
        log_at: 'manual',
      }).catch(() => {});
    }

    if (resolvedRole === 'admin') {
      try {
        sessionStorage.setItem('bh_admin_auth', 'true');
        sessionStorage.setItem('bh_role_selected_session', 'true');
      } catch {}
    }

    try {
      localStorage.setItem('balayinn_remembered_email', normEmail);
      localStorage.setItem('balayinn_current_user', JSON.stringify(profile));
    } catch {}

    const needsContactNo = !profile.phone || profile.phone.trim().length < 7;
    return { success: true, user: profile, needsContactNo };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(err, 'Unable to sign in right now. Please try again.'),
    };
  }
}

/**
 * Initiates Third-Party OAuth Sign-In (Google).
 */
export async function signInWithGoogleOAuth(selectedRole: UserRole): Promise<void> {
  sessionStorage.setItem('selectedRole', selectedRole);
  const redirectTo = `${window.location.origin}/auth/callback`;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) {
    throw error;
  }
}

/**
 * Updates phone_no in public.user_profiles for the given user email or ID.
 */
export async function updateUserContactNumber(
  emailOrId: string,
  contact_no: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const cleanPhone = contact_no.trim();
    const { data: authData } = await supabase.auth.getUser();
    const query = supabase.from('user_profiles').update({
      phone_no: cleanPhone,
      updated_at: new Date().toISOString(),
    });

    const { error } = authData?.user?.id
      ? await query.eq('user_id', authData.user.id)
      : await query.eq('email', emailOrId.trim().toLowerCase());

    if (error) {
      return {
        success: false,
        error: toFriendlyErrorMessage(error, 'Could not save your contact number. Please try again.'),
      };
    }
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(err, 'Could not save your contact number. Please try again.'),
    };
  }
}

/**
 * Handles post-OAuth redirect sync against public.user_profiles and public.admin_users.
 */
export async function handlePostOAuthSync(): Promise<UserAuthResult | null> {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user || !user.email) {
      return null;
    }

    const rawRole = sessionStorage.getItem('selectedRole');
    const selectedRole: UserRole = rawRole === 'host' ? 'host' : 'renter';

    const email_ad = user.email.toLowerCase();
    const name = (user.user_metadata?.full_name || user.user_metadata?.name || user.email.split('@')[0] || 'User').trim();
    const contact_no = (user.phone || user.user_metadata?.phone || '').trim();
    const provider = user.app_metadata?.provider === 'facebook' ? 'facebook' : 'google';

    const isAdmin = await checkAdminMembership(user.id);
    const saveResult = await saveUserToSupabase({
      user_id: user.id,
      name,
      contact_no,
      email_ad,
      role: isAdmin ? 'admin' : selectedRole,
      log_at: provider,
    });

    if (!saveResult.success) {
      return { success: false, error: saveResult.error };
    }

    const profile = mapProfileFromSupabase(
      saveResult.data || {
        user_id: user.id,
        full_name: name,
        phone_no: contact_no,
        email: email_ad,
        role: isAdmin ? 'admin' : selectedRole,
        log_at: provider,
      }
    );

    if (isAdmin) {
      profile.role = 'admin';
      profile.isHost = false;
    }

    const needsContactNo = !contact_no || contact_no.trim().length < 7;
    return { success: true, user: profile, needsContactNo };
  } catch {
    return null;
  }
}

/**
 * Sends a Supabase Auth password reset email.
 */
export async function resetUserPassword(params: {
  email_ad: string;
  newPassword?: string;
}): Promise<{ success: boolean; error?: string }> {
  const normEmail = params.email_ad.trim().toLowerCase();

  if (!normEmail || !normEmail.includes('@')) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(normEmail, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    if (error) {
      return {
        success: false,
        error: toFriendlyErrorMessage(error, 'Could not send password reset email. Please try again.'),
      };
    }
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: toFriendlyErrorMessage(err, 'Could not send password reset email. Please try again.'),
    };
  }
}
