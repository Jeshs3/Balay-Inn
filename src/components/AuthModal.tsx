import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldAlert,
  User,
  Phone,
  Mail,
  Lock,
  Loader2,
  Building,
  Upload,
  X,
  Eye,
  EyeOff,
  ArrowRight,
  ChevronLeft,
  Smartphone,
} from 'lucide-react';
import { BalayInnLogo } from './icons/BalayInnLogo';
import { storageService } from '../services/storage';
import {
  signUpWithSupabaseAuth,
  signInWithSupabaseAuth,
  signInWithGoogleOAuth,
  resetUserPassword,
} from '../services/userService';
import { uploadVerificationDoc } from '../services/storageService';
import { createVerificationDocument } from '../services/verificationDocumentService';
import { UserProfile, UserRole } from '../types';
import { HostAdminRequestModal } from './HostAdminRequestModal';
import { toFriendlyErrorMessage } from '../utils/friendlyError';
import { formatCapitalizedName } from '../utils/nameFormatter';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
  actionContextText?: string;
  defaultRole?: UserRole;
}

export const AuthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  actionContextText = 'Sign in to contact hosts, schedule viewings, or save homes.',
  defaultRole = 'renter',
}) => {
  const rememberedEmail =
    typeof window !== 'undefined' ? localStorage.getItem('balayinn_remembered_email') || '' : '';
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot_password'>('signin');
  const [selectedRole, setSelectedRole] = useState<'renter' | 'host'>(
    defaultRole === 'host' ? 'host' : 'renter'
  );

  // Form fields
  const [name, setName] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [emailAd, setEmailAd] = useState(rememberedEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Host identity verification fields (Sign Up as Host only)
  const [hostIdType, setHostIdType] = useState('Philippine National ID (PhilSys)');
  const [hostIdNumber, setHostIdNumber] = useState('');
  const [hostIdName, setHostIdName] = useState('');
  const [hostIdPhoto, setHostIdPhoto] = useState<string | null>(null);
  const [isFallbackModalOpen, setIsFallbackModalOpen] = useState(false);

  // Feedback states
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    onClose();
  };

  const handleIdPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (loadEvt) => {
      if (loadEvt.target?.result) {
        setHostIdPhoto(loadEvt.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSuccessMessage(null);
    setIsLoading(true);
    try {
      sessionStorage.setItem('selectedRole', selectedRole);
      await signInWithGoogleOAuth(selectedRole);
    } catch (err: any) {
      setIsLoading(false);
      setErrorMsg(
        toFriendlyErrorMessage(
          err,
          'Could not complete Google sign-in. Please use email and password.'
        )
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMessage(null);

    if (!emailAd.trim() || !emailAd.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (authMode === 'forgot_password') {
      setIsLoading(true);
      try {
        const res = await resetUserPassword({
          email_ad: emailAd.trim().toLowerCase(),
        });
        setIsLoading(false);
        if (res.success) {
          setSuccessMessage(
            'Password reset link sent. Please check your email inbox to set a new password.'
          );
          setPassword('');
        } else {
          setErrorMsg(
            toFriendlyErrorMessage(res.error, 'Failed to send password reset link. Please try again.')
          );
        }
      } catch (err: any) {
        setIsLoading(false);
        setErrorMsg(
          toFriendlyErrorMessage(err, 'Unable to send the reset email right now. Please try again.')
        );
      }
      return;
    }

    if (authMode === 'signup') {
      if (!name.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (!contactNo.trim() || contactNo.trim().length < 7) {
        setErrorMsg('Please enter your contact phone number (at least 7 digits).');
        return;
      }
    }

    setIsLoading(true);

    try {
      if (authMode === 'signup') {
        const capitalizedFullName = formatCapitalizedName(name.trim());
        const result = await signUpWithSupabaseAuth({
          name: capitalizedFullName,
          contact_no: contactNo.trim(),
          email_ad: emailAd.trim().toLowerCase(),
          password,
          role: selectedRole,
        });

        if (result.needsEmailConfirmation) {
          setSuccessMessage(
            result.error ||
              'Account created. Please check your email inbox to confirm your account, then sign in.'
          );
          setIsLoading(false);
          setAuthMode('signin');
          return;
        }

        if (!result.success || !result.user) {
          setErrorMsg(
            toFriendlyErrorMessage(
              result.error,
              'Failed to create account. Please check your details and try again.'
            )
          );
          setIsLoading(false);
          return;
        }

        let finalUser: UserProfile = {
          ...result.user,
          name: capitalizedFullName,
        };

        if (selectedRole === 'host') {
          finalUser = {
            ...finalUser,
            isHost: true,
            isHostVerified: false,
          };
        }

        setSuccessMessage('Account created. Welcome to Balay-Inn.');
        setIsLoading(false);

        try {
          localStorage.setItem('balayinn_remembered_email', emailAd.trim().toLowerCase());
        } catch {}
        storageService.setCurrentUser(finalUser, true);
        sessionStorage.setItem('bh_role_selected_session', 'true');

        setTimeout(() => {
          onSuccess(finalUser);
          onClose();
        }, 700);
      } else {
        const result = await signInWithSupabaseAuth({
          email_ad: emailAd.trim().toLowerCase(),
          password,
          selectedRole,
        });

        if (!result.success || !result.user) {
          setErrorMsg(
            toFriendlyErrorMessage(
              result.error,
              'Failed to sign in. Please check your email and password.'
            )
          );
          setIsLoading(false);
          return;
        }

        try {
          localStorage.setItem('balayinn_remembered_email', emailAd.trim().toLowerCase());
        } catch {}

        if (result.user.role === 'admin') {
          sessionStorage.setItem('bh_admin_auth', 'true');
          sessionStorage.setItem('bh_role_selected_session', 'true');
          storageService.setCurrentUser(result.user, true);
          setSuccessMessage('Admin verified. Opening verification desk...');
          setIsLoading(false);
          setTimeout(() => {
            window.location.href = '/admin.html';
          }, 500);
          return;
        }

        setSuccessMessage('Welcome back. Signed in successfully.');
        setIsLoading(false);

        storageService.setCurrentUser(result.user, true);
        sessionStorage.setItem('bh_role_selected_session', 'true');

        setTimeout(() => {
          onSuccess(result.user!);
          onClose();
        }, 650);
      }
    } catch (err: any) {
      setIsLoading(false);
      setErrorMsg(
        toFriendlyErrorMessage(err, 'Unable to complete your request right now. Please try again.')
      );
    }
  };

  const guestSavesCount = storageService.getGuestSavedIds().length;

  const headerTitle =
    authMode === 'forgot_password'
      ? 'Reset password'
      : authMode === 'signup'
      ? 'Create your account'
      : 'Welcome back';

  const headerSubtitle =
    authMode === 'forgot_password'
      ? 'We will email you a link to choose a new password.'
      : authMode === 'signup'
      ? 'Choose your account type to get started.'
      : actionContextText;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={headerTitle}
    >
      <div className="bg-white rounded-3xl w-full max-w-[440px] shadow-2xl overflow-hidden my-auto max-h-[90dvh] flex flex-col">
        {/* Clean Header */}
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4682B4] cursor-pointer"
              aria-label="Close sign in dialog"
            >
              <BalayInnLogo size={40} />
            </button>
            <div className="min-w-0">
              <h2 className="font-poppins font-bold text-xl text-[#1B365D] leading-tight">
                {headerTitle}
              </h2>
              <p className="text-sm text-slate-500 mt-1 leading-snug">{headerSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-[#1B365D] hover:bg-slate-100 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4682B4]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="px-6 pb-6 flex-1 min-h-0 overflow-y-auto space-y-5">
          {guestSavesCount > 0 && (
            <p className="text-xs text-[#1B365D] bg-[#EAF2F8] rounded-xl px-3.5 py-2.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#4682B4] shrink-0" />
              <span>
                Your <strong>{guestSavesCount} saved</strong>{' '}
                {guestSavesCount === 1 ? 'listing' : 'listings'} will sync when you sign in.
              </span>
            </p>
          )}

          {successMessage && (
            <div
              role="status"
              className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-900 flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {authMode === 'forgot_password' ? (
            /* Forgot Password */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#1B365D] mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={emailAd}
                    onChange={(e) => setEmailAd(e.target.value)}
                    className="w-full h-11 pl-10 pr-3.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15 transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-60 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending link...</span>
                  </>
                ) : (
                  <span>Send reset link</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setErrorMsg(null);
                  setSuccessMessage(null);
                }}
                className="w-full h-11 text-sm font-medium text-slate-600 hover:text-[#1B365D] rounded-xl hover:bg-slate-50 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to sign in</span>
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Clean Mode Switcher */}
              <div
                className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl gap-1"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signin'}
                  onClick={() => {
                    setAuthMode('signin');
                    setErrorMsg(null);
                    setSuccessMessage(null);
                  }}
                  className={`h-10 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    authMode === 'signin'
                      ? 'bg-white text-[#1B365D] shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signup'}
                  onClick={() => {
                    setAuthMode('signup');
                    setErrorMsg(null);
                    setSuccessMessage(null);
                  }}
                  className={`h-10 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    authMode === 'signup'
                      ? 'bg-white text-[#1B365D] shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Account Type Selector — ONLY shown during Create Account */}
                {authMode === 'signup' && (
                  <div>
                    <span className="block text-sm font-medium text-[#1B365D] mb-2">
                      I am joining as
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedRole('renter')}
                        className={`min-h-[68px] p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                          selectedRole === 'renter'
                            ? 'border-[#1B365D] bg-[#F4F8FB] ring-1 ring-[#1B365D]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <User
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            selectedRole === 'renter' ? 'text-[#1B365D]' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <span className="block text-sm font-semibold text-[#1B365D] leading-tight">
                            Renter
                          </span>
                          <span className="block text-xs text-slate-500 mt-0.5 leading-tight">
                            Find a room
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedRole('host')}
                        className={`min-h-[68px] p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                          selectedRole === 'host'
                            ? 'border-[#1B365D] bg-[#F4F8FB] ring-1 ring-[#1B365D]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <Building
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            selectedRole === 'host' ? 'text-[#1B365D]' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <span className="block text-sm font-semibold text-[#1B365D] leading-tight">
                            Host
                          </span>
                          <span className="block text-xs text-slate-500 mt-0.5 leading-tight">
                            List property
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {authMode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-[#1B365D] mb-1.5">
                        Full name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          required
                          placeholder="Juan Dela Cruz"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full h-11 pl-10 pr-3.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15 transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#1B365D] mb-1.5">
                        Mobile number
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="tel"
                          required
                          placeholder="0917 123 4567"
                          value={contactNo}
                          onChange={(e) => setContactNo(e.target.value)}
                          className="w-full h-11 pl-10 pr-3.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15 transition-colors"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-sm font-medium text-[#1B365D] mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={emailAd}
                      onChange={(e) => setEmailAd(e.target.value)}
                      className="w-full h-11 pl-10 pr-3.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-[#1B365D]">
                      Password
                    </label>
                    {authMode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('forgot_password');
                          setErrorMsg(null);
                          setSuccessMessage(null);
                          setPassword('');
                        }}
                        className="text-xs font-medium text-[#4682B4] hover:text-[#1B365D] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={authMode === 'signup' ? 6 : undefined}
                      autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                      placeholder={authMode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-11 pl-10 pr-11 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Host Identity Verification Notice (Mobile App Only) */}
                {authMode === 'signup' && selectedRole === 'host' && (
                  <div className="pt-4 mt-2 border-t border-slate-200">
                    <div className="p-3.5 bg-[#EAF2F8]/80 border border-[#CFDEEA] rounded-xl flex items-start gap-2.5">
                      <Smartphone className="w-4 h-4 text-[#1B365D] shrink-0 mt-0.5" />
                      <div className="text-xs text-[#1B365D] leading-relaxed">
                        <span className="font-semibold block">Verify your ID on the Balay-Inn mobile app</span>
                        <span className="text-[#4A6B82]">
                          After creating your account, log in to the Balay-Inn mobile app to scan your government ID and complete host verification.
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Primary Submit CTA */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 bg-[#1B365D] hover:bg-[#132846] active:scale-[0.99] disabled:opacity-60 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer mt-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {authMode === 'signup' ? 'Creating account...' : 'Signing in...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {authMode === 'signup'
                          ? selectedRole === 'host'
                            ? 'Create Host Account'
                            : 'Create Renter Account'
                          : 'Sign In'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {authMode === 'signin' && (
                  <p className="text-xs text-slate-400 text-center">
                    Your account role is detected automatically.
                  </p>
                )}
              </form>

              {/* Secondary OAuth Option */}
              <div className="space-y-3">
                <div className="relative flex items-center">
                  <div className="grow border-t border-slate-200" />
                  <span className="shrink mx-3 text-xs text-slate-400">or</span>
                  <div className="grow border-t border-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isLoading}
                  className="w-full h-11 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl font-medium text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.36 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12s.45 3.84 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </div>
            </div>
          )}

          {/* Quiet Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <span>Visayas · Philippines</span>
            <a
              href="/admin.html"
              className="text-slate-500 hover:text-[#1B365D] transition-colors whitespace-nowrap"
            >
              Admin portal
            </a>
          </div>
        </div>
      </div>

      {isFallbackModalOpen && (
        <HostAdminRequestModal
          isOpen={isFallbackModalOpen}
          onClose={() => setIsFallbackModalOpen(false)}
          currentUser={{
            id: 'unverified-host-applicant',
            name: name || 'Prospective Host',
            email: emailAd || '',
            phone: contactNo || '',
            role: 'host',
            isHost: true,
            savedListingIds: [],
            createdAt: new Date().toISOString(),
            privacyPreferences: {
              sharePhoneWithHost: true,
              allowLocationTracking: true,
            },
          }}
          initialTitle=""
        />
      )}
    </div>
  );
};
