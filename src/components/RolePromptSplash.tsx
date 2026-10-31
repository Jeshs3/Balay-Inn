import React, { useState } from 'react';
import { 
  Building, Search, User, X, ArrowRight, 
  Sparkles, Phone, Shield, Mail, Lock, Loader2, CheckCircle2, ShieldAlert,
  LogIn, UserPlus
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { storageService } from '../services/storage';
import { 
  signUpWithSupabaseAuth, 
  signInWithSupabaseAuth,
  signInWithGoogleOAuth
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
}

export const RolePromptSplash: React.FC<Props> = ({
  isOpen,
  currentRole,
  onSelectRole,
  onPersonalizedSignIn,
  onClose,
  canDismiss = true,
}) => {
  // Active Persona: 'renter' or 'host' (guaranteed accounts; guest is unauthenticated exploration)
  const [activePersona, setActivePersona] = useState<'renter' | 'host'>(
    currentRole === 'host' ? 'host' : 'renter'
  );

  // Authentication mode: 'signin' (log in) vs 'signup' (register new)
  const rememberedEmail = typeof window !== 'undefined' ? (localStorage.getItem('balayinn_remembered_email') || '') : '';
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(rememberedEmail ? 'signin' : 'signup');

  // Form states mapped to public.users
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(rememberedEmail);
  const [password, setPassword] = useState('');

  // Status & feedback
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Third Party Google Sign-In
  const handleThirdPartySignIn = async (roleToUse: UserRole) => {
    setIsLoading(true);
    setLoadingMsg(`Connecting Google Sign-In as ${roleToUse.toUpperCase()}...`);
    setError(null);

    try {
      sessionStorage.setItem("selectedRole", roleToUse);
      await signInWithGoogleOAuth(roleToUse);
    } catch (err: any) {
      setIsLoading(false);
      setLoadingMsg(null);
      setError(`Google sign-in error: ${err.message || 'OAuth redirect failed'}`);
    }
  };

  // Direct Sign In with Email & Password
  const handleSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }

    const targetRole: UserRole = activePersona;

    setError(null);
    setIsLoading(true);
    setLoadingMsg(`Signing in as ${targetRole === 'host' ? 'Host' : 'Renter'}...`);

    try {
      const result = await signInWithSupabaseAuth({
        email_ad: email.trim().toLowerCase(),
        password: password.trim(),
        selectedRole: targetRole,
      });

      if (!result.success || !result.user) {
        setError(toFriendlyErrorMessage(result.error, 'Failed to sign in. Please verify your email and password, or register a new account.'));
        setIsLoading(false);
        setLoadingMsg(null);
        return;
      }

      // Check if user authenticated with Admin credentials
      if (result.user.role === 'admin') {
        const adminUser: UserProfile = {
          ...result.user,
          role: 'admin',
          isHost: false,
        };
        try {
          localStorage.setItem('balayinn_remembered_email', email.trim().toLowerCase());
          localStorage.setItem('balayinn_current_user', JSON.stringify(adminUser));
        } catch {}

        sessionStorage.setItem('bh_admin_auth', 'true');
        sessionStorage.setItem('bh_role_selected_session', 'true');
        storageService.setCurrentUser(adminUser);

        setSuccessMsg(`Municipal Admin verified! Redirecting to City Verification Desk...`);
        setIsLoading(false);
        setLoadingMsg(null);

        setTimeout(() => {
          window.location.href = '/admin.html';
        }, 600);
        return;
      }

      // Enforce the selected role and prevent reverting to guest
      const finalUser: UserProfile = {
        ...result.user,
        role: targetRole,
        isHost: targetRole === 'host',
      };

      // Remember email for future one-click login
      try {
        localStorage.setItem('balayinn_remembered_email', email.trim().toLowerCase());
        localStorage.setItem('balayinn_current_user', JSON.stringify(finalUser));
      } catch {}

      setSuccessMsg(`Welcome back, ${finalUser.name}! Signed in as ${targetRole === 'host' ? 'Host' : 'Renter'}.`);
      setIsLoading(false);
      setLoadingMsg(null);

      sessionStorage.setItem('bh_role_selected_session', 'true');
      sessionStorage.setItem('selectedRole', targetRole);
      storageService.setCurrentUser(finalUser);

      setTimeout(() => {
        if (onPersonalizedSignIn) {
          onPersonalizedSignIn(finalUser);
        } else {
          onSelectRole(finalUser.role);
        }
        if (onClose) onClose();
      }, 500);
    } catch (err: any) {
      setIsLoading(false);
      setLoadingMsg(null);
      setError(err.message || 'Login failed. Please verify your credentials.');
    }
  };

  // Submit Registration (Renter or Host) -> public.users & local persistence
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(`Please enter your ${activePersona === 'host' ? 'host or boarding house' : 'full'} name.`);
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setError('Please provide a valid contact number (at least 7 digits).');
      return;
    }
    if (!password.trim() || password.trim().length < 6) {
      setError('Please choose a password with at least 6 characters.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    const email_ad = email.trim().toLowerCase();
    const targetRole: UserRole = activePersona;

    setError(null);
    setIsLoading(true);
    setLoadingMsg(`Registering new ${targetRole === 'host' ? 'Host' : 'Renter'} account...`);

    try {
      const capitalizedFullName = formatCapitalizedName(name.trim());
      const result = await signUpWithSupabaseAuth({
        name: capitalizedFullName,
        contact_no: phone.trim(),
        email_ad,
        password: password.trim(),
        role: targetRole,
      });

      if (!result.success || !result.user) {
        setError(toFriendlyErrorMessage(result.error, 'Failed to complete registration. Please check your details and try again.'));
        setIsLoading(false);
        setLoadingMsg(null);
        return;
      }

      const finalUser: UserProfile = {
        ...result.user,
        name: capitalizedFullName,
        role: targetRole,
        isHost: targetRole === 'host',
      };

      try {
        localStorage.setItem('balayinn_remembered_email', email_ad);
        localStorage.setItem('balayinn_current_user', JSON.stringify(finalUser));
      } catch {}

      setSuccessMsg(`Account created successfully as ${targetRole === 'host' ? 'Host' : 'Renter'}!`);
      setIsLoading(false);
      setLoadingMsg(null);

      sessionStorage.setItem('bh_role_selected_session', 'true');
      sessionStorage.setItem('selectedRole', targetRole);
      storageService.setCurrentUser(finalUser);

      setTimeout(() => {
        if (onPersonalizedSignIn) {
          onPersonalizedSignIn(finalUser);
        } else {
          onSelectRole(targetRole);
        }
        if (onClose) onClose();
      }, 500);
    } catch (err: any) {
      setIsLoading(false);
      setLoadingMsg(null);
      setError(err.message || 'Error during registration.');
    }
  };

  // Continue as Guest (Unauthenticated exploration without creating or modifying user record)
  const handleContinueGuest = () => {
    sessionStorage.setItem('bh_role_selected_session', 'true');
    sessionStorage.setItem('selectedRole', 'guest');
    const guestUser = storageService.switchDemoRole('guest');
    
    if (onPersonalizedSignIn) {
      onPersonalizedSignIn(guestUser);
    } else {
      onSelectRole('guest');
    }
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#CFDEEA] overflow-hidden flex flex-col my-auto max-h-[92vh]">
        
        {/* Top Header with Balay-INN Branding - Clickable BH logo exits */}
        <div className="px-5 pt-3.5 pb-2.5 flex items-center justify-between border-b border-slate-100 bg-[#F6F9FB]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-[#1B365D] hover:bg-[#132846] text-white flex items-center justify-center font-black text-xs shadow-xs border border-[#5B9BD5]/40 hover:scale-105 transition-transform cursor-pointer"
              title="Click BH logo to return"
            >
              BH
            </button>
            <div>
              <span className="font-extrabold text-sm text-[#1B365D] tracking-tight">Balay-INN</span>
              <span className="ml-1.5 text-[9px] bg-[#EAF2F8] text-[#4682B4] font-bold px-1.5 py-0.2 rounded-full border border-[#CFDEEA]">
                VISAYAS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href="/admin.html"
              className="p-1.5 rounded-xl text-slate-400 hover:text-purple-700 hover:bg-purple-50 transition-colors"
              title="Municipal Regulatory & Verification Desk (Authorized Officials)"
              aria-label="Municipal Regulatory & Verification Desk"
            >
              <ShieldAlert size={15} className="text-purple-600" />
            </a>
          </div>
        </div>

        {/* Hero image banner */}
        <div className="relative aspect-16/6 w-full overflow-hidden bg-slate-900 shrink-0">
          <img
            src="/src/assets/images/balay_inn_hero_1790570252307.jpg"
            alt="Balay-Inn Boarding House"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-4 text-white">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-sky-400 mb-1">
              <Sparkles size={12} />
              <span>Verified Visayas Boarding Houses</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold leading-tight font-poppins">
              {authMode === 'signin' 
                ? (activePersona === 'host' ? 'Host Portal Log In' : 'Renter Account Log In')
                : (activePersona === 'host' ? 'Register Landlord Account' : 'Create Renter Account')
              }
            </h2>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          
          {/* Loading status banner */}
          {isLoading && (
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-semibold flex items-center gap-2 animate-in fade-in">
              <Loader2 size={15} className="animate-spin text-sky-600" />
              <span>{loadingMsg || 'Authenticating...'}</span>
            </div>
          )}

          {/* Success status banner */}
          {successMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Error status banner */}
          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-start gap-2 animate-in fade-in">
              <ShieldAlert size={15} className="text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Mode Switcher Tabs: Log In vs Register New */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 font-poppins ${
                authMode === 'signin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LogIn size={13} />
              <span>Log In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 font-poppins ${
                authMode === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <UserPlus size={13} />
              <span>Register New</span>
            </button>
          </div>

          {/* Account Role Selector: Renter vs Host / Landlord */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5 font-poppins uppercase tracking-wider">
              Account Role
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActivePersona('renter');
                  setError(null);
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  activePersona === 'renter'
                    ? 'border-sky-500 bg-sky-50/50 ring-2 ring-sky-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <User size={18} className={activePersona === 'renter' ? 'text-sky-600' : 'text-slate-400'} />
                  {activePersona === 'renter' && (
                    <span className="text-[10px] bg-sky-600 text-white font-bold px-2 py-0.5 rounded-full">
                      Selected
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 font-poppins">Renter</p>
                  <p className="text-[11px] text-slate-500 leading-tight mt-0.5">Find &amp; inquire rooms</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePersona('host');
                  setError(null);
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  activePersona === 'host'
                    ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Building size={18} className={activePersona === 'host' ? 'text-blue-600' : 'text-slate-400'} />
                  {activePersona === 'host' && (
                    <span className="text-[10px] bg-blue-600 text-white font-bold px-2 py-0.5 rounded-full">
                      Selected
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 font-poppins">Host / Landlord</p>
                  <p className="text-[11px] text-slate-500 leading-tight mt-0.5">Post &amp; manage listings</p>
                </div>
              </button>
            </div>
          </div>

          {/* Google Sign In Button */}
          <button
            type="button"
            onClick={() => handleThirdPartySignIn(activePersona)}
            disabled={isLoading}
            className="w-full py-2 px-3 bg-white hover:bg-sky-50/50 text-slate-700 border border-slate-200 hover:border-[#4682B4]/40 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition shadow-2xs cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.36 24 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12s.45 3.84 1.25 5.42l4.03-3.15z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
            </svg>
            <span>Continue with Google as {activePersona === 'host' ? 'Host' : 'Renter'}</span>
          </button>

          <div className="relative flex py-0.5 items-center">
            <div className="grow border-t border-slate-200"></div>
            <span className="shrink mx-2 text-[9px] text-slate-400 uppercase font-semibold">
              {authMode === 'signin' ? 'Or log in with email' : 'Or register with email & phone'}
            </span>
            <div className="grow border-t border-slate-200"></div>
          </div>

          {/* MAIN FORM: LOG IN OR REGISTER */}
          {authMode === 'signin' ? (
            /* --- LOG IN FORM --- */
            <form onSubmit={handleSignIn} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Email Address *</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder={activePersona === 'host' ? 'e.g. host@example.ph' : 'e.g. renter@example.ph'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs p-2 pl-7.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                  />
                  <Mail size={13} className="text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Password *</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-xs p-2 pl-7.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                  />
                  <Lock size={13} className="text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition shadow-xs cursor-pointer mt-2 font-poppins"
              >
                <LogIn size={14} className="text-sky-300" />
                <span>
                  {isLoading ? 'Signing In...' : `Log In as ${activePersona === 'host' ? 'Host' : 'Renter'}`}
                </span>
                <ArrowRight size={14} className="text-sky-300" />
              </button>
            </form>
          ) : (
            /* --- REGISTER FORM --- */
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 font-poppins">
                  {activePersona === 'host' ? 'Host or Boarding House Name *' : 'Your Full Name *'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder={activePersona === 'host' ? 'e.g. Carlos Mendoza / Pajac Haven' : 'e.g. Maria Santos'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs p-2.5 pl-8 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-sky-500 focus:bg-white"
                  />
                  <User size={14} className="text-slate-400 absolute left-2.5 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 font-poppins">Mobile Contact Number *</label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 0917 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full text-xs p-2.5 pl-8 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-sky-500 focus:bg-white"
                  />
                  <Phone size={14} className="text-slate-400 absolute left-2.5 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 font-poppins">Email Address *</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder={activePersona === 'host' ? 'e.g. host@example.ph' : 'e.g. renter@example.ph'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs p-2.5 pl-8 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-sky-500 focus:bg-white"
                  />
                  <Mail size={14} className="text-slate-400 absolute left-2.5 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 font-poppins">Password (Minimum 6 characters) *</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-xs p-2.5 pl-8 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-sky-500 focus:bg-white"
                  />
                  <Lock size={14} className="text-slate-400 absolute left-2.5 top-3" />
                </div>
              </div>

              {/* REGISTER BUTTON */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition shadow-xs cursor-pointer mt-2 font-poppins"
              >
                <UserPlus size={14} className="text-sky-300" />
                <span>
                  {isLoading ? 'Creating Account...' : `Register as ${activePersona === 'host' ? 'Host & Enter' : 'Renter & Start'}`}
                </span>
                <ArrowRight size={14} className="text-sky-300" />
              </button>
            </form>
          )}

          {/* GUEST EXPLORER OPTION */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleContinueGuest}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-800 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Search size={13} className="text-slate-500" />
              <span>Explore as Guest without logging in</span>
            </button>
          </div>
        </div>

        {/* Security and privacy footer */}
        <div className="px-5 py-2.5 bg-[#F6F9FB] border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 shrink-0">
          <div className="flex items-center gap-1">
            <Shield size={11} className="text-[#4682B4]" />
            <span>Official Student &amp; Boarding House Verification Network</span>
          </div>
          <span>Visayas · Philippines</span>
        </div>
      </div>
    </div>
  );
};
