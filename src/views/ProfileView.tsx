import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  User, Calendar, Heart, Building, Mail,
  MapPin, LogOut, CheckCircle2, ShieldCheck,
  MessageSquare, Pencil, Trash2, AlertTriangle,
  X, AlertCircle, RefreshCw, Bed, Phone, Loader2,
  Bell, Smartphone, Check
} from 'lucide-react';
import { UserProfile, UserRole, Inquiry, AppNotification } from '../types';
import { storageService } from '../services/storage';
import { getAvatarUrl } from '../utils/characterAvatars';
import { EditProfileModal } from '../components/EditProfileModal';
import { InquiryMessageModal } from '../components/InquiryMessageModal';
import { VisitDayChecklist } from '../components/VisitDayChecklist';
import { formatCapitalizedName } from '../utils/nameFormatter';
import {
  fetchLiveUserProfileFromSupabase,
  updateLiveUserProfileInSupabase,
  upgradeUserRoleToHost,
  fetchLiveProfileStats,
  sendEmailVerificationCode,
  verifyEmailOtpCode,
  LiveProfileStats,
} from '../services/emailVerificationService';
import {
  getNotificationsForUser,
  markNotificationRead,
  markAllNotificationsRead,
} from '../services/notificationService';

interface Props {
  currentUser: UserProfile;
  savedCount: number;
  onRoleChanged: (newRole: UserRole) => void;
  onLogout?: () => void;
  onDeleteProfile?: () => void;
  onUpdateUser?: (updated: UserProfile, skipRemoteUpsert?: boolean) => void;
  onOpenSavedTab: () => void;
  onOpenHostDashboard: () => void;
  onOpenHostMessages?: () => void;
  onOpenRenterMessages?: () => void;
  onOpenAdminPortal: () => void;
  onTriggerSignIn: () => void;
  onResetData: () => void;
  onOpenRolePrompt?: () => void;
  onRefresh?: () => void;
  onUnreadNotificationsChange?: (count: number) => void;
  focusNotificationsSignal?: number;
}

function formatReadableDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export const ProfileView: React.FC<Props> = ({
  currentUser,
  savedCount,
  onLogout,
  onDeleteProfile,
  onUpdateUser,
  onOpenSavedTab,
  onOpenHostDashboard,
  onOpenHostMessages,
  onOpenRenterMessages,
  onTriggerSignIn,
  onOpenRolePrompt,
  onRefresh,
  onUnreadNotificationsChange,
  focusNotificationsSignal,
}) => {
  const [liveUser, setLiveUser] = useState<UserProfile>(currentUser);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [liveStats, setLiveStats] = useState<LiveProfileStats>({
    savedCount,
    viewingRequestsCount: 0,
    propertiesCount: 0,
    unreadMessagesCount: 0,
    totalMessagesCount: 0,
    pendingVerificationsCount: 0,
  });

  const [inquiries, setInquiries] = useState<Inquiry[]>(() =>
    storageService.getInquiriesForUser(currentUser.id, currentUser.role)
  );

  // Inline Email Verification States
  const [showOtpBox, setShowOtpBox] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [sendingEmailCode, setSendingEmailCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [emailVerifyError, setEmailVerifyError] = useState<string | null>(null);
  const [emailVerifyMessage, setEmailVerifyMessage] = useState<string | null>(null);

  // Privacy Toggle Saving State
  const [savingPrefKey, setSavingPrefKey] = useState<string | null>(null);

  // Live Notifications (Host)
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Modals & Toasts
  type InquirySegment = 'all' | 'confirmed' | 'scheduled' | 'direct_message' | 'cancel';
  const [inquirySegment, setInquirySegment] = useState<InquirySegment>('all');
  const [activeMessageInquiry, setActiveMessageInquiry] = useState<Inquiry | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showBecomeHostModal, setShowBecomeHostModal] = useState(false);
  const [isUpgradingToHost, setIsUpgradingToHost] = useState(false);
  const [activeUpdatingInq, setActiveUpdatingInq] = useState<Inquiry | null>(null);
  const [updateType, setUpdateType] = useState<'decline' | 'inquire_again'>('decline');
  const [declineReasonPreset, setDeclineReasonPreset] = useState('Found another boarding house');
  const [customReasonNote, setCustomReasonNote] = useState('');
  const [actionSuccessToast, setActionSuccessToast] = useState<string | null>(null);
  const [actionErrorToast, setActionErrorToast] = useState<string | null>(null);

  useEffect(() => {
    setLiveUser(currentUser);
  }, [currentUser]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const showSuccess = (msg: string) => {
    setActionErrorToast(null);
    setActionSuccessToast(msg);
    setTimeout(() => setActionSuccessToast(null), 4500);
  };

  const showError = (msg: string) => {
    setActionSuccessToast(null);
    setActionErrorToast(msg);
    setTimeout(() => setActionErrorToast(null), 5000);
  };

  const syncFromSupabase = useCallback(
    async (silent = false) => {
      if (currentUser.role === 'guest' || !currentUser.id || currentUser.id === 'guest') return;
      if (!silent) setIsSyncing(true);
      setSyncError(null);

      try {
        const [profileRes, stats, notifs] = await Promise.all([
          fetchLiveUserProfileFromSupabase(currentUser.id),
          fetchLiveProfileStats(currentUser.id, currentUser.role),
          getNotificationsForUser(currentUser.id, currentUser.role === 'host' ? 'host' : currentUser.role === 'admin' ? 'admin' : 'renter'),
          storageService.refreshInquiriesFromSupabase(),
        ]);

        if (profileRes.success && profileRes.user) {
          const freshProfile: UserProfile = {
            ...profileRes.user,
            characterId: currentUser.characterId,
            avatar: profileRes.user.avatar || currentUser.avatar,
          };
          setLiveUser(freshProfile);
          if (onUpdateUser) {
            onUpdateUser(freshProfile, true);
          }
          if (freshProfile.isEmailVerified) {
            setShowOtpBox(false);
            setEmailVerifyError(null);
          }
        } else if (profileRes.error && !silent) {
          setSyncError(profileRes.error);
        }

        setLiveStats(stats);
        setNotifications(notifs);
        onUnreadNotificationsChange?.(notifs.filter((n) => !n.isRead).length);
        setInquiries(storageService.getInquiriesForUser(currentUser.id, currentUser.role));
      } catch (err: any) {
        if (!silent) {
          setSyncError(err?.message || 'Unable to sync profile right now.');
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [currentUser.id, currentUser.role]
  );

  useEffect(() => {
    syncFromSupabase(true);
  }, [syncFromSupabase]);

  useEffect(() => {
    if (!focusNotificationsSignal) return;
    const t = setTimeout(() => {
      notificationsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => clearTimeout(t);
  }, [focusNotificationsSignal]);

  const reloadNotifications = async () => {
    if (!liveUser.id || liveUser.id === 'guest') return;
    setIsLoadingNotifications(true);
    try {
      const notifs = await getNotificationsForUser(
        liveUser.id,
        liveUser.role === 'host' ? 'host' : liveUser.role === 'admin' ? 'admin' : 'renter'
      );
      setNotifications(notifs);
      onUnreadNotificationsChange?.(notifs.filter((n) => !n.isRead).length);
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    const next = notifications.map((n) => (n.id === notifId ? { ...n, isRead: true } : n));
    setNotifications(next);
    onUnreadNotificationsChange?.(next.filter((n) => !n.isRead).length);
    await markNotificationRead(notifId);
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!liveUser.id || liveUser.id === 'guest') return;
    setMarkingAllRead(true);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    onUnreadNotificationsChange?.(0);
    try {
      await markAllNotificationsRead(liveUser.id);
    } finally {
      setMarkingAllRead(false);
    }
  };

  const reloadInquiries = async () => {
    setIsSyncing(true);
    await storageService.refreshInquiriesFromSupabase();
    setInquiries(storageService.getInquiriesForUser(liveUser.id, liveUser.role));
    const stats = await fetchLiveProfileStats(liveUser.id, liveUser.role);
    setLiveStats(stats);
    setIsSyncing(false);
  };

  // Real Email Verification Handlers
  const handleSendVerificationEmail = async () => {
    if (!liveUser.email) {
      setEmailVerifyError('No email address is attached to this account.');
      return;
    }

    setEmailVerifyError(null);
    setEmailVerifyMessage(null);
    setSendingEmailCode(true);

    const res = await sendEmailVerificationCode(liveUser.email);
    setSendingEmailCode(false);

    if (!res.success) {
      setEmailVerifyError(res.error || 'Could not send verification email. Please try again.');
      return;
    }

    setShowOtpBox(true);
    setOtpCode('');
    setResendCooldown(60);
    setEmailVerifyMessage(
      `Verification email sent to ${liveUser.email}. Enter the code below or click the link in your inbox.`
    );
  };

  const handleConfirmEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = otpCode.replace(/\D/g, '');
    if (cleanCode.length < 6) {
      setEmailVerifyError('Please enter the verification code from your email.');
      return;
    }

    setEmailVerifyError(null);
    setEmailVerifyMessage(null);
    setVerifyingCode(true);

    const res = await verifyEmailOtpCode(liveUser.email, cleanCode);
    setVerifyingCode(false);

    if (!res.success || !res.user) {
      setEmailVerifyError(res.error || 'Invalid or expired code. Please request a new one.');
      return;
    }

    const updated: UserProfile = {
      ...liveUser,
      ...res.user,
      avatar: res.user.avatar || liveUser.avatar,
      characterId: liveUser.characterId,
    };
    setLiveUser(updated);
    if (onUpdateUser) onUpdateUser(updated, true);
    setShowOtpBox(false);
    setOtpCode('');
    setEmailVerifyMessage(null);
    showSuccess('Your email address is now verified and synced.');
  };

  const handleTogglePreference = async (
    key: 'sharePhoneWithHost' | 'email_notifications' | 'allowLocationTracking',
    nextValue: boolean
  ) => {
    setSavingPrefKey(key);
    const res = await updateLiveUserProfileInSupabase(liveUser.id, {
      privacy_preferences: {
        ...liveUser.privacyPreferences,
        [key]: nextValue,
      },
    });
    setSavingPrefKey(null);

    if (!res.success || !res.user) {
      showError(res.error || 'Could not save preference right now.');
      return;
    }

    const updated: UserProfile = {
      ...liveUser,
      ...res.user,
      avatar: res.user.avatar || liveUser.avatar,
      characterId: liveUser.characterId,
    };
    setLiveUser(updated);
    if (onUpdateUser) onUpdateUser(updated, true);
    showSuccess('Preference saved.');
  };

  const handleSaveProfileRevisions = (
    updatedData: {
      name: string;
      phone: string;
      isEmailVerified: boolean;
      emailVerifiedAt?: string;
      avatar: string;
      characterId: string;
      privacyPreferences?: UserProfile['privacyPreferences'];
    },
    skipRemoteUpsert = true
  ) => {
    const updated: UserProfile = {
      ...liveUser,
      name: updatedData.name,
      phone: updatedData.phone,
      isEmailVerified: updatedData.isEmailVerified,
      emailVerifiedAt: updatedData.emailVerifiedAt,
      avatar: updatedData.avatar,
      characterId: updatedData.characterId,
      privacyPreferences: updatedData.privacyPreferences || liveUser.privacyPreferences,
    };
    setLiveUser(updated);
    if (onUpdateUser) {
      onUpdateUser(updated, skipRemoteUpsert);
    }
    showSuccess('Profile updated.');
  };

  const handleOpenUpdateRequest = (inquiry: Inquiry, type: 'decline' | 'inquire_again') => {
    setActiveUpdatingInq(inquiry);
    setUpdateType(type);
    setDeclineReasonPreset(type === 'decline' ? 'Found another boarding house' : '');
    setCustomReasonNote('');
  };

  const handleDismissRenterNotif = (inquiryId: string) => {
    try {
      storageService.dismissInquiryNotification(inquiryId, 'renter');
      setInquiries(storageService.getInquiriesForUser(liveUser.id, liveUser.role));
    } catch (err: any) {
      console.warn('Error dismissing notification:', err);
    }
  };

  const handleExecuteUpdateRequest = () => {
    if (!activeUpdatingInq) return;

    try {
      const finalNote =
        updateType === 'decline'
          ? customReasonNote.trim() || declineReasonPreset
          : customReasonNote.trim() || 'Renter changed request to general inquiry.';

      storageService.renterUpdateInquiry(
        activeUpdatingInq.id,
        updateType === 'decline' ? 'decline' : 'inquire_again',
        liveUser,
        finalNote
      );

      setInquiries(storageService.getInquiriesForUser(liveUser.id, liveUser.role));
      if (onRefresh) onRefresh();

      showSuccess(
        updateType === 'decline'
          ? 'Stay declined. The host has been notified and the bed is available again.'
          : 'Updated to general inquiry. The host has been notified.'
      );
      setActiveUpdatingInq(null);
    } catch (err: any) {
      showError(err.message || 'Failed to update request.');
    }
  };

  const handleConfirmDelete = () => {
    setShowDeleteModal(false);
    if (onDeleteProfile) {
      onDeleteProfile();
    } else if (onLogout) {
      onLogout();
    }
  };

  const handleConfirmBecomeHost = async () => {
    setIsUpgradingToHost(true);
    const res = await upgradeUserRoleToHost(liveUser.id);
    setIsUpgradingToHost(false);

    if (!res.success || !res.user) {
      showError(res.error || 'Could not switch your account to Host right now. Please try again.');
      setShowBecomeHostModal(false);
      return;
    }

    const upgradedUser: UserProfile = {
      ...liveUser,
      ...res.user,
      role: 'host',
      isHost: true,
      avatar: res.user.avatar || liveUser.avatar,
      characterId: liveUser.characterId,
    };
    setLiveUser(upgradedUser);
    storageService.setCurrentUser(upgradedUser, true);
    if (onUpdateUser) {
      onUpdateUser(upgradedUser, true);
    }
    setShowBecomeHostModal(false);
    showSuccess('Your account is now a Host account. Welcome to the Host Dashboard!');
    setTimeout(() => {
      onOpenHostDashboard();
    }, 500);
  };

  // ==========================================
  // GUEST MODE: NO PROFILE PAGE, ONLY SIGN IN
  // ==========================================
  if (liveUser.role === 'guest') {
    return (
      <div className="p-8 bg-white rounded-2xl border border-[#CFDEEA] text-center max-w-md mx-auto my-6 space-y-4 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-[#EAF2F8] text-[#1B365D] flex items-center justify-center mx-auto">
          <User className="w-7 h-7 text-[#4682B4]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#1B365D]">Guest Explorer Mode</h2>
          <p className="text-xs text-[#4A6B82] mt-1 leading-relaxed">
            Sign in to view your account details, verify your email address, and manage viewing requests.
          </p>
        </div>
        <button
          onClick={onOpenRolePrompt || onTriggerSignIn}
          className="w-full h-11 px-4 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-sm font-bold transition shadow-xs cursor-pointer"
        >
          Sign In as Renter or Host
        </button>
      </div>
    );
  }

  const avatarUrl = getAvatarUrl(liveUser.avatar, liveUser.role);
  const unreadRenterNotifs = inquiries.filter((i) => i.renterNotified);
  const isHost = liveUser.role === 'host';
  const displayedSavedCount = Math.max(liveStats.savedCount, savedCount);
  const sharePhoneEnabled = Boolean(liveUser.privacyPreferences?.sharePhoneWithHost);
  const emailNotifsEnabled = liveUser.privacyPreferences?.email_notifications !== false;
  const locationEnabled = liveUser.privacyPreferences?.allowLocationTracking !== false;

  const renderEmailVerificationBlock = () => {
    if (liveUser.isEmailVerified) {
      return (
        <div className="pt-4 border-t border-[#EAF2F8] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#1B365D]">Email verified</p>
              <p className="text-xs text-[#4A6B82]">
                {liveUser.email}
                {liveUser.emailVerifiedAt
                  ? ` · Verified ${formatReadableDate(liveUser.emailVerifiedAt)}`
                  : ''}
              </p>
            </div>
          </div>
          {liveUser.isIdentityVerified && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>ID Verified</span>
            </span>
          )}
        </div>
      );
    }

    return (
      <div className="pt-4 border-t border-[#EAF2F8] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#1B365D]">Verify your email address</p>
              <p className="text-xs text-[#4A6B82]">
                Confirm <span className="font-medium text-[#1B365D]">{liveUser.email || 'your email'}</span> to secure your account and receive updates.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => syncFromSupabase(false)}
              disabled={isSyncing}
              className="h-9 px-3 bg-white hover:bg-[#F6F9FB] text-[#4A6B82] border border-[#CFDEEA] rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Check status
            </button>
            <button
              type="button"
              onClick={handleSendVerificationEmail}
              disabled={sendingEmailCode || resendCooldown > 0 || !liveUser.email}
              className="h-9 px-4 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              {sendingEmailCode && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {sendingEmailCode
                  ? 'Sending...'
                  : resendCooldown > 0
                  ? `Resend (${resendCooldown}s)`
                  : showOtpBox
                  ? 'Resend email'
                  : 'Verify email'}
              </span>
            </button>
          </div>
        </div>

        {emailVerifyError && (
          <p className="text-xs text-rose-600 font-medium pl-6">{emailVerifyError}</p>
        )}
        {emailVerifyMessage && !emailVerifyError && (
          <p className="text-xs text-emerald-700 font-medium pl-6">{emailVerifyMessage}</p>
        )}

        {showOtpBox && (
          <form
            onSubmit={handleConfirmEmailOtp}
            className="ml-0 sm:ml-6 p-3.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl flex flex-col sm:flex-row sm:items-center gap-2.5"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              placeholder="Enter email code"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              className="flex-1 h-10 px-3 text-sm bg-white border border-[#CFDEEA] rounded-lg font-semibold tracking-widest text-center focus:outline-hidden focus:border-[#1B365D] text-[#1B365D]"
            />
            <button
              type="submit"
              disabled={verifyingCode || otpCode.length < 6}
              className="h-10 px-5 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-60 text-white rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              {verifyingCode && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{verifyingCode ? 'Verifying...' : 'Confirm Code'}</span>
            </button>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 pb-12 pt-1">
      {/* Feedback Toasts */}
      {actionSuccessToast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-semibold text-emerald-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessToast}</span>
          </div>
          <button onClick={() => setActionSuccessToast(null)} className="text-emerald-700 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {(actionErrorToast || syncError) && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-semibold text-rose-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionErrorToast || syncError}</span>
          </div>
          <button
            onClick={() => {
              setActionErrorToast(null);
              setSyncError(null);
            }}
            className="text-rose-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Profile Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#CFDEEA] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-[#EAF2F8] overflow-hidden border border-[#CFDEEA] shrink-0">
              <img
                src={avatarUrl}
                alt={liveUser.name}
                onError={(e) => {
                  const fallback = getAvatarUrl(undefined, liveUser.role);
                  if ((e.currentTarget as HTMLImageElement).src !== fallback) {
                    (e.currentTarget as HTMLImageElement).src = fallback;
                  }
                }}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-xl text-[#1B365D] truncate">
                {formatCapitalizedName(liveUser.name)}
              </h2>
              <p className="text-xs text-[#4A6B82] truncate mt-0.5">
                {liveUser.email || 'No email provided'}
              </p>
              <p className="text-[11px] text-[#8C9E92] mt-1">
                {isHost ? 'Host account' : 'Renter account'} · Joined {formatReadableDate(liveUser.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => syncFromSupabase(false)}
              disabled={isSyncing}
              className="h-9 px-3 bg-white hover:bg-[#F6F9FB] text-[#4A6B82] border border-[#CFDEEA] rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              title="Refresh profile from Supabase"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="h-9 px-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-[#4682B4]" />
              <span>Edit Profile</span>
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="h-9 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}
          </div>
        </div>

        {/* Email Verification Block (Renters inline; Hosts use the dedicated Verification Panel below) */}
        {!isHost && renderEmailVerificationBlock()}

        {/* Live Stats Grid */}
        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#EAF2F8]">
          {isHost ? (
            <>
              <button
                type="button"
                onClick={onOpenHostDashboard}
                className="p-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] rounded-xl border border-[#EAF2F8] text-left transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#4A6B82] mb-1">
                  <span className="text-[11px] font-semibold">Properties</span>
                  <Building className="w-4 h-4 text-[#4682B4]" />
                </div>
                <span className="text-xl font-bold text-[#1B365D]">{liveStats.propertiesCount}</span>
              </button>
              <div className="p-3.5 bg-[#F6F9FB] rounded-xl border border-[#EAF2F8] text-left">
                <div className="flex items-center justify-between text-[#4A6B82] mb-1">
                  <span className="text-[11px] font-semibold">Inquiries</span>
                  <Calendar className="w-4 h-4 text-[#4682B4]" />
                </div>
                <span className="text-xl font-bold text-[#1B365D]">
                  {Math.max(liveStats.viewingRequestsCount, inquiries.length)}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenHostMessages || onOpenHostDashboard}
                className="p-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] rounded-xl border border-[#EAF2F8] text-left transition cursor-pointer"
                title="View and reply to messages"
              >
                <div className="flex items-center justify-between text-[#4A6B82] mb-1">
                  <span className="text-[11px] font-semibold">Messages</span>
                  <MessageSquare className="w-4 h-4 text-[#4682B4]" />
                </div>
                <span className="text-xl font-bold text-[#1B365D]">{liveStats.totalMessagesCount}</span>
                {liveStats.unreadMessagesCount > 0 && (
                  <span className="text-[10px] text-[#4682B4] font-semibold block">
                    {liveStats.unreadMessagesCount} unread
                  </span>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenSavedTab}
                className="p-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] rounded-xl border border-[#EAF2F8] text-left transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#4A6B82] mb-1">
                  <span className="text-[11px] font-semibold">Saved</span>
                  <Heart className="w-4 h-4 text-rose-500" />
                </div>
                <span className="text-xl font-bold text-[#1B365D]">{displayedSavedCount}</span>
              </button>
              <div className="p-3.5 bg-[#F6F9FB] rounded-xl border border-[#EAF2F8] text-left">
                <div className="flex items-center justify-between text-[#4A6B82] mb-1">
                  <span className="text-[11px] font-semibold">Viewings</span>
                  <Calendar className="w-4 h-4 text-[#4682B4]" />
                </div>
                <span className="text-xl font-bold text-[#1B365D]">
                  {Math.max(liveStats.viewingRequestsCount, inquiries.length)}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenRenterMessages}
                className="p-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] rounded-xl border border-[#EAF2F8] text-left transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#4A6B82] mb-1">
                  <span className="text-[11px] font-semibold">Messages</span>
                  <MessageSquare className="w-4 h-4 text-[#4682B4]" />
                </div>
                <span className="text-xl font-bold text-[#1B365D] tabular-nums">{liveStats.totalMessagesCount}</span>
                {liveStats.unreadMessagesCount > 0 && (
                  <span className="text-[10px] text-[#4682B4] font-semibold block tabular-nums">
                    {liveStats.unreadMessagesCount} unread
                  </span>
                )}
              </button>
            </>
          )}
        </div>

        {/* Account Details (shown for renters; hosts have the full Verification panel below) */}
        {!isHost && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#EAF2F8] text-xs">
            <div>
              <span className="text-[11px] text-[#8C9E92] block">Contact phone</span>
              <span className="font-semibold text-[#1B365D] flex items-center gap-1.5 mt-0.5">
                <Phone className="w-3.5 h-3.5 text-[#4682B4]" />
                <span>{liveUser.phone || 'Not added yet'}</span>
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#8C9E92] block">Identity status</span>
              <span className="font-semibold text-[#1B365D] block mt-0.5">
                {liveUser.isIdentityVerified ? 'Verified' : 'Not submitted'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Host Verification Panel */}
      {isHost && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#CFDEEA] shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-[#1B365D]">Verification</h3>
              <p className="text-xs text-[#4A6B82]">
                Manage your host email, phone, and identity document status.
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#4682B4] shrink-0" />
          </div>

          <div className="divide-y divide-[#EAF2F8]">
            {/* 1. Email Verification */}
            <div className="pb-4 [&>div]:pt-0 [&>div]:border-t-0">
              {renderEmailVerificationBlock()}
            </div>

            {/* 2. Phone Verification (Currently Unavailable) */}
            <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#4682B4] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#1B365D]">Phone number</p>
                  <p className="text-xs text-[#4A6B82]">{liveUser.phone || 'Not added yet'}</p>
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 inline-flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Phone verification is currently unavailable. Please use email verification instead.</span>
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 self-start shrink-0">
                Unavailable
              </span>
            </div>

            {/* 3. Identity Document (Mobile App ID Scan) */}
            <div className="pt-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Smartphone className="w-4 h-4 text-[#1B365D] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#1B365D]">Identity document</p>
                  {liveUser.isIdentityVerified ? (
                    <p className="text-xs text-emerald-700 font-medium">
                      Your government ID has been verified.
                    </p>
                  ) : liveStats.pendingVerificationsCount > 0 ? (
                    <p className="text-xs text-amber-700 font-medium">
                      Your identity document is currently pending review.
                    </p>
                  ) : (
                    <p className="text-xs text-[#4A6B82] leading-relaxed">
                      To add identity documents or scan your government ID, please log in to the <span className="font-semibold text-[#1B365D]">Balay-Inn mobile app</span> with this account.
                    </p>
                  )}
                </div>
              </div>
              <span
                className={`text-[11px] font-semibold rounded-lg px-2.5 py-1 border self-start shrink-0 ${
                  liveUser.isIdentityVerified
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : liveStats.pendingVerificationsCount > 0
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-[#EAF2F8] text-[#1B365D] border-[#CFDEEA]'
                }`}
              >
                {liveUser.isIdentityVerified
                  ? 'Verified'
                  : liveStats.pendingVerificationsCount > 0
                  ? 'Pending review'
                  : 'Scan in mobile app'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Become a Host Upgrade Card (Renters Only) */}
      {liveUser.role === 'renter' && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#CFDEEA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF2F8] text-[#1B365D] flex items-center justify-center shrink-0">
              <Building className="w-5 h-5 text-[#4682B4]" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#1B365D]">Become a Host</h3>
              <p className="text-xs text-[#4A6B82] mt-0.5 leading-relaxed">
                Have a boarding house, apartment, or studio to rent out? Switch your account to Host to list properties and manage renter inquiries.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowBecomeHostModal(true)}
            className="h-10 px-4 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold transition cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
          >
            <Building className="w-3.5 h-3.5 text-sky-200" />
            <span>Switch to Host</span>
          </button>
        </div>
      )}

      {/* Privacy & Notification Preferences (Synced to Supabase privacy_preferences) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#CFDEEA] shadow-xs space-y-4">
        <div>
          <h3 className="font-bold text-sm text-[#1B365D]">Privacy &amp; Notifications</h3>
          <p className="text-xs text-[#4A6B82]">
            {isHost
              ? 'Control how renters contact you and which host alerts you receive.'
              : 'Changes save directly to your account.'}
          </p>
        </div>

        <div className="divide-y divide-[#EAF2F8]">
          <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <div>
              <span className="text-xs font-semibold text-[#1B365D] block">
                {isHost ? 'Share phone number with renters' : 'Share phone number with hosts'}
              </span>
              <span className="text-[11px] text-[#4A6B82]">
                {isHost
                  ? 'Let renters see your contact number for confirmed viewing requests.'
                  : 'Let hosts see your contact number when reviewing viewing requests.'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={sharePhoneEnabled}
              disabled={savingPrefKey === 'sharePhoneWithHost'}
              onChange={(e) => handleTogglePreference('sharePhoneWithHost', e.target.checked)}
              className="w-4 h-4 accent-[#1B365D] cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <div>
              <span className="text-xs font-semibold text-[#1B365D] block">
                Email notifications
              </span>
              <span className="text-[11px] text-[#4A6B82]">
                {isHost
                  ? 'Get emailed about new renter inquiries, viewing requests, and listing status updates.'
                  : 'Get emailed about viewing responses and new messages.'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={emailNotifsEnabled}
              disabled={savingPrefKey === 'email_notifications'}
              onChange={(e) => handleTogglePreference('email_notifications', e.target.checked)}
              className="w-4 h-4 accent-[#1B365D] cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <div>
              <span className="text-xs font-semibold text-[#1B365D] block">
                {isHost ? 'Property area & listing alerts' : 'Location access for nearby stays'}
              </span>
              <span className="text-[11px] text-[#4A6B82]">
                {isHost
                  ? 'Use your selected area to prioritize nearby inquiry and market updates.'
                  : 'Help prioritize boarding houses close to your selected area.'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={locationEnabled}
              disabled={savingPrefKey === 'allowLocationTracking'}
              onChange={(e) => handleTogglePreference('allowLocationTracking', e.target.checked)}
              className="w-4 h-4 accent-[#1B365D] cursor-pointer shrink-0"
            />
          </label>
        </div>

        <div className="pt-3 border-t border-[#EAF2F8] flex justify-end">
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="h-9 px-3.5 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Profile</span>
          </button>
        </div>
      </div>

      {/* Notifications Section (Hosts & Renters) */}
      {(isHost || currentUser.role === 'renter') && (
        <div
          id="profile-notifications"
          ref={notificationsRef}
          className="bg-white p-5 sm:p-6 rounded-2xl border border-[#CFDEEA] shadow-xs space-y-4 scroll-mt-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#4682B4]" />
              <h3 className="font-bold text-sm text-[#1B365D]">Notifications</h3>
              {notifications.filter((n) => !n.isRead).length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                  {notifications.filter((n) => !n.isRead).length} unread
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {notifications.some((n) => !n.isRead) && (
                <button
                  type="button"
                  onClick={handleMarkAllNotificationsRead}
                  disabled={markingAllRead}
                  className="h-8 px-3 bg-[#F6F9FB] hover:bg-[#EAF2F8] border border-[#CFDEEA] text-[#1B365D] rounded-lg text-[11px] font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  {markingAllRead ? 'Marking...' : 'Mark all read'}
                </button>
              )}
              <button
                type="button"
                onClick={reloadNotifications}
                disabled={isLoadingNotifications}
                className="p-1.5 hover:bg-[#F6F9FB] text-[#4A6B82] rounded-lg transition cursor-pointer"
                title="Refresh notifications"
                aria-label="Refresh notifications"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingNotifications ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {notifications.length === 0 ? (
            <div className="p-6 bg-[#F6F9FB] rounded-xl border border-[#EAF2F8] text-center space-y-1.5">
              <Bell className="w-5 h-5 text-[#8C9E92] mx-auto" />
              <p className="text-xs font-semibold text-[#1B365D]">You are all caught up</p>
              <p className="text-[11px] text-[#4A6B82]">
                {isHost
                  ? 'Property approvals, viewing requests, and host alerts will appear here.'
                  : 'Viewing updates, host replies, and alerts will appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EAF2F8]">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`py-3.5 flex items-start justify-between gap-3 transition-colors ${
                    notif.isRead ? '' : 'bg-[#EAF2F8]/40 -mx-2 px-2 rounded-xl'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                        notif.isRead ? 'bg-slate-300' : 'bg-[#4682B4]'
                      }`}
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className={`text-xs ${notif.isRead ? 'font-semibold text-[#1B365D]' : 'font-bold text-[#1B365D]'}`}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-[#4A6B82] leading-relaxed">{notif.message}</p>
                      <p className="text-[10px] text-[#8C9E92]">
                        {notif.category.replace(/_/g, ' ')} · {formatReadableDate(notif.createdAt)}
                      </p>
                    </div>
                  </div>
                  {!notif.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkNotificationRead(notif.id)}
                      className="h-7 px-2.5 bg-white hover:bg-[#EAF2F8] border border-[#CFDEEA] text-[#1B365D] rounded-lg text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition"
                      title="Mark as read"
                    >
                      <Check className="w-3 h-3 text-[#4682B4]" />
                      <span>Read</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Renter Viewing Requests & Inquiries Section */}
      {!isHost && (
        <div className="bg-white p-5 rounded-2xl border border-[#CFDEEA] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#4682B4]" />
              <h3 className="font-bold text-sm text-[#1B365D]">Your Viewing Requests &amp; Inquiries</h3>
            </div>
            <button
              type="button"
              onClick={reloadInquiries}
              disabled={isSyncing}
              className="p-1.5 hover:bg-[#F6F9FB] text-[#4A6B82] rounded-lg transition cursor-pointer"
              title="Refresh inquiries"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {unreadRenterNotifs.length > 0 && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2.5">
              <h4 className="font-bold text-xs text-emerald-950 uppercase tracking-wide">
                Host Confirmed Your Stay
              </h4>
              <div className="space-y-2">
                {unreadRenterNotifs.map((notifInq) => (
                  <div
                    key={notifInq.id}
                    className="p-3 bg-white rounded-lg border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#1B365D] block">{notifInq.listingTitle}</span>
                      <p className="text-emerald-800 leading-snug">{notifInq.renterNotificationMessage}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDismissRenterNotif(notifInq.id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs transition cursor-pointer shrink-0"
                    >
                      Mark as Read
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(() => {
            const confirmedInquiries = inquiries.filter((i) => i.status === 'stay_confirmed');
            const scheduledInquiries = inquiries.filter(
              (i) =>
                i.type === 'schedule_viewing' &&
                i.status !== 'stay_confirmed' &&
                i.status !== 'cancelled_by_renter' &&
                i.status !== 'declined'
            );
            const directMessageInquiries = inquiries.filter(
              (i) =>
                i.type !== 'schedule_viewing' &&
                i.status !== 'stay_confirmed' &&
                i.status !== 'cancelled_by_renter' &&
                i.status !== 'declined'
            );
            const cancelledInquiries = inquiries.filter(
              (i) => i.status === 'cancelled_by_renter' || i.status === 'declined'
            );

            const segments: { key: InquirySegment; label: string; count: number }[] = [
              { key: 'all', label: 'All', count: inquiries.length },
              { key: 'confirmed', label: 'Confirmed', count: confirmedInquiries.length },
              { key: 'scheduled', label: 'Viewing', count: scheduledInquiries.length },
              { key: 'direct_message', label: 'Messages', count: directMessageInquiries.length },
              { key: 'cancel', label: 'Cancelled', count: cancelledInquiries.length },
            ];

            return (
              <div className="bg-[#F6F9FB] p-1 rounded-xl border border-[#EAF2F8] grid grid-cols-2 sm:grid-cols-5 gap-1">
                {segments.map((seg) => (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() => setInquirySegment(seg.key)}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      inquirySegment === seg.key
                        ? 'bg-white text-[#1B365D] shadow-xs border border-[#CFDEEA]'
                        : 'text-[#4A6B82] hover:text-[#1B365D]'
                    }`}
                  >
                    <span>{seg.label}</span>
                    <span className="text-[11px] text-[#8C9E92]">{seg.count}</span>
                  </button>
                ))}
              </div>
            );
          })()}

          {inquiries.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#4A6B82] bg-[#F6F9FB] rounded-xl border border-[#EAF2F8]">
              No viewing requests sent yet. Browse properties on Home to schedule a viewing.
            </div>
          ) : (
            (() => {
              const displayed = inquiries.filter((inq) => {
                if (inquirySegment === 'confirmed') return inq.status === 'stay_confirmed';
                if (inquirySegment === 'scheduled')
                  return (
                    inq.type === 'schedule_viewing' &&
                    inq.status !== 'stay_confirmed' &&
                    inq.status !== 'cancelled_by_renter' &&
                    inq.status !== 'declined'
                  );
                if (inquirySegment === 'direct_message')
                  return (
                    inq.type !== 'schedule_viewing' &&
                    inq.status !== 'stay_confirmed' &&
                    inq.status !== 'cancelled_by_renter' &&
                    inq.status !== 'declined'
                  );
                if (inquirySegment === 'cancel')
                  return inq.status === 'cancelled_by_renter' || inq.status === 'declined';
                return true;
              });

              if (displayed.length === 0) {
                return (
                  <div className="p-6 bg-[#F6F9FB] rounded-xl border border-[#EAF2F8] text-center text-xs text-[#4A6B82]">
                    No requests in this filter. Select All to see your viewing requests.
                  </div>
                );
              }

              return (
                <div className="space-y-3">
                  {displayed.map((inq) => {
                    const isConfirmed = inq.status === 'stay_confirmed';
                    const isDeclined = inq.status === 'declined';
                    const isCancelled = inq.status === 'cancelled_by_renter';
                    const isViewing = inq.type === 'schedule_viewing';

                    return (
                      <div
                        key={inq.id}
                        className={`p-4 rounded-xl border bg-white space-y-2.5 text-xs ${
                          isConfirmed
                            ? 'border-emerald-200 border-l-4 border-l-emerald-500'
                            : isDeclined || isCancelled
                            ? 'border-rose-200 border-l-4 border-l-rose-400'
                            : isViewing
                            ? 'border-[#CFDEEA] border-l-4 border-l-[#4682B4]'
                            : 'border-[#CFDEEA] border-l-4 border-l-indigo-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-bold text-[#1B365D]">
                            {isConfirmed
                              ? 'Stay Confirmed'
                              : isDeclined
                              ? 'Declined by You'
                              : isCancelled
                              ? 'Cancelled'
                              : isViewing
                              ? 'Scheduled Viewing'
                              : 'Direct Message'}
                            {inq.hostReply ? ' · Host replied' : ''}
                          </span>
                          <span className="text-[11px] text-[#8C9E92]">
                            {new Date(inq.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-sm text-[#1B365D]">
                              <MapPin className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
                              <span>{inq.listingTitle}</span>
                            </div>
                            {inq.listingAddress && (
                              <p className="text-[#4A6B82] text-[11px] pl-5 mt-0.5">{inq.listingAddress}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap text-[11px] text-[#4A6B82]">
                            {inq.preferredViewingDate && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#4682B4]" />
                                <span>
                                  {inq.preferredViewingDate}
                                  {inq.preferredViewingTime ? ` at ${inq.preferredViewingTime}` : ''}
                                </span>
                              </span>
                            )}
                            {inq.roomName && isConfirmed && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <Bed className="w-3 h-3" />
                                <span>{inq.roomName}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {(isViewing || isConfirmed) && !isDeclined && !isCancelled && (
                          <VisitDayChecklist inquiryId={inq.id} />
                        )}

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setActiveMessageInquiry(inq)}
                            className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] font-semibold text-xs transition cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#4682B4]" />
                            <span>View Message</span>
                          </button>

                          <div className="flex items-center gap-2">
                            {isConfirmed ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenUpdateRequest(inq, 'inquire_again')}
                                  className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                                >
                                  Change to Inquiry
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenUpdateRequest(inq, 'decline')}
                                  className="py-1 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                                >
                                  Decline Stay
                                </button>
                              </>
                            ) : !isDeclined && !isCancelled ? (
                              <button
                                type="button"
                                onClick={() => handleOpenUpdateRequest(inq, 'decline')}
                                className="py-1 px-2.5 text-[#4A6B82] hover:text-rose-700 text-[11px] font-semibold transition cursor-pointer"
                              >
                                Cancel Request
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">Closed</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()
          )}

          <InquiryMessageModal
            isOpen={!!activeMessageInquiry}
            inquiry={activeMessageInquiry}
            isHost={false}
            currentUserId={liveUser.id}
            onClose={() => setActiveMessageInquiry(null)}
            onCancelRequest={(inq, action) =>
              handleOpenUpdateRequest(inq, action === 'inquire_again' ? 'inquire_again' : 'decline')
            }
          />
        </div>
      )}

      {/* Update Request Modal */}
      {activeUpdatingInq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-[#CFDEEA] my-auto">
            <div className="flex items-center justify-between border-b border-[#EAF2F8] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#1B365D]">
                  {updateType === 'decline' ? 'Decline Confirmed Stay' : 'Change to General Inquiry'}
                </h3>
                <span className="text-[11px] text-[#4A6B82] block">{activeUpdatingInq.listingTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveUpdatingInq(null)}
                className="p-1 text-[#8C9E92] hover:text-[#1B365D] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
              The host will be notified immediately.
              {activeUpdatingInq.bedDeducted && (
                <strong className="block mt-1">
                  The reserved bed in {activeUpdatingInq.roomName || 'your room'} will be released.
                </strong>
              )}
            </div>

            {updateType === 'decline' ? (
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-[#1B365D]">Select a reason:</label>
                <div className="space-y-1.5">
                  {[
                    'Found another boarding house',
                    'My school / work schedule changed',
                    'Commute or location concerns',
                    'Budget / financial adjustment',
                    'Other reason',
                  ].map((preset) => (
                    <label
                      key={preset}
                      className="flex items-center gap-2 p-2 rounded-lg border border-[#CFDEEA] hover:bg-[#F6F9FB] cursor-pointer text-xs text-[#1B365D]"
                    >
                      <input
                        type="radio"
                        name="decline_reason"
                        value={preset}
                        checked={declineReasonPreset === preset}
                        onChange={() => setDeclineReasonPreset(preset)}
                        className="accent-[#1B365D]"
                      />
                      <span>{preset}</span>
                    </label>
                  ))}
                </div>
                <textarea
                  rows={2}
                  placeholder="Optional note for the host..."
                  value={customReasonNote}
                  onChange={(e) => setCustomReasonNote(e.target.value)}
                  className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#1B365D]"
                />
              </div>
            ) : (
              <textarea
                rows={3}
                placeholder="Ask the host a question before finalizing..."
                value={customReasonNote}
                onChange={(e) => setCustomReasonNote(e.target.value)}
                className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#1B365D]"
              />
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveUpdatingInq(null)}
                className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteUpdateRequest}
                className={`flex-1 h-10 text-white rounded-xl text-xs font-bold transition cursor-pointer ${
                  updateType === 'decline'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#1B365D] hover:bg-[#132846]'
                }`}
              >
                {updateType === 'decline' ? 'Confirm Decline' : 'Update to Inquiry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        currentUser={liveUser}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveProfileRevisions}
      />

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-rose-200 text-center my-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#1B365D]">
              Delete {isHost ? 'Host' : 'Renter'} Profile?
            </h3>
            <p className="text-xs text-[#4A6B82] leading-relaxed">
              This removes your profile record and signs you out back to guest mode.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 h-10 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Become a Host Confirmation Modal */}
      {showBecomeHostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-[#CFDEEA] text-center my-auto">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF2F8] text-[#1B365D] flex items-center justify-center mx-auto">
              <Building className="w-6 h-6 text-[#4682B4]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1B365D]">Switch to a Host Account?</h3>
              <p className="text-xs text-[#4A6B82] mt-1.5 leading-relaxed">
                Your profile will be upgraded to Host so you can add listings, update room availability, and reply to inquiries.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={isUpgradingToHost}
                onClick={() => setShowBecomeHostModal(false)}
                className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpgradingToHost}
                onClick={handleConfirmBecomeHost}
                className="flex-1 h-10 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isUpgradingToHost && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isUpgradingToHost ? 'Switching...' : 'Become a Host'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
