import React, { useState, useEffect, useRef } from 'react';
import {
  X, Check, ShieldCheck, Phone, User, Mail, Camera,
  CheckCircle2, AlertCircle, RefreshCw, Loader2
} from 'lucide-react';
import { UserProfile } from '../types';
import { CHARACTER_AVATARS, CharacterAvatarInfo, getAvatarUrl, isCustomPhotoUrl } from '../utils/characterAvatars';
import { uploadAvatarPhoto } from '../services/storageService';
import {
  sendEmailVerificationCode,
  verifyEmailOtpCode,
  updateLiveUserProfileInSupabase,
} from '../services/emailVerificationService';

interface Props {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
  onSave: (
    updatedData: {
      name: string;
      phone: string;
      isEmailVerified: boolean;
      emailVerifiedAt?: string;
      avatar: string;
      characterId: string;
      privacyPreferences?: UserProfile['privacyPreferences'];
    },
    skipRemoteUpsert?: boolean
  ) => void;
}

export const EditProfileModal: React.FC<Props> = ({
  isOpen,
  currentUser,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(currentUser.name || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [isEmailVerified, setIsEmailVerified] = useState(Boolean(currentUser.isEmailVerified));
  const [emailVerifiedAt, setEmailVerifiedAt] = useState<string | undefined>(currentUser.emailVerifiedAt);
  const [sharePhoneWithHost, setSharePhoneWithHost] = useState(
    Boolean(currentUser.privacyPreferences?.sharePhoneWithHost)
  );
  const [emailNotifications, setEmailNotifications] = useState(
    currentUser.privacyPreferences?.email_notifications !== false
  );
  const [selectedCharacterId, setSelectedCharacterId] = useState(
    currentUser.characterId || (currentUser.role === 'host' ? 'host-carlos' : 'student-maria')
  );
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | null>(
    isCustomPhotoUrl(currentUser.avatar) ? currentUser.avatar! : null
  );
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Email verification flow states
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [confirmingCode, setConfirmingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Form save states
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setIsEmailVerified(Boolean(currentUser.isEmailVerified));
      setEmailVerifiedAt(currentUser.emailVerifiedAt);
      setSharePhoneWithHost(Boolean(currentUser.privacyPreferences?.sharePhoneWithHost));
      setEmailNotifications(currentUser.privacyPreferences?.email_notifications !== false);
      setSelectedCharacterId(
        currentUser.characterId || (currentUser.role === 'host' ? 'host-carlos' : 'student-maria')
      );
      setCustomAvatarUrl(isCustomPhotoUrl(currentUser.avatar) ? currentUser.avatar! : null);
      setUploadingAvatar(false);
      setAvatarError('');
      setVerifyingEmail(false);
      setOtpCode('');
      setVerifyError('');
      setVerifySuccess('');
      setSendingCode(false);
      setConfirmingCode(false);
      setResendCooldown(0);
      setSaving(false);
      setSaveError('');
    }
  }, [isOpen, currentUser]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const currentCharacter =
    CHARACTER_AVATARS.find((c) => c.id === selectedCharacterId) || CHARACTER_AVATARS[0];
  const effectiveAvatar = customAvatarUrl || currentCharacter.svgDataUri;

  const handleAvatarFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!file.type.startsWith('image/')) {
      setAvatarError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    setAvatarError('');
    setUploadingAvatar(true);
    try {
      const publicUrl = await uploadAvatarPhoto(file, currentUser.id);
      setCustomAvatarUrl(publicUrl);
    } catch (err: any) {
      setAvatarError(err?.message || 'Could not upload profile photo. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSendEmailCode = async () => {
    if (!currentUser.email) {
      setVerifyError('No email address is linked to this account.');
      return;
    }

    setVerifyError('');
    setVerifySuccess('');
    setSendingCode(true);

    const res = await sendEmailVerificationCode(currentUser.email);
    setSendingCode(false);

    if (!res.success) {
      setVerifyError(res.error || 'Unable to send verification email right now.');
      return;
    }

    setVerifyingEmail(true);
    setOtpCode('');
    setResendCooldown(60);
    setVerifySuccess(
      `Verification email sent to ${currentUser.email}. Enter the code from your inbox or click the confirmation link.`
    );
  };

  const handleConfirmEmailCode = async () => {
    const cleanCode = otpCode.replace(/\D/g, '');
    if (cleanCode.length < 6) {
      setVerifyError('Please enter the verification code from your email.');
      return;
    }

    setVerifyError('');
    setVerifySuccess('');
    setConfirmingCode(true);

    const res = await verifyEmailOtpCode(currentUser.email, cleanCode);
    setConfirmingCode(false);

    if (!res.success) {
      setVerifyError(res.error || 'Invalid or expired code. Please try again.');
      return;
    }

    setIsEmailVerified(true);
    setEmailVerifiedAt(res.user?.emailVerifiedAt || new Date().toISOString());
    setVerifyingEmail(false);
    setOtpCode('');
    setVerifySuccess('Your email address has been verified.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setSaveError('Display name is required.');
      return;
    }

    setSaving(true);
    setSaveError('');

    const updatedPrefs: UserProfile['privacyPreferences'] = {
      ...currentUser.privacyPreferences,
      sharePhoneWithHost,
      email_notifications: emailNotifications,
    };

    const res = await updateLiveUserProfileInSupabase(currentUser.id, {
      full_name: cleanName,
      phone_no: phone.trim() || null,
      avatar: effectiveAvatar,
      privacy_preferences: updatedPrefs,
    });

    setSaving(false);

    if (!res.success || !res.user) {
      setSaveError(res.error || 'Could not save your profile changes to Supabase.');
      return;
    }

    onSave(
      {
        name: res.user.name,
        phone: res.user.phone || '',
        isEmailVerified: Boolean(res.user.isEmailVerified || isEmailVerified),
        emailVerifiedAt: res.user.emailVerifiedAt || emailVerifiedAt,
        avatar: res.user.avatar || effectiveAvatar,
        characterId: currentCharacter.id,
        privacyPreferences: res.user.privacyPreferences,
      },
      true
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl border border-[#CFDEEA] animate-in zoom-in-95 duration-200 my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAF2F8] flex items-center justify-between bg-[#F6F9FB] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF2F8] text-[#1B365D] flex items-center justify-center">
              <User className="w-4 h-4 text-[#4682B4]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1B365D]">Edit Profile</h2>
              <p className="text-xs text-[#4A6B82]">Synced live with your Balay-Inn account</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200/70 text-[#4A6B82] transition-colors cursor-pointer"
            aria-label="Close edit profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 flex-1 min-h-0 overflow-y-auto">
          {saveError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{saveError}</span>
            </div>
          )}

          {/* Avatar Upload & Picker */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#CFDEEA] bg-[#F6F9FB] shrink-0">
                  <img
                    src={getAvatarUrl(effectiveAvatar, currentUser.role)}
                    alt="Selected profile avatar"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = currentCharacter.svgDataUri;
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-bold text-[#1B365D] block">Profile Photo</span>
                  <p className="text-xs text-[#4A6B82]">
                    {customAvatarUrl ? 'Using your uploaded photo.' : 'Upload a photo or choose an avatar below.'}
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="h-9 px-3 bg-[#EAF2F8] hover:bg-[#dce8f2] text-[#1B365D] rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5 text-[#4682B4]" />
                  )}
                  <span>{uploadingAvatar ? 'Uploading...' : 'Upload'}</span>
                </button>
              </div>
            </div>
            {avatarError && (
              <p className="text-xs text-rose-600 font-medium">{avatarError}</p>
            )}
            <div className="grid grid-cols-4 gap-2">
              {CHARACTER_AVATARS.map((character: CharacterAvatarInfo) => {
                const isSelected = !customAvatarUrl && selectedCharacterId === character.id;
                return (
                  <button
                    key={character.id}
                    type="button"
                    onClick={() => {
                      setCustomAvatarUrl(null);
                      setSelectedCharacterId(character.id);
                    }}
                    className={`relative p-2 rounded-xl border transition-all flex items-center justify-center cursor-pointer ${
                      isSelected
                        ? 'border-[#1B365D] bg-[#EAF2F8] ring-2 ring-[#1B365D]/15'
                        : 'border-[#EAF2F8] bg-white hover:border-[#CFDEEA] hover:bg-[#F6F9FB]'
                    }`}
                    title="Select avatar"
                  >
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-white">
                      <img
                        src={character.svgDataUri}
                        alt="Avatar option"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {isSelected && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#1B365D] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Display Name */}
          <div>
            <label className="block text-xs font-bold text-[#1B365D] mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Janeth Halder"
              className="w-full h-11 px-3.5 text-sm bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#1B365D] focus:bg-white text-[#1B365D]"
            />
          </div>

          {/* Email Verification Section */}
          <div className="pt-4 border-t border-[#EAF2F8] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#1B365D] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#4682B4]" />
                <span>Email Verification</span>
              </label>
              {isEmailVerified ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Not verified</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="email"
                value={currentUser.email || ''}
                readOnly
                className="flex-1 h-11 px-3.5 text-sm bg-slate-50 border border-[#EAF2F8] rounded-xl text-[#4A6B82] cursor-not-allowed"
              />
              {!isEmailVerified && !verifyingEmail && (
                <button
                  type="button"
                  onClick={handleSendEmailCode}
                  disabled={sendingCode || !currentUser.email}
                  className="h-11 px-4 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  {sendingCode ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-200" />
                  )}
                  <span>{sendingCode ? 'Sending...' : 'Send Verification'}</span>
                </button>
              )}
            </div>

            {verifyError && (
              <p className="text-xs text-rose-600 font-medium">{verifyError}</p>
            )}
            {verifySuccess && !verifyError && (
              <p className="text-xs text-emerald-700 font-medium">{verifySuccess}</p>
            )}

            {verifyingEmail && !isEmailVerified && (
              <div className="p-3.5 bg-[#F6F9FB] rounded-xl border border-[#CFDEEA] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1B365D]">
                    Enter code from your email
                  </span>
                  <button
                    type="button"
                    onClick={handleSendEmailCode}
                    disabled={sendingCode || resendCooldown > 0}
                    className="text-xs text-[#4682B4] hover:text-[#1B365D] disabled:opacity-50 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${sendingCode ? 'animate-spin' : ''}`} />
                    <span>{resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend'}</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    placeholder="Enter code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 h-10 px-3 text-sm bg-white border border-[#CFDEEA] rounded-lg font-semibold text-center tracking-widest focus:outline-hidden focus:border-[#1B365D] text-[#1B365D]"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmEmailCode}
                    disabled={confirmingCode || otpCode.length < 6}
                    className="h-10 px-4 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-60 text-white rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                  >
                    {confirmingCode && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{confirmingCode ? 'Checking...' : 'Verify'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#4A6B82]">
                  If your email includes a link instead of a code, click the link to verify automatically.
                </p>
              </div>
            )}
          </div>

          {/* Contact Phone Number (editable, no broken SMS OTP) */}
          <div className="pt-4 border-t border-[#EAF2F8] space-y-1.5">
            <label className="text-xs font-bold text-[#1B365D] flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#4682B4]" />
              <span>Contact Phone Number</span>
              <span className="font-normal text-[#8C9E92]">(optional)</span>
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0917 123 4567 or +63 9XX XXX XXXX"
              className="w-full h-11 px-3.5 text-sm bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#1B365D] focus:bg-white text-[#1B365D]"
            />
          </div>

          {/* Privacy Preferences */}
          <div className="pt-4 border-t border-[#EAF2F8] space-y-2.5">
            <span className="text-xs font-bold text-[#1B365D] block">Privacy &amp; Notifications</span>
            <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
              <div>
                <span className="text-xs font-semibold text-[#1B365D] block">
                  Share phone number with hosts
                </span>
                <span className="text-[11px] text-[#4A6B82]">
                  Allows hosts to contact you on confirmed viewing requests.
                </span>
              </div>
              <input
                type="checkbox"
                checked={sharePhoneWithHost}
                onChange={(e) => setSharePhoneWithHost(e.target.checked)}
                className="w-4 h-4 accent-[#1B365D] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
              <div>
                <span className="text-xs font-semibold text-[#1B365D] block">
                  Email notifications
                </span>
                <span className="text-[11px] text-[#4A6B82]">
                  Receive viewing updates and message alerts by email.
                </span>
              </div>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="w-4 h-4 accent-[#1B365D] cursor-pointer"
              />
            </label>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-[#EAF2F8] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-10 px-4 text-xs font-semibold text-[#4A6B82] hover:text-[#1B365D] rounded-xl hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
