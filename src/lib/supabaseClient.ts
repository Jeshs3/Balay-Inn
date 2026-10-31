import { createClient } from "@supabase/supabase-js";

// Clean and sanitize the Supabase base URL
function sanitizeSupabaseUrl(url?: string): string {
  const fallbackUrl = "https://eqmciquwocwyutlhgdje.supabase.co";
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
const fallbackAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxbWNpcXV3b2N3eXV0bHhnZGplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA2NDE1ODksImV4cCI6MjEwNjIxNzU4OX0.YSSGxEkXXbQcBmwnERjo2_OY_ZQx9seDvzIzAPKVTsI";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || fallbackAnonKey;

export const supabaseUrl = sanitizeSupabaseUrl(rawSupabaseUrl);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
