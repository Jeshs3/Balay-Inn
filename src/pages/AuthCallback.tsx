import React, { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { saveUserToSupabase } from '../services/userService';
import { storageService } from '../services/storage';
import { mapUserRowToProfile } from '../services/mappers';
import { UserRole } from '../types';

/**
 * OAuth Callback Handler Component
 * Route: /auth/callback
 * 
 * Flow:
 * 1. Calls supabase.auth.getUser()
 * 2. Gets the Google user email and name
 * 3. Reads selected role from sessionStorage: sessionStorage.getItem("selectedRole") || "renter"
 * 4. Saves user into the users table using saveUserToSupabase()
 * 5. Updates local session and redirects user to home/dashboard
 * 
 * Note: Add the following in Supabase Dashboard → Authentication → URL Configuration → Redirect URLs:
 *   - http://localhost:5173/auth/callback
 *   - http://localhost:3000/auth/callback
 *   - https://<your-preview-or-deployed-domain>/auth/callback
 */
export const AuthCallback: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function handleAuth() {
      try {
        // 0. Support PKCE code exchange if present in query parameters
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        if (code) {
          try {
            await supabase.auth.exchangeCodeForSession(code);
          } catch (codeErr) {
            console.warn('exchangeCodeForSession notice:', codeErr);
          }
        }

        // 1. Get authenticated user from Supabase Auth
        let { data: { user }, error: authError } = await supabase.auth.getUser();

        // If user is not yet ready, try getting session
        if (!user) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            user = session.user;
            authError = null;
          }
        }

        if (authError || !user || !user.email) {
          if (isMounted) {
            setStatus('error');
            setErrorMessage(authError?.message || 'Could not retrieve authenticated user from Google OAuth.');
          }
          return;
        }

        // 2. Read selected role stored prior to OAuth redirect
        const rawRole = sessionStorage.getItem("selectedRole");
        const selectedRole: UserRole = (rawRole as UserRole) || "renter";

        const email_ad = user.email.toLowerCase();
        const name = (user.user_metadata?.name || user.user_metadata?.full_name || user.email.split('@')[0] || "User").trim();
        const contact_no = (user.phone || user.user_metadata?.phone || "").trim();

        // 3. Save into Supabase users table
        const saveResult = await saveUserToSupabase({
          name,
          contact_no,
          email_ad,
          role: selectedRole,
        });

        if (!saveResult.success) {
          if (isMounted) {
            setStatus('error');
            setErrorMessage(saveResult.error || 'Could not complete profile setup. Please try again.');
          }
          return;
        }

        // 4. Update local session storage
        const savedProfile = mapUserRowToProfile(saveResult.data || {
          name,
          contact_no,
          email_ad,
          role: selectedRole,
        });

        storageService.setCurrentUser(savedProfile);
        sessionStorage.setItem('bh_role_selected_session', 'true');

        if (isMounted) {
          setStatus('success');
          // Clean redirect to root after brief confirmation
          setTimeout(() => {
            window.location.href = '/';
          }, 600);
        }
      } catch (err: any) {
        if (isMounted) {
          setStatus('error');
          setErrorMessage('An unexpected error occurred during sign-in. Please try again.');
        }
      }
    }

    handleAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F9FB] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full border border-[#CFDEEA] shadow-2xl text-center space-y-4 animate-in fade-in">
        {status === 'loading' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center mx-auto">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1B365D]">Completing Google Sign-In</h2>
              <p className="text-xs text-[#4A6B82] mt-1">
                Setting up your profile and preferences...
              </p>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-sky-100 text-[#1B365D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-[#4682B4]" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1B365D]">Signed In Successfully</h2>
              <p className="text-xs text-[#4A6B82] mt-1">
                Profile saved to users table. Redirecting you...
              </p>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7 text-red-600" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-red-800">Authentication Notice</h2>
              <p className="text-xs text-red-600 mt-1 leading-relaxed">
                {errorMessage}
              </p>
            </div>
            <a
              href="/"
              className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <span>Return to App</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </>
        )}
      </div>
    </div>
  );
};
