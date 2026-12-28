import { createClient } from "@supabase/supabase-js";

// Clean and sanitize the Supabase base URL
function sanitizeSupabaseUrl(url?: string): string {
  const fallbackUrl = "https://zjnfzceaaxngqdaaknhn.supabase.co";
  const target = (url || fallbackUrl).trim();

  try {
    const parsed = new URL(target);
    // Base URL only: protocol + host (strips /rest/v1, /users, or trailing slashes)
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return target.replace(/\/rest\/v1.*$/i, '').replace(/\/users.*$/i, '').replace(/\/+$/, '');
  }
}

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const fallbackPublishableKey = "sb_publishable_9TrTeD-x0dq1jnkvOXL0yw_M81JhU0i";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  fallbackPublishableKey;

export const supabaseUrl = sanitizeSupabaseUrl(rawSupabaseUrl);

async function resilientFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const retryInput = input instanceof Request ? input.clone() : null;
  try {
    return await fetch(input, init);
  } catch (err: any) {
    // Retry once on transient browser network hiccups (skip aborted requests)
    if (err?.name === 'AbortError' || init?.signal?.aborted) {
      throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, 600));
    return fetch(retryInput ?? input, init);
  }
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  global: {
    fetch: resilientFetch,
  },
});
