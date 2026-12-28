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
    lower.includes('authretryablefetcherror') ||
    lower.includes('econnrefused') || 
    lower.includes('timeout') ||
    lower.includes('cors') ||
    lower.includes('aborted') ||
    lower.includes('socket')
  ) {
    return 'Unable to connect right now. Please check your internet connection and try again.';
  }

  // Specific Supabase Auth configuration / trigger errors (check before generic keyword fallback)
  if (
    lower.includes('provider is not enabled') ||
    lower.includes('unsupported provider')
  ) {
    return 'This sign-in method (such as Google) is not enabled in your Supabase Authentication settings yet. Please sign in with Email & Password or enable the provider in Supabase.';
  }

  if (lower.includes('signups not allowed') || lower.includes('signup is disabled')) {
    return 'New user registration is currently disabled in your Supabase Authentication settings.';
  }

  if (lower.includes('database error saving new user')) {
    return 'Could not save the new account in the database (check Supabase Auth triggers, table constraints, or RLS policies on user_profiles).';
  }

  if (lower.includes('database error finding user') || lower.includes('database error querying schema')) {
    return 'Authentication failed due to a database schema or trigger error in Supabase Auth. Please check your Auth logs in the Supabase dashboard.';
  }

  if (lower.includes('duplicate key') || lower.includes('unique constraint')) {
    return 'An account with this email or ID already exists in the database.';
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
    if (lower.includes('wrong password') || lower.includes('incorrect password')) {
      return 'That password is incorrect. Please try again or select Forgot password? to reset it.';
    }
    if (lower.includes('user not found') || lower.includes('no account')) {
      return 'We could not find an account with that email address. Please check the spelling or create a new account.';
    }
    return 'Incorrect email or password. Please check your details and try again, or select Forgot password? to reset it.';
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

