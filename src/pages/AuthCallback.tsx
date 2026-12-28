import React, { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, AlertCircle, ArrowRight, Lock } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { saveUserToSupabase, checkAdminMembership } from '../services/userService';
import { markUserEmailVerifiedInSupabase } from '../services/emailVerificationService';
import { storageService } from '../services/storage';
import { mapProfileFromSupabase } from '../services/mappers';
import { UserRole } from '../types';

/**
 * OAuth, Email Verification & Password Recovery Callback Handler Component
 * Route: /auth/callback
 */
export const AuthCallback: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'recovery' | 'success' | 'error'>('loading');
  const [successText, setSuccessText] = useState('Your profile is ready. Redirecting you...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' && isMounted) {
        setStatus('recovery');
        setErrorMessage(null);
      }
    });

    async function handleAuth() {
      try {
        const url = new URL(window.location.href);
        const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
        const isRecoveryUrl =
          url.searchParams.get('type') === 'recovery' || hashParams.get('type') === 'recovery';
        const isEmailVerifyUrl = url.searchParams.get('verify_email') === '1';

        const code = url.searchParams.get('code');
        if (code) {
          try {
            await supabase.auth.exchangeCodeForSession(code);
          } catch (codeErr) {
            console.warn('exchangeCodeForSession notice:', codeErr);
          }
        }

        if (isRecoveryUrl) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user && isMounted) {
            setStatus('recovery');
            return;
          }
          if (isMounted) {
            setStatus('error');
            setErrorMessage('This password reset link is invalid or expired. Please request a new reset link.');
          }
          return;
        }

        let { data: { user }, error: authError } = await supabase.auth.getUser();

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
            setErrorMessage(authError?.message || 'Could not retrieve authenticated user from the link.');
          }
          return;
        }

        // If user clicked the email verification link from their inbox, mark user_profiles verified
        if (isEmailVerifyUrl) {
          const verifyRes = await markUserEmailVerifiedInSupabase(user.id);
          if (!verifyRes.success || !verifyRes.user) {
            if (isMounted) {
              setStatus('error');
              setErrorMessage(verifyRes.error || 'Could not update your verified email status. Please try again.');
            }
            return;
          }

          storageService.setCurrentUser(verifyRes.user, true);
          sessionStorage.setItem('bh_role_selected_session', 'true');

          if (isMounted) {
            setSuccessText('Your email address is now verified! Redirecting to your profile...');
            setStatus('success');
            setTimeout(() => {
              window.location.href = '/#profile';
            }, 800);
          }
          return;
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
          if (isMounted) {
            setStatus('error');
            setErrorMessage(saveResult.error || 'Could not complete profile setup. Please try again.');
          }
          return;
        }

        const savedProfile = mapProfileFromSupabase(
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
          savedProfile.role = 'admin';
          savedProfile.isHost = false;
        }

        storageService.setCurrentUser(savedProfile, true);
        sessionStorage.setItem('bh_role_selected_session', 'true');

        if (isMounted) {
          setSuccessText('Your profile is ready. Redirecting you...');
          setStatus('success');
          setTimeout(() => {
            window.location.href = '/';
          }, 600);
        }
      } catch {
        if (isMounted) {
          setStatus('error');
          setErrorMessage('An unexpected error occurred during sign-in. Please try again.');
        }
      }
    }

    handleAuth();

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (newPassword.trim().length < 6) {
      setErrorMessage('Please enter a password with at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    setIsUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword.trim() });
      if (error) {
        setErrorMessage(error.message || 'Could not update password. Please request a new reset link.');
        setIsUpdatingPassword(false);
        return;
      }
      setSuccessText('Password updated successfully! Redirecting to Balay-Inn...');
      setStatus('success');
      setTimeout(() => {
        window.location.href = '/';
      }, 900);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to update password right now.');
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9FB] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full border border-[#CFDEEA] shadow-2xl text-center space-y-4 animate-in fade-in">
        {status === 'loading' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center mx-auto">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1B365D]">Completing Sign-In</h2>
              <p className="text-xs text-[#4A6B82] mt-1">
                Setting up your profile and preferences...
              </p>
            </div>
          </>
        )}

        {status === 'recovery' && (
          <form onSubmit={handleUpdatePassword} className="space-y-4 text-left">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-base font-extrabold text-[#1B365D]">Set New Password</h2>
              <p className="text-xs text-[#4A6B82]">
                Choose a new password for your Balay-Inn account.
              </p>
            </div>

            {errorMessage && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
                {errorMessage}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                New Password (minimum 6 characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="w-full py-2.5 bg-[#4682B4] hover:bg-[#1B365D] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center justify-center gap-2"
            >
              {isUpdatingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </form>
        )}

        {status === 'success' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-sky-100 text-[#1B365D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-[#4682B4]" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1B365D]">Success</h2>
              <p className="text-xs text-[#4A6B82] mt-1">
                {successText}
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
