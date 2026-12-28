import React, { useState } from 'react';
import {
  Building,
  User,
  X,
  ArrowRight,
  Phone,
  Mail,
  Lock,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  Eye,
  EyeOff,
  ChevronLeft,
} from 'lucide-react';
import { BalayInnLogo } from './icons/BalayInnLogo';
import { UserProfile, UserRole } from '../types';
import { storageService } from '../services/storage';
import {
  signUpWithSupabaseAuth,
  signInWithSupabaseAuth,
  signInWithGoogleOAuth,
  resetUserPassword,
} from '../services/userService';
import { toFriendlyErrorMessage } from '../utils/friendlyError';
import { formatCapitalizedName } from '../utils/nameFormatter';

interface Props {
  isOpen: boolean;
  currentRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onPersonalizedSignIn?: (user: UserProfile) => void;
  onClose?: () => void;
  canDismiss?: boolean;
  noticeMessage?: string | null;
}

export const RolePromptSplash: React.FC<Props> = ({
  isOpen,
  currentRole,
  onSelectRole,
  onPersonalizedSignIn,
  onClose,
  canDismiss = true,
  noticeMessage = null,
}) => {
  const [selectedRole, setSelectedRole] = useState<'renter' | 'host'>(
    currentRole === 'host' ? 'host' : 'renter'
  );

  const rememberedEmail =
    typeof window !== 'undefined' ? localStorage.getItem('balayinn_remembered_email') || '' : '';
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot_password'>('signin');

  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(rememberedEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Feedback states
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleThirdPartySignIn = async () => {
    setIsLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      sessionStorage.setItem('selectedRole', selectedRole);
      await signInWithGoogleOAuth(selectedRole);
    } catch (err: any) {
      setIsLoading(false);
      setError(
        toFriendlyErrorMessage(
          err,
          'Google sign-in is unavailable right now. Please use email and password.'
        )
      );
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await resetUserPassword({ email_ad: email.trim().toLowerCase() });
      setIsLoading(false);
      if (res.success) {
        setSuccessMsg(
          'Password reset link sent. Please check your email inbox to set a new password.'
        );
      } else {
        setError(toFriendlyErrorMessage(res.error, 'Could not send reset link. Please try again.'));
      }
    } catch (err: any) {
      setIsLoading(false);
      setError(toFriendlyErrorMessage(err, 'Could not send reset link. Please try again.'));
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await signInWithSupabaseAuth({
        email_ad: email.trim().toLowerCase(),
        password,
        selectedRole,
      });

      if (!result.success || !result.user) {
        setError(
          toFriendlyErrorMessage(
            result.error,
            'Failed to sign in. Please verify your email and password.'
          )
        );
        setIsLoading(false);
        return;
      }

      if (result.user.role === 'admin') {
        const adminUser: UserProfile = { ...result.user, role: 'admin', isHost: false };
        try {
          localStorage.setItem('balayinn_remembered_email', email.trim().toLowerCase());
          localStorage.setItem('balayinn_current_user', JSON.stringify(adminUser));
        } catch {}
        sessionStorage.setItem('bh_admin_auth', 'true');
        sessionStorage.setItem('bh_role_selected_session', 'true');
        storageService.setCurrentUser(adminUser, true);
        setSuccessMsg('Admin verified. Opening verification desk...');
        setIsLoading(false);
        setTimeout(() => {
          window.location.href = '/admin.html';
        }, 500);
        return;
      }

      const resolvedRole: UserRole = result.user.role === 'host' ? 'host' : 'renter';
      const finalUser: UserProfile = {
        ...result.user,
        role: resolvedRole,
        isHost: resolvedRole === 'host',
      };

      try {
        localStorage.setItem('balayinn_remembered_email', email.trim().toLowerCase());
        localStorage.setItem('balayinn_current_user', JSON.stringify(finalUser));
      } catch {}

      setSuccessMsg(`Welcome back, ${finalUser.name}.`);
      setIsLoading(false);

      sessionStorage.setItem('bh_role_selected_session', 'true');
      sessionStorage.setItem('selectedRole', resolvedRole);
      storageService.setCurrentUser(finalUser, true);

      setTimeout(() => {
        if (onPersonalizedSignIn) {
          onPersonalizedSignIn(finalUser);
        } else {
          onSelectRole(finalUser.role);
        }
        if (onClose) onClose();
      }, 450);
    } catch (err: any) {
      setIsLoading(false);
      setError(toFriendlyErrorMessage(err, 'Login failed. Please verify your credentials.'));
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!name.trim()) {
      setError(
        `Please enter your ${selectedRole === 'host' ? 'host or property' : 'full'} name.`
      );
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setError('Please enter a valid mobile number (at least 7 digits).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const email_ad = email.trim().toLowerCase();
    setIsLoading(true);

    try {
      const capitalizedFullName = formatCapitalizedName(name.trim());
      const result = await signUpWithSupabaseAuth({
        name: capitalizedFullName,
        contact_no: phone.trim(),
        email_ad,
        password,
        role: selectedRole,
      });

      if (result.needsEmailConfirmation) {
        setSuccessMsg(
          result.error || 'Account created. Please confirm your email address, then sign in.'
        );
        setIsLoading(false);
        setAuthMode('signin');
        return;
      }

      if (!result.success || !result.user) {
        setError(
          toFriendlyErrorMessage(
            result.error,
            'Failed to create account. Please check your details and try again.'
          )
        );
        setIsLoading(false);
        return;
      }

      const finalUser: UserProfile = {
        ...result.user,
        name: capitalizedFullName,
        role: selectedRole,
        isHost: selectedRole === 'host',
      };

      try {
        localStorage.setItem('balayinn_remembered_email', email_ad);
        localStorage.setItem('balayinn_current_user', JSON.stringify(finalUser));
      } catch {}

      setSuccessMsg('Account created. Welcome to Balay-Inn.');
      setIsLoading(false);

      sessionStorage.setItem('bh_role_selected_session', 'true');
      sessionStorage.setItem('selectedRole', selectedRole);
      storageService.setCurrentUser(finalUser, true);

      setTimeout(() => {
        if (onPersonalizedSignIn) {
          onPersonalizedSignIn(finalUser);
        } else {
          onSelectRole(selectedRole);
        }
        if (onClose) onClose();
      }, 450);
    } catch (err: any) {
      setIsLoading(false);
      setError(toFriendlyErrorMessage(err, 'Error during registration. Please try again.'));
    }
  };

  const handleContinueGuest = () => {
    sessionStorage.setItem('bh_role_selected_session', 'true');
    sessionStorage.setItem('bh_platform_started', 'true');
    sessionStorage.setItem('selectedRole', 'guest');
    const guestUser = storageService.switchDemoRole('guest');
    if (onClose) onClose();
    if (onPersonalizedSignIn) {
      onPersonalizedSignIn(guestUser);
    } else {
      onSelectRole('guest');
    }
  };

  const heading =
    authMode === 'forgot_password'
      ? 'Reset password'
      : authMode === 'signup'
      ? 'Create your account'
      : 'Welcome back';

  const subtitle =
    authMode === 'forgot_password'
      ? 'Enter your email and we will send a reset link.'
      : authMode === 'signup'
      ? 'Join Balay-Inn as a renter or property host.'
      : 'Sign in to access saved homes, messages, and viewings.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div className="w-full max-w-[440px] md:max-w-[780px] bg-white rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] grid grid-cols-1 md:grid-cols-12 items-stretch">
        {/* Left Visual Column (Desktop) */}
        <div className="hidden md:flex md:col-span-5 relative overflow-hidden bg-[#1B365D] flex-col justify-between p-7 text-white">
          <img
            src="/src/assets/images/balay_inn_hero_1790570252307.jpg"
            alt="Verified boarding house residence in Visayas"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0F2340]/92 via-[#1B365D]/55 to-[#1B365D]/40"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center gap-2.5">
            <BalayInnLogo size={36} />
            <span className="font-poppins font-bold text-lg tracking-tight text-white">
              Balay-Inn
            </span>
          </div>

          <div className="relative z-10 space-y-2">
            <h2 className="font-poppins font-bold text-2xl leading-tight text-white">
              Find verified homes across Visayas
            </h2>
            <p className="text-sm text-sky-100/90 leading-relaxed">
              Browse boarding houses, apartments, studios, and bedspaces with real-time availability.
            </p>
            <p className="text-xs text-sky-200/80 pt-3">
              Cebu · Bohol · Iloilo · Leyte · Negros
            </p>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="md:col-span-7 flex flex-col overflow-y-auto max-h-[92vh]">
          <div className="p-6 sm:p-8 flex-1 flex flex-col justify-center space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="md:hidden shrink-0">
                  <BalayInnLogo size={38} />
                </div>
                <div className="min-w-0">
                  <h1 className="font-poppins font-bold text-xl sm:text-2xl text-[#1B365D] leading-tight">
                    {heading}
                  </h1>
                  <p className="text-sm text-slate-500 mt-1 leading-snug">{subtitle}</p>
                </div>
              </div>

              {canDismiss && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-[#1B365D] hover:bg-slate-100 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4682B4]"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {noticeMessage && !successMsg && !error && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[#EAF2F8] border border-[#CFDEEA] text-sm text-[#1B365D] flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[#4682B4] shrink-0 mt-0.5" />
                <span>{noticeMessage}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-start gap-2.5"
              >
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {authMode === 'forgot_password' ? (
              <form onSubmit={handleForgotPassword} className="space-y-4">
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
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 pl-10 pr-3.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15"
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
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="w-full h-11 text-sm font-medium text-slate-600 hover:text-[#1B365D] rounded-xl hover:bg-slate-50 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back to sign in</span>
                </button>
              </form>
            ) : (
              <>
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
                      setError(null);
                      setSuccessMsg(null);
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
                      setError(null);
                      setSuccessMsg(null);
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

                {authMode === 'signin' ? (
                  <form onSubmit={handleSignIn} className="space-y-4">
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
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full h-11 pl-10 pr-3.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-medium text-[#1B365D]">Password</label>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('forgot_password');
                            setError(null);
                            setSuccessMsg(null);
                            setPassword('');
                          }}
                          className="text-xs font-medium text-[#4682B4] hover:text-[#1B365D] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          placeholder="Enter password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full h-11 pl-10 pr-11 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-12 bg-[#1B365D] hover:bg-[#132846] active:scale-[0.99] disabled:opacity-60 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <p className="text-xs text-slate-400 text-center">
                      Your account role is detected automatically.
                    </p>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-4">
                    {/* Account Type Selector — ONLY on Create Account */}
                    <div>
                      <span className="block text-sm font-medium text-[#1B365D] mb-2">
                        I am joining as
                      </span>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRole('renter');
                            setError(null);
                          }}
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
                          onClick={() => {
                            setSelectedRole('host');
                            setError(null);
                          }}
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-[#1B365D] mb-1.5">
                          {selectedRole === 'host' ? 'Host or property name' : 'Full name'}
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            required
                            placeholder={
                              selectedRole === 'host' ? 'Carlos Mendoza' : 'Maria Santos'
                            }
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full h-11 pl-10 pr-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15"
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
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full h-11 pl-10 pr-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15"
                          />
                        </div>
                      </div>
                    </div>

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
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full h-11 pl-10 pr-3.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#1B365D] mb-1.5">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          placeholder="At least 6 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full h-11 pl-10 pr-11 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#4682B4] focus:ring-2 focus:ring-[#4682B4]/15"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-12 bg-[#1B365D] hover:bg-[#132846] active:scale-[0.99] disabled:opacity-60 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Creating account...</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {selectedRole === 'host'
                              ? 'Create Host Account'
                              : 'Create Renter Account'}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                )}

                {/* Secondary Actions */}
                <div className="space-y-3">
                  <div className="relative flex items-center">
                    <div className="grow border-t border-slate-200" />
                    <span className="shrink mx-3 text-xs text-slate-400">or</span>
                    <div className="grow border-t border-slate-200" />
                  </div>

                  <button
                    type="button"
                    onClick={handleThirdPartySignIn}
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

                  <button
                    type="button"
                    onClick={handleContinueGuest}
                    className="w-full h-10 text-sm font-medium text-slate-500 hover:text-[#1B365D] rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Continue as guest
                  </button>
                </div>
              </>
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
      </div>
    </div>
  );
};
