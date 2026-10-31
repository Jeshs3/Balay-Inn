import React, { useState } from 'react';
import { 
  CheckCircle, ShieldCheck, ArrowRight, User, Phone, 
  Mail, Lock, Loader2, Sparkles, Building, ShieldAlert, CheckCircle2,
  Upload, FileCheck, Camera, FileText
} from 'lucide-react';
import { storageService } from '../services/storage';
import { 
  signUpWithSupabaseAuth, 
  signInWithSupabaseAuth, 
  signInWithGoogleOAuth, 
  updateUserContactNumber,
  resetUserPassword
} from '../services/userService';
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
  actionContextText = 'Sign in to contact host, schedule a viewing, or rent a room',
  defaultRole = 'renter',
}) => {
  const rememberedEmail = typeof window !== 'undefined' ? (localStorage.getItem('balayinn_remembered_email') || '') : '';
  const [authMode, setAuthMode] = useState<'signup' | 'signin' | 'forgot_password'>(rememberedEmail ? 'signin' : 'signup');
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);

  // Form Fields mapped to public.users
  const [name, setName] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [emailAd, setEmailAd] = useState(rememberedEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Host Identity Verification Fields (Required for Landlords)
  const [hostIdType, setHostIdType] = useState('Philippine National ID (PhilSys)');
  const [hostIdNumber, setHostIdNumber] = useState('');
  const [hostIdName, setHostIdName] = useState('');
  const [hostIdPhoto, setHostIdPhoto] = useState<string | null>(null);
  const [isFallbackModalOpen, setIsFallbackModalOpen] = useState(false);

  // Contact number completion step (for OAuth or missing phone)
  const [needsContactNoStep, setNeedsContactNoStep] = useState(false);
  const [pendingUser, setPendingUser] = useState<UserProfile | null>(null);

  // Status & Feedback
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleIdPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        if (loadEvt.target?.result) {
          setHostIdPhoto(loadEvt.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle Third-Party Google Sign-In
  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setStatusMessage('Redirecting to Google...');
    setIsLoading(true);

    try {
      // Temporarily store selected role in sessionStorage before redirect
      sessionStorage.setItem("selectedRole", selectedRole);
      await signInWithGoogleOAuth(selectedRole);
    } catch (err: any) {
      setIsLoading(false);
      setStatusMessage(null);
      setErrorMsg('Could not complete Google sign-in. Please try again or use email sign-in.');
    }
  };

  // Handle Form Submission (Sign-Up vs Sign-In)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMessage(null);

    // Validation
    if (!emailAd.trim() || !emailAd.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    // Handle Forgot Password submission
    if (authMode === 'forgot_password') {
      if (!password || password.trim().length < 6) {
        setErrorMsg('Please enter a new password (at least 6 characters).');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match. Please re-enter your new password.');
        return;
      }

      setIsLoading(true);
      setStatusMessage('Updating password...');

      try {
        const res = await resetUserPassword({
          email_ad: emailAd.trim().toLowerCase(),
          newPassword: password.trim(),
        });

        setIsLoading(false);
        setStatusMessage(null);

        if (res.success) {
          setSuccessMessage('Password reset successfully! You can now sign in with your new password.');
          setPassword('');
          setConfirmPassword('');
          setTimeout(() => {
            setAuthMode('signin');
            setSuccessMessage(null);
          }, 1500);
        } else {
          setErrorMsg(toFriendlyErrorMessage(res.error, 'Failed to reset password. Please try again.'));
        }
      } catch (err: any) {
        setIsLoading(false);
        setStatusMessage(null);
        setErrorMsg(toFriendlyErrorMessage(err, 'An error occurred during password reset. Please try again.'));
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
      if (selectedRole === 'host') {
        if (!hostIdPhoto) {
          setErrorMsg('Host verification requires uploading a clear photo of your valid government ID. If you do not have an ID on hand, please click the "No Valid ID? Email Request" fallback below.');
          return;
        }
        const cleanHostIdName = (hostIdName || name).trim().toLowerCase();
        const cleanAccountName = name.trim().toLowerCase();
        if (cleanHostIdName !== cleanAccountName) {
          setErrorMsg(`The legal name on your ID ("${formatCapitalizedName(hostIdName) || 'empty'}") must match your registered account Full Name ("${formatCapitalizedName(name)}").`);
          return;
        }
      }
    }

    setIsLoading(true);
    setStatusMessage('Creating your account...');

    try {
      if (authMode === 'signup') {
        const capitalizedFullName = formatCapitalizedName(name.trim());
        const result = await signUpWithSupabaseAuth({
          name: capitalizedFullName,
          contact_no: contactNo.trim(),
          email_ad: emailAd.trim().toLowerCase(),
          password: password.trim() || undefined,
          role: selectedRole,
        });

        if (!result.success || !result.user) {
          setErrorMsg(toFriendlyErrorMessage(result.error, 'Failed to create account. Please check your details and try again.'));
          setIsLoading(false);
          setStatusMessage(null);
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
            isHostVerified: true,
            hostIdDocumentType: hostIdType,
            hostIdDocumentUrl: hostIdPhoto || undefined,
            hostIdNameMatch: true,
          };
        }

        // Show Success state
        setSuccessMessage('Account created successfully! Welcome to Balay-Inn.');
        setIsLoading(false);
        setStatusMessage(null);

        // Update active user in storage adapter
        try {
          localStorage.setItem('balayinn_remembered_email', emailAd.trim().toLowerCase());
        } catch {}
        storageService.setCurrentUser(finalUser);
        sessionStorage.setItem('bh_role_selected_session', 'true');

        setTimeout(() => {
          onSuccess(finalUser);
          onClose();
        }, 800);
      } else {
        const result = await signInWithSupabaseAuth({
          email_ad: emailAd.trim().toLowerCase(),
          password: password.trim() || undefined,
          selectedRole,
        });

        if (!result.success || !result.user) {
          setErrorMsg(toFriendlyErrorMessage(result.error, 'Failed to sign in. Please check your email and password, or create an account.'));
          setIsLoading(false);
          setStatusMessage(null);
          return;
        }

        try {
          localStorage.setItem('balayinn_remembered_email', emailAd.trim().toLowerCase());
        } catch {}

        // Check if user authenticated with Admin credentials
        if (result.user.role === 'admin') {
          sessionStorage.setItem('bh_admin_auth', 'true');
          sessionStorage.setItem('bh_role_selected_session', 'true');
          storageService.setCurrentUser(result.user);

          setSuccessMessage('Municipal Admin verified! Redirecting to City Verification Desk...');
          setIsLoading(false);
          setStatusMessage(null);

          setTimeout(() => {
            window.location.href = '/admin.html';
          }, 600);
          return;
        }

        if (result.needsContactNo) {
          // If contact_no is missing, show profile completion step
          setPendingUser(result.user);
          setNeedsContactNoStep(true);
          setIsLoading(false);
          setStatusMessage(null);
          return;
        }

        setSuccessMessage('Welcome back! Signed in successfully.');
        setIsLoading(false);
        setStatusMessage(null);

        storageService.setCurrentUser(result.user);
        sessionStorage.setItem('bh_role_selected_session', 'true');

        setTimeout(() => {
          onSuccess(result.user!);
          onClose();
        }, 800);
      }
    } catch (err: any) {
      setIsLoading(false);
      setStatusMessage(null);
      setErrorMsg(toFriendlyErrorMessage(err, 'Unable to complete your request right now. Please try again.'));
    }
  };

  // Handle Profile Completion Step for missing contact number
  const handleSaveContactNoStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactNo.trim() || contactNo.trim().length < 7) {
      setErrorMsg('Please enter a valid contact number (at least 7 digits).');
      return;
    }

    if (!pendingUser?.email) return;

    setIsLoading(true);
    setStatusMessage('Saving your contact number...');
    setErrorMsg(null);

    const res = await updateUserContactNumber(pendingUser.email, contactNo.trim());
    if (!res.success) {
      setIsLoading(false);
      setStatusMessage(null);
      setErrorMsg(toFriendlyErrorMessage(res.error, 'Could not save your contact number. Please check your connection and try again.'));
      return;
    }

    const updatedUser: UserProfile = {
      ...pendingUser,
      name: formatCapitalizedName(pendingUser.name),
      phone: contactNo.trim(),
      isPhoneVerified: true,
    };

    setSuccessMessage('Contact number saved successfully!');
    setIsLoading(false);
    setStatusMessage(null);

    storageService.setCurrentUser(updatedUser);
    sessionStorage.setItem('bh_role_selected_session', 'true');

    setTimeout(() => {
      onSuccess(updatedUser);
      onClose();
    }, 700);
  };

  const guestSavesCount = storageService.getGuestSavedIds().length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#CFDEEA] animate-in zoom-in-95 duration-200 overflow-hidden">
        
        {/* Modal Top Header with Clickable BH Logo (No X button, clicking BH exits) */}
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (needsContactNoStep && pendingUser) {
                  storageService.setCurrentUser(pendingUser);
                  sessionStorage.setItem('bh_role_selected_session', 'true');
                  onSuccess(pendingUser);
                }
                onClose();
              }}
              className="w-10 h-10 rounded-2xl bg-[#1B365D] hover:bg-[#132846] text-white flex items-center justify-center font-black text-sm shadow-md border border-[#5B9BD5]/50 hover:scale-105 active:scale-95 transition-all cursor-pointer group shrink-0 ring-2 ring-[#4682B4]/20 hover:ring-[#4682B4]"
              title="Click BH logo to return"
              aria-label="Click BH logo to return"
            >
              <span>BH</span>
            </button>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-extrabold text-sm sm:text-base text-[#1B365D]">
                  {needsContactNoStep ? 'Complete Your Profile' : 'Sign In or Register'}
                </h3>
                <span className="text-[9px] bg-slate-100 text-[#4A6B82] font-semibold px-2 py-0.5 rounded-full border border-slate-200">
                  ← Click BH to exit
                </span>
              </div>
              <p className="text-[10px] text-[#4A6B82]">
                {needsContactNoStep ? 'Add your phone number to coordinate viewings' : 'Click the BH logo anytime to close and return'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {/* Top-Right Dedicated Municipal Admin Portal Icon */}
            {!needsContactNoStep && (
              <a
                href="/admin.html"
                className="p-2 rounded-xl text-slate-400 hover:text-purple-700 hover:bg-purple-50 transition-colors"
                title="Municipal Regulatory & Verification Desk (Authorized Officials)"
                aria-label="Municipal Regulatory & Verification Desk"
              >
                <ShieldAlert className="w-4 h-4 text-purple-600" />
              </a>
            )}
          </div>
        </div>

        {/* Action Context Banner */}
        <p className="text-xs text-[#2A4736] mb-3 leading-relaxed bg-[#F6F9FB] p-2.5 rounded-xl border border-[#CFDEEA]">
          {actionContextText}
        </p>

        {guestSavesCount > 0 && !needsContactNoStep && (
          <div className="mb-3 p-2 bg-[#EAF2F8] rounded-xl text-[11px] text-[#4682B4] flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Syncing your <strong>{guestSavesCount} saved boarding houses</strong> automatically!</span>
          </div>
        )}

        {/* Loading Banner */}
        {isLoading && (
          <div className="mb-3 p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-center gap-2 animate-in fade-in">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
            <span className="font-semibold">{statusMessage || 'Saving your account...'}</span>
          </div>
        )}

        {/* Success Banner */}
        {successMessage && (
          <div className="mb-3 p-2.5 bg-sky-50 border border-sky-200 rounded-xl text-xs text-[#1B365D] flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-[#4682B4] shrink-0" />
            <span className="font-bold">{successMessage}</span>
          </div>
        )}

        {/* Error Banner */}
        {errorMsg && (
          <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2 animate-in fade-in">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span className="font-medium">{errorMsg}</span>
          </div>
        )}

        {/* STEP 2: PROFILE COMPLETION (FOR MISSING CONTACT NUMBER) */}
        {needsContactNoStep ? (
          <form onSubmit={handleSaveContactNoStep} className="space-y-3">
            <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA]">
              <p className="text-xs font-bold text-[#1B365D]">Enter your contact number</p>
              <p className="text-[11px] text-[#4A6B82] mt-0.5">
                We need your phone number so verified landlords and renters can coordinate viewing appointments.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                Contact Number *
              </label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  placeholder="e.g. 0917 123 4567"
                  value={contactNo}
                  onChange={(e) => setContactNo(e.target.value)}
                  className="w-full text-xs p-2.5 pl-8 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                />
                <Phone className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-[#4682B4] hover:bg-[#1B365D] active:bg-[#132846] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
              >
                <span>{isLoading ? 'Saving...' : 'Save Contact Number & Enter'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-sky-200" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (pendingUser) {
                    storageService.setCurrentUser(pendingUser);
                    sessionStorage.setItem('bh_role_selected_session', 'true');
                    onSuccess(pendingUser);
                  }
                  onClose();
                }}
                disabled={isLoading}
                className="w-full py-2 bg-transparent hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Exit &amp; Complete Later</span>
              </button>
            </div>
          </form>
        ) : (
          /* STEP 1: REGISTRATION / SIGN IN / FORGOT PASSWORD */
          authMode === 'forgot_password' ? (
            /* FORGOT PASSWORD FORM */
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="p-3 bg-sky-50 rounded-2xl border border-sky-200 text-xs text-[#1B365D] space-y-1">
                <span className="font-extrabold block">Reset Your Account Password</span>
                <p className="text-[11px] text-[#4A6B82]">
                  Enter your registered email address and your new desired password.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                  Registered Email Address *
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="e.g. user@example.ph"
                    value={emailAd}
                    onChange={(e) => setEmailAd(e.target.value)}
                    className="w-full text-xs p-2 pl-7.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                  />
                  <Mail className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                  New Password (Minimum 6 characters) *
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-xs p-2 pl-7.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                  />
                  <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                  Confirm New Password *
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full text-xs p-2 pl-7.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                  />
                  <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signin');
                    setErrorMsg(null);
                  }}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#4A6B82] rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  ← Back to Sign In
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 py-2.5 bg-[#4682B4] hover:bg-[#1B365D] text-white rounded-xl font-bold text-xs transition shadow-md cursor-pointer"
                >
                  {isLoading ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          ) : (
          <div className="space-y-3">
            
            {/* Mode Switcher: Sign Up vs Sign In */}
            <div className="flex bg-[#F3F7F4] p-1 rounded-2xl border border-[#CFDEEA]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-[#4682B4] text-white shadow-xs'
                    : 'text-[#4A6B82] hover:text-[#1B365D]'
                }`}
              >
                Sign In / Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-[#4682B4] text-white shadow-xs'
                    : 'text-[#4A6B82] hover:text-[#1B365D]'
                }`}
              >
                Register New User
              </button>
            </div>

            {/* Role Selection */}
            <div>
              <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                Account Type *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['renter', 'host'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedRole(r)}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold capitalize border transition-all cursor-pointer ${
                      selectedRole === r
                        ? 'bg-[#1B365D] text-white border-[#1B365D] shadow-xs ring-1 ring-[#1B365D]'
                        : 'bg-[#F6F9FB] text-[#4A6B82] border-[#CFDEEA] hover:bg-[#EAF2F8]'
                    }`}
                  >
                    {r === 'host' ? 'Host / Landlord' : 'Renter / Seeker'}
                  </button>
                ))}
              </div>
            </div>

            {/* Google OAuth Sign-In */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-2 px-3 bg-white hover:bg-gray-50 text-[#1B365D] border border-[#CBD5E1] rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-2xs cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
              <span>Continue with Google as {selectedRole.toUpperCase()}</span>
            </button>

            <div className="relative flex py-0.5 items-center">
              <div className="grow border-t border-[#CFDEEA]"></div>
              <span className="shrink mx-2 text-[10px] text-[#4A6B82] uppercase font-bold">
                Or with Email &amp; Password
              </span>
              <div className="grow border-t border-[#CFDEEA]"></div>
            </div>

            {/* Email / Password Form */}
            <form onSubmit={handleSubmit} className="space-y-2.5">
              
              {/* Name field -> users.name (required on register) */}
              {authMode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kenneth Arpon"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-xs p-2 pl-7.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                    />
                    <User className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                  </div>
                </div>
              )}

              {/* Phone number -> users.contact_no (required on register) */}
              {authMode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    Phone Number 
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 0917 123 4567"
                      value={contactNo}
                      onChange={(e) => setContactNo(e.target.value)}
                      className="w-full text-xs p-2 pl-7.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                    />
                    <Phone className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                  </div>
                </div>
              )}

              {/* Email address -> users.email_ad */}
              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                  Email Address 
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="e.g. user@example.ph(optional)"
                    value={emailAd}
                    onChange={(e) => setEmailAd(e.target.value)}
                    className="w-full text-xs p-2 pl-7.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                  />
                  <Mail className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-[#1B365D]">
                    Password {authMode === 'signup' ? '(Minimum 6 characters)' : ''} *
                  </label>
                  {authMode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('forgot_password');
                        setErrorMsg(null);
                        setPassword('');
                        setConfirmPassword('');
                      }}
                      className="text-[10px] text-[#4682B4] hover:text-[#1B365D] font-bold hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-xs p-2 pl-7.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                  />
                  <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              {/* HOST VALID ID REQUIREMENT (Required for Landlords) */}
              {authMode === 'signup' && selectedRole === 'host' && (
                <div className="p-3 bg-sky-50/70 rounded-2xl border border-sky-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#4682B4]" />
                      <span className="text-[11px] font-extrabold text-[#1B365D]">
                        Host Valid Government ID *
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded-full border border-sky-300">
                      Required for Landlord
                    </span>
                  </div>

                  <p className="text-[10.5px] text-[#4A6B82] leading-tight">
                    To protect tenants and prevent scams, hosts must provide a valid government ID matching their registered full name.
                  </p>

                  {/* ID Document Type */}
                  <div>
                    <label className="block text-[10px] font-bold text-[#1B365D] mb-1">
                      Select Government ID Type *
                    </label>
                    <select
                      value={hostIdType}
                      onChange={(e) => setHostIdType(e.target.value)}
                      className="w-full text-xs p-2 bg-white border border-[#CFDEEA] rounded-xl font-medium focus:border-[#4682B4]"
                    >
                      <option value="Philippine National ID (PhilSys)">Philippine National ID (PhilSys)</option>
                      <option value="Driver's License (LTO)">Driver's License (LTO)</option>
                      <option value="Philippine Passport (DFA)">Philippine Passport (DFA)</option>
                      <option value="UMID (SSS / GSIS)">UMID (SSS / GSIS)</option>
                      <option value="PRC Professional Identification Card">PRC Professional ID Card</option>
                      <option value="Postal ID (PhlPost)">Postal ID (PhlPost)</option>
                      <option value="Voter's ID / Certificate">Voter's ID / Comelec Certificate</option>
                      <option value="Barangay Residency Clearance & ID">Barangay Residency Clearance &amp; ID</option>
                    </select>
                  </div>

                  {/* Name on ID */}
                  <div>
                    <label className="block text-[10px] font-bold text-[#1B365D] mb-1">
                      Legal Name Printed on ID *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Must match your Full Name above"
                      value={hostIdName}
                      onChange={(e) => setHostIdName(e.target.value)}
                      className="w-full text-xs p-2 bg-white border border-[#CFDEEA] rounded-xl font-medium focus:border-[#4682B4]"
                    />
                    {hostIdName && name && hostIdName.trim().toLowerCase() !== name.trim().toLowerCase() && (
                      <span className="text-[10px] text-amber-700 font-semibold block mt-0.5">
                        ⚠️ Must match registered name: "{name}"
                      </span>
                    )}
                  </div>

                  {/* ID Serial Number */}
                  <div>
                    <label className="block text-[10px] font-bold text-[#1B365D] mb-1">
                      ID Serial / Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 1234-5678-9012"
                      value={hostIdNumber}
                      onChange={(e) => setHostIdNumber(e.target.value)}
                      className="w-full text-xs p-2 bg-white border border-[#CFDEEA] rounded-xl font-medium focus:border-[#4682B4]"
                    />
                  </div>

                  {/* Photo of Valid ID */}
                  <div>
                    <label className="block text-[10px] font-bold text-[#1B365D] mb-1">
                      Photo / Scan of Valid ID *
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-white hover:bg-sky-50 border border-dashed border-[#4682B4] rounded-xl text-xs font-bold text-[#1B365D] cursor-pointer transition">
                        <Upload className="w-3.5 h-3.5 text-[#4682B4]" />
                        <span>{hostIdPhoto ? 'Change ID Photo' : 'Upload ID Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleIdPhotoUpload}
                        />
                      </label>
                      {hostIdPhoto && (
                        <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-emerald-400 shrink-0">
                          <img src={hostIdPhoto} alt="ID Preview" className="w-full h-full object-cover" />
                          <span className="absolute bottom-0 right-0 bg-emerald-600 text-white text-[8px] px-1 font-bold">✓</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Fallback to Email Request to Admin Desk if no ID */}
                  <div className="pt-1.5 border-t border-sky-200">
                    <button
                      type="button"
                      onClick={() => setIsFallbackModalOpen(true)}
                      className="w-full py-1.5 px-2 bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 text-purple-600" />
                      <span>No Valid ID? Email Request to Municipal Admin Desk</span>
                    </button>
                    <p className="text-[10px] text-purple-700 text-center mt-0.5">
                      Send boarding house photos &amp; location for manual verification &amp; credential setup
                    </p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-2.5 bg-[#4682B4] hover:bg-[#1B365D] active:bg-[#132846] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
              >
                <span>
                  {isLoading 
                    ? 'Connecting...' 
                    : authMode === 'signup' 
                      ? `Register as ${selectedRole.toUpperCase()} ` 
                      : `Log In as ${selectedRole.toUpperCase()}`
                  }
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-sky-200" />
              </button>
            </form>
          </div>
        ))}

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[#4A6B82] pt-2 border-t border-[#EAF2F8]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#4682B4]" />
          <span>Official Student &amp; Verified Boarding House Network · Visayas, Philippines</span>
        </div>
      </div>

      {/* Fallback Admin Credential Request Modal */}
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
