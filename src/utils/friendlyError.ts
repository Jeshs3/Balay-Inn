/**
 * Converts technical / backend / database error messages into warm, UX-friendly explanations.
 * Strictly avoids technical jargon such as "database", "Supabase", "SQL", "PGRST", "relation", "foreign key", etc.
 */
export function toFriendlyErrorMessage(
  err: any, 
  fallback = 'Unable to complete your request right now. Please check your internet connection and try again.'
): string {
  if (!err) return fallback;
  const raw = typeof err === 'string' ? err : err.message || err.error || '';
  if (!raw || typeof raw !== 'string') return fallback;

  const lower = raw.toLowerCase().trim();

  // Network / Connection issues
  if (
    lower.includes('network') || 
    lower.includes('failed to fetch') || 
    lower.includes('load failed') || 
    lower.includes('econnrefused') || 
    lower.includes('timeout') ||
    lower.includes('cors') ||
    lower.includes('aborted') ||
    lower.includes('socket')
  ) {
    return 'Your internet connection seems unstable or offline. Please check your connection and try again.';
  }

  // Database / Backend technical keywords - strictly convert to UX friendly copy
  if (
    lower.includes('supabase') ||
    lower.includes('database') ||
    lower.includes('postgres') ||
    lower.includes('sql') ||
    lower.includes('pgrst') ||
    lower.includes('schema') ||
    lower.includes('table') ||
    lower.includes('relation') ||
    lower.includes('foreign key') ||
    lower.includes('column') ||
    lower.includes('null value') ||
    lower.includes('violates') ||
    lower.includes('jwt') ||
    lower.includes('backend') ||
    lower.includes('server error') ||
    lower.includes('internal error') ||
    lower.includes('endpoint') ||
    lower.includes('status code') ||
    lower.includes('query') ||
    lower.includes('rest') ||
    lower.includes('500') ||
    lower.includes('502') ||
    lower.includes('503') ||
    lower.includes('api error')
  ) {
    return 'Unable to save your information right now. Please check your details or try again in a few moments.';
  }

  // Authentication errors
  if (
    lower.includes('invalid login credentials') || 
    lower.includes('invalid credentials') || 
    lower.includes('user not found') ||
    lower.includes('wrong password') ||
    lower.includes('incorrect password')
  ) {
    return 'The email or password you entered is incorrect. Please double check and try again.';
  }

  if (lower.includes('email not confirmed')) {
    return 'Please check your email inbox to confirm your account before signing in.';
  }

  if (
    lower.includes('user already registered') || 
    lower.includes('already exists') || 
    lower.includes('already in use') ||
    lower.includes('duplicate')
  ) {
    return 'An account with this email address is already registered. Please sign in instead.';
  }

  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts in a short time. Please wait a few moments before trying again.';
  }

  if (lower.includes('password') && (lower.includes('short') || lower.includes('least 6'))) {
    return 'Your password must be at least 6 characters long.';
  }

  return raw;
}

