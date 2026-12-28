import { supabase } from '../lib/supabaseClient';
import { toFriendlyErrorMessage } from '../utils/friendlyError';

export interface PhoneOtpResult {
  success: boolean;
  e164Phone?: string;
  otpType?: 'phone_change' | 'sms';
  error?: string;
  providerNotConfigured?: boolean;
}

/**
 * Normalize Philippine mobile numbers into strict E.164 format (+639XXXXXXXXX).
 * Returns null if the number is not a valid 10-digit PH mobile number starting with 9.
 */
export function normalizePhilippinePhoneToE164(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('09') && digits.length === 11) {
    return `+63${digits.slice(1)}`;
  }
  if (digits.startsWith('639') && digits.length === 12) {
    return `+${digits}`;
  }
  if (digits.startsWith('9') && digits.length === 10) {
    return `+63${digits}`;
  }
  return null;
}

/**
 * Format an E.164 PH number (+639171234567) for readable display (+63 917 123 4567).
 */
export function formatPhilippinePhoneDisplay(raw: string): string {
  const e164 = normalizePhilippinePhoneToE164(raw);
  if (!e164) return raw.trim();
  const rest = e164.slice(3); // 10 digits: 9XX XXX XXXX
  return `+63 ${rest.slice(0, 3)} ${rest.slice(3, 6)} ${rest.slice(6)}`;
}

function mapSmsError(error: any): { message: string; providerNotConfigured: boolean } {
  const rawMsg = String(error?.message || '').toLowerCase();

  if (
    rawMsg.includes('phone provider') ||
    rawMsg.includes('sms_provider') ||
    rawMsg.includes('phone logins are disabled') ||
    rawMsg.includes('sms sending') ||
    rawMsg.includes('twilio') ||
    rawMsg.includes('unsupported phone provider') ||
    rawMsg.includes('not enabled')
  ) {
    return {
      message:
        'Real SMS delivery is not enabled yet on Supabase. Turn on Phone Auth and configure an SMS provider (Twilio, MessageBird, or Vonage) in Supabase Dashboard → Authentication → Providers → Phone.',
      providerNotConfigured: true,
    };
  }

  if (rawMsg.includes('rate limit') || rawMsg.includes('too many') || rawMsg.includes('over_sms_send_rate_limit')) {
    return {
      message: 'Too many SMS code requests. Please wait a minute before requesting another code.',
      providerNotConfigured: false,
    };
  }

  if (rawMsg.includes('invalid') && (rawMsg.includes('token') || rawMsg.includes('otp') || rawMsg.includes('code'))) {
    return {
      message: 'Invalid or expired verification code. Please check your SMS messages and try again.',
      providerNotConfigured: false,
    };
  }

  if (rawMsg.includes('already registered') || rawMsg.includes('already exists') || rawMsg.includes('duplicate')) {
    return {
      message: 'This phone number is already linked to another verified account.',
      providerNotConfigured: false,
    };
  }

  if (rawMsg.includes('expired')) {
    return {
      message: 'That verification code has expired. Please request a new SMS code.',
      providerNotConfigured: false,
    };
  }

  return {
    message: toFriendlyErrorMessage(error, 'Unable to complete SMS verification right now. Please try again.'),
    providerNotConfigured: false,
  };
}

/**
 * Send a real SMS OTP via Supabase Auth.
 * - Authenticated users use `supabase.auth.updateUser({ phone })` (`phone_change` flow).
 * - Unauthenticated callers use `supabase.auth.signInWithOtp({ phone })` (`sms` flow).
 */
export async function sendPhoneVerificationOtp(rawPhone: string): Promise<PhoneOtpResult> {
  const e164Phone = normalizePhilippinePhoneToE164(rawPhone);
  if (!e164Phone) {
    return {
      success: false,
      error: 'Please enter a valid Philippine mobile number (e.g. 0917 123 4567 or +63 917 123 4567).',
    };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const hasSession = Boolean(sessionData?.session?.user);

    if (hasSession) {
      const { error } = await supabase.auth.updateUser({ phone: e164Phone });
      if (error) {
        const mapped = mapSmsError(error);
        return {
          success: false,
          e164Phone,
          error: mapped.message,
          providerNotConfigured: mapped.providerNotConfigured,
        };
      }
      return { success: true, e164Phone, otpType: 'phone_change' };
    }

    return {
      success: false,
      e164Phone,
      error: 'Please sign in to your account first before verifying your mobile number.',
    };
  } catch (err: any) {
    const mapped = mapSmsError(err);
    return {
      success: false,
      e164Phone,
      error: mapped.message,
      providerNotConfigured: mapped.providerNotConfigured,
    };
  }
}

/**
 * Verify a real SMS OTP code with Supabase Auth and persist the confirmed phone number to user_profiles.
 */
export async function verifyPhoneOtpCode(
  rawPhone: string,
  token: string,
  otpType: 'phone_change' | 'sms' = 'phone_change'
): Promise<PhoneOtpResult> {
  const e164Phone = normalizePhilippinePhoneToE164(rawPhone);
  if (!e164Phone) {
    return {
      success: false,
      error: 'Please enter a valid Philippine mobile number.',
    };
  }

  const cleanToken = token.replace(/\D/g, '');
  if (cleanToken.length !== 6) {
    return {
      success: false,
      error: 'Please enter the 6-digit verification code sent via SMS.',
    };
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      phone: e164Phone,
      token: cleanToken,
      type: otpType,
    });

    if (error || !data?.user?.phone_confirmed_at) {
      if (error) {
        const mapped = mapSmsError(error);
        return {
          success: false,
          e164Phone,
          error: mapped.message,
          providerNotConfigured: mapped.providerNotConfigured,
        };
      }
      return {
        success: false,
        e164Phone,
        error: 'Phone verification was not confirmed by the server. Please request a new SMS code.',
      };
    }

    // Persist the server-verified phone number in public.user_profiles
    await supabase
      .from('user_profiles')
      .update({
        phone_no: e164Phone,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', data.user.id);

    return { success: true, e164Phone, otpType };
  } catch (err: any) {
    const mapped = mapSmsError(err);
    return {
      success: false,
      e164Phone,
      error: mapped.message,
      providerNotConfigured: mapped.providerNotConfigured,
    };
  }
}

/**
 * Returns whether the current authenticated Supabase Auth user has a server-confirmed phone number.
 */
export async function getVerifiedAuthPhoneStatus(): Promise<{ phone?: string; isPhoneVerified: boolean }> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { isPhoneVerified: false };
    return {
      phone: user.phone || undefined,
      isPhoneVerified: Boolean(user.phone && user.phone_confirmed_at),
    };
  } catch {
    return { isPhoneVerified: false };
  }
}
