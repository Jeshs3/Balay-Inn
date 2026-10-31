import React, { useState, useEffect } from 'react';
import { 
  User, Shield, Calendar, Heart, Building, 
  MapPin, Clock, LogOut, CheckCircle2, ChevronRight, 
  Sparkles, Lock, MessageSquare, Info, Pencil, Trash2, AlertTriangle,
  Bell, Check, X, AlertCircle, RefreshCw, Bed, Phone
} from 'lucide-react';
import { UserProfile, UserRole, Inquiry } from '../types';
import { storageService } from '../services/storage';
import { getAvatarUrl } from '../utils/characterAvatars';
import { EditProfileModal } from '../components/EditProfileModal';
import { InquiryMessageModal } from '../components/InquiryMessageModal';
import { formatCapitalizedName } from '../utils/nameFormatter';

interface Props {
  currentUser: UserProfile;
  savedCount: number;
  onRoleChanged: (newRole: UserRole) => void;
  onLogout?: () => void;
  onDeleteProfile?: () => void;
  onUpdateUser?: (updated: UserProfile) => void;
  onOpenSavedTab: () => void;
  onOpenHostDashboard: () => void;
  onOpenAdminPortal: () => void;
  onTriggerSignIn: () => void;
  onResetData: () => void;
  onOpenRolePrompt?: () => void;
  onRefresh?: () => void;
}

export const ProfileView: React.FC<Props> = ({
  currentUser,
  savedCount,
  onLogout,
  onDeleteProfile,
  onUpdateUser,
  onOpenSavedTab,
  onTriggerSignIn,
  onOpenRolePrompt,
  onRefresh,
}) => {
  const [inquiries, setInquiries] = useState<Inquiry[]>(() => 
    storageService.getInquiriesForUser(currentUser.id, currentUser.role)
  );

  const reloadInquiries = () => {
    setInquiries(storageService.getInquiriesForUser(currentUser.id, currentUser.role));
  };

  useEffect(() => {
    reloadInquiries();
  }, [currentUser.id, currentUser.role]);

  type InquirySegment = 'all' | 'confirmed' | 'scheduled' | 'direct_message' | 'cancel';
  const [inquirySegment, setInquirySegment] = useState<InquirySegment>('all');
  const [activeMessageInquiry, setActiveMessageInquiry] = useState<Inquiry | null>(null);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Host properties count (if host)
  const hostListingsCount = React.useMemo(() => {
    if (currentUser.role !== 'host') return 0;
    return storageService.getListings('host', currentUser.id).filter(l => l.hostId === currentUser.id || !l.isIllustrativeDemo).length;
  }, [currentUser.role, currentUser.id]);

  // Renter Update Inquiry Modal State
  const [activeUpdatingInq, setActiveUpdatingInq] = useState<Inquiry | null>(null);
  const [updateType, setUpdateType] = useState<'decline' | 'inquire_again'>('decline');
  const [declineReasonPreset, setDeclineReasonPreset] = useState('Found another boarding house');
  const [customReasonNote, setCustomReasonNote] = useState('');
  const [actionSuccessToast, setActionSuccessToast] = useState<string | null>(null);

  const handleOpenUpdateRequest = (inquiry: Inquiry, type: 'decline' | 'inquire_again') => {
    setActiveUpdatingInq(inquiry);
    setUpdateType(type);
    setDeclineReasonPreset(type === 'decline' ? 'Found another boarding house' : '');
    setCustomReasonNote('');
  };

  const handleDismissRenterNotif = (inquiryId: string) => {
    try {
      storageService.dismissInquiryNotification(inquiryId, 'renter');
      reloadInquiries();
    } catch (err: any) {
      console.warn('Error dismissing notification:', err);
    }
  };

  const handleExecuteUpdateRequest = () => {
    if (!activeUpdatingInq) return;

    try {
      const finalNote = updateType === 'decline'
        ? (customReasonNote.trim() || declineReasonPreset)
        : (customReasonNote.trim() || 'Renter changed request to general inquiry.');

      storageService.renterUpdateInquiry(
        activeUpdatingInq.id,
        updateType === 'decline' ? 'decline' : 'inquire_again',
        currentUser,
        finalNote
      );

      reloadInquiries();
      if (onRefresh) onRefresh();

      setActionSuccessToast(
        updateType === 'decline'
          ? `✓ Stay successfully declined. The host was notified and 1 bed has been made available again!`
          : `✓ Updated to inquiry. The host was notified and the bed reservation was released.`
      );
      setTimeout(() => setActionSuccessToast(null), 5000);

      setActiveUpdatingInq(null);
    } catch (err: any) {
      alert(err.message || 'Failed to update request');
    }
  };

  // Check if there are active notifications for renter
  const unreadRenterNotifs = inquiries.filter(i => i.renterNotified);

  const avatarUrl = getAvatarUrl(currentUser.avatar, currentUser.role);

  const handleSaveProfileRevisions = (updatedData: {
    name: string;
    phone: string;
    isPhoneVerified: boolean;
    avatar: string;
    characterId: string;
  }) => {
    if (onUpdateUser) {
      const updated: UserProfile = {
        ...currentUser,
        name: updatedData.name,
        phone: updatedData.phone,
        isPhoneVerified: updatedData.isPhoneVerified,
        avatar: updatedData.avatar,
        characterId: updatedData.characterId,
      };
      onUpdateUser(updated);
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

  // ==========================================
  // GUEST MODE: NO PROFILE PAGE, ONLY SIGN IN
  // ==========================================
  if (currentUser.role === 'guest') {
    return (
      <div className="p-8 bg-white rounded-3xl border border-[#CFDEEA] text-center max-w-md mx-auto my-6 space-y-4 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-[#EAF2F8] text-[#1B365D] flex items-center justify-center mx-auto">
          <User className="w-7 h-7 text-[#4682B4]" />
        </div>
        <div>
          <h2 className="text-lg font-black text-[#1B365D]">Guest Explorer Mode</h2>
          <p className="text-xs text-[#4A6B82] mt-1 leading-relaxed">
            Guest mode does not have a profile page. Sign in to manage your viewing appointments, contact details, and account settings.
          </p>
        </div>
        <button
          onClick={onOpenRolePrompt || onTriggerSignIn}
          className="w-full py-3 px-4 bg-[#4682B4] hover:bg-[#1B365D] active:bg-[#132846] text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer flex items-center justify-center gap-2"
        >
          <span>Sign In as Renter or Host</span>
        </button>
      </div>
    );
  }

  // ==========================================
  // HOST PROFILE
  // ==========================================
  if (currentUser.role === 'host') {
    return (
      <div className="space-y-5 pb-12 pt-1">
        {/* Simple Host Profile Card */}
        <div className="bg-white p-6 rounded-3xl border border-[#CFDEEA] shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-2xl overflow-hidden border border-[#CFDEEA] shrink-0">
                <img src={avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-extrabold text-xl text-[#1B365D]">{formatCapitalizedName(currentUser.name)}</h2>
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 uppercase">
                    Host
                  </span>
                </div>
                <p className="text-xs text-[#4A6B82] mt-0.5">{currentUser.email || 'carlos.mendoza@lapulapu-host.ph'}</p>
                <div className="flex items-center gap-2 mt-1">
                  {currentUser.phone && (
                    <span className="text-xs text-[#8C9E92]">{currentUser.phone}</span>
                  )}
                  {currentUser.isPhoneVerified ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Phone Verified</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditModalOpen(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-300 hover:bg-amber-100 cursor-pointer transition-colors"
                      title="Verify your mobile phone via SMS OTP"
                    >
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      <span>Unverified · Verify via SMS</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Direct Top Actions */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="py-2 px-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-[#4682B4]" />
                <span>Edit Profile</span>
              </button>
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="py-2 px-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              )}
            </div>
          </div>

          {/* Simple Host Stats */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#EAF2F8]">
            <div className="p-4 bg-[#F6F9FB] rounded-2xl border border-[#EAF2F8]">
              <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Added Properties</span>
              <span className="text-xl font-black text-[#1B365D]">{hostListingsCount}</span>
            </div>
            <div className="p-4 bg-[#F6F9FB] rounded-2xl border border-[#EAF2F8]">
              <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Tenant Inquiries</span>
              <span className="text-xl font-black text-blue-700">{inquiries.length}</span>
            </div>
          </div>

          {/* Danger Zone: Delete Profile */}
          <div className="pt-3 border-t border-[#EAF2F8] flex justify-end">
            <button
              onClick={() => setShowDeleteModal(true)}
              className="py-2 px-3.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-600" />
              <span>Delete Profile</span>
            </button>
          </div>
        </div>

        {/* Edit Profile Modal */}
        <EditProfileModal
          isOpen={isEditModalOpen}
          currentUser={currentUser}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveProfileRevisions}
        />

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-red-200 text-center animate-in zoom-in-95 duration-200">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-[#1B365D]">Delete Host Profile?</h3>
              <p className="text-xs text-[#4A6B82] leading-relaxed">
                This will wipe your account profile and return you to the guest splash screen.
              </p>
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  Delete Profile
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // RENTER PROFILE
  // ==========================================
  return (
    <div className="space-y-5 pb-12 pt-1">
      {/* Account Profile Card */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-[#CFDEEA] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl bg-[#EAF2F8] text-[#1B365D] flex items-center justify-center font-bold text-xl overflow-hidden border border-[#CFDEEA] shrink-0">
              <img src={avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-lg sm:text-xl text-[#1B365D]">{formatCapitalizedName(currentUser.name)}</h2>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EAF2F8] text-[#4682B4] border border-[#4682B4] uppercase">
                  Renter
                </span>
              </div>
              <p className="text-xs text-[#4A6B82] mt-0.5">
                {currentUser.email || 'renter@balayinn.ph'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                {currentUser.phone && (
                  <span className="text-xs text-[#8C9E92]">{currentUser.phone}</span>
                )}
                {currentUser.isPhoneVerified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Phone Verified</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-300 hover:bg-amber-100 cursor-pointer transition-colors"
                    title="Verify your mobile phone via SMS OTP"
                  >
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                    <span>Unverified · Verify via SMS</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="py-2 px-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-[#4682B4]" />
              <span>Edit Profile</span>
            </button>
            {onLogout && (
              <button
                onClick={onLogout}
                className="py-2 px-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}
          </div>
        </div>

        {/* Stats Grid for Renter */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#EAF2F8]">
          <button
            onClick={onOpenSavedTab}
            className="p-3.5 bg-[#F6F9FB] hover:bg-[#F3F7F4] rounded-2xl border border-[#EAF2F8] text-left transition-colors flex items-center justify-between cursor-pointer"
          >
            <div>
              <span className="text-[10px] text-[#4A6B82] font-semibold uppercase block">Saved Places</span>
              <span className="text-xl font-extrabold text-[#1B365D]">{savedCount}</span>
            </div>
            <Heart className="w-5 h-5 text-[#EF4444]" />
          </button>

          <div className="p-3.5 bg-[#F6F9FB] rounded-2xl border border-[#EAF2F8] text-left flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#4A6B82] font-semibold uppercase block">Inquiries Sent</span>
              <span className="text-xl font-extrabold text-[#1B365D]">{inquiries.length}</span>
            </div>
            <Calendar className="w-5 h-5 text-[#4682B4]" />
          </div>
        </div>

        {/* Delete Profile option */}
        <div className="pt-3 border-t border-[#EAF2F8] flex justify-end">
          <button
            onClick={() => setShowDeleteModal(true)}
            className="py-2 px-3.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-600" />
            <span>Delete Profile</span>
          </button>
        </div>
      </div>

      {/* Success Feedback Toast */}
      {actionSuccessToast && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-3xl text-xs font-bold text-emerald-900 shadow-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessToast}</span>
          </div>
          <button
            onClick={() => setActionSuccessToast(null)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Renter Inquiries & Scheduled Viewings */}
      <div className="bg-white p-5 rounded-3xl border border-[#CFDEEA] shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#4682B4]" />
            <h3 className="font-extrabold text-sm text-[#1B365D]">Your Viewing Requests &amp; Inquiries</h3>
          </div>
          <button
            type="button"
            onClick={reloadInquiries}
            className="p-1.5 hover:bg-[#F6F9FB] text-[#4A6B82] rounded-xl transition cursor-pointer"
            title="Refresh inquiries"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Notifications Alert Banner for Renter */}
        {unreadRenterNotifs.length > 0 && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl space-y-2.5 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="text-base animate-bounce">🎉</span>
              <h4 className="font-extrabold text-xs text-emerald-950 uppercase tracking-wide">
                Host Confirmed Your Stay!
              </h4>
            </div>
            <div className="space-y-2">
              {unreadRenterNotifs.map(notifInq => (
                <div key={notifInq.id} className="p-3 bg-white rounded-xl border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs">
                  <div>
                    <span className="font-bold text-[#1B365D] block">{notifInq.listingTitle}</span>
                    <p className="text-emerald-800 leading-snug">{notifInq.renterNotificationMessage}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDismissRenterNotif(notifInq.id)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition cursor-pointer shrink-0 shadow-2xs"
                  >
                    Got It / Mark as Read
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Organized Segments: Confirmed, Scheduled Viewing, Direct Message, Cancel */}
        {(() => {
          const confirmedInquiries = inquiries.filter(i => i.status === 'stay_confirmed');
          const scheduledInquiries = inquiries.filter(i => i.type === 'schedule_viewing' && i.status !== 'stay_confirmed' && i.status !== 'cancelled_by_renter' && i.status !== 'declined');
          const directMessageInquiries = inquiries.filter(i => i.type !== 'schedule_viewing' && i.status !== 'stay_confirmed' && i.status !== 'cancelled_by_renter' && i.status !== 'declined');
          const cancelledInquiries = inquiries.filter(i => i.status === 'cancelled_by_renter' || i.status === 'declined');

          return (
            <div className="bg-[#F6F9FB] p-1.5 rounded-2xl border border-[#CFDEEA]">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {/* All Segment */}
                <button
                  type="button"
                  onClick={() => setInquirySegment('all')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inquirySegment === 'all'
                      ? 'bg-[#1B365D] text-white shadow-xs'
                      : 'text-[#4A6B82] hover:bg-white'
                  }`}
                >
                  <span>All</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    inquirySegment === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {inquiries.length}
                  </span>
                </button>

                {/* Confirmed Segment */}
                <button
                  type="button"
                  onClick={() => setInquirySegment('confirmed')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inquirySegment === 'confirmed'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-[#4A6B82] hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Confirmed</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    inquirySegment === 'confirmed' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {confirmedInquiries.length}
                  </span>
                </button>

                {/* Scheduled Viewing Segment */}
                <button
                  type="button"
                  onClick={() => setInquirySegment('scheduled')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inquirySegment === 'scheduled'
                      ? 'bg-[#4682B4] text-white shadow-xs'
                      : 'text-[#4A6B82] hover:bg-sky-50 hover:text-sky-800'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-sky-500" />
                  <span className="truncate">Scheduled Viewing</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    inquirySegment === 'scheduled' ? 'bg-white/20 text-white' : 'bg-sky-100 text-sky-800'
                  }`}>
                    {scheduledInquiries.length}
                  </span>
                </button>

                {/* Direct Message Segment */}
                <button
                  type="button"
                  onClick={() => setInquirySegment('direct_message')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inquirySegment === 'direct_message'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-[#4A6B82] hover:bg-indigo-50 hover:text-indigo-800'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="truncate">Direct Message</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    inquirySegment === 'direct_message' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800'
                  }`}>
                    {directMessageInquiries.length}
                  </span>
                </button>

                {/* Cancel Segment */}
                <button
                  type="button"
                  onClick={() => setInquirySegment('cancel')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inquirySegment === 'cancel'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'text-[#4A6B82] hover:bg-rose-50 hover:text-rose-800'
                  }`}
                >
                  <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>Cancel</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    inquirySegment === 'cancel' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-800'
                  }`}>
                    {cancelledInquiries.length}
                  </span>
                </button>
              </div>
            </div>
          );
        })()}

        {inquiries.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#4A6B82] bg-[#F6F9FB] rounded-2xl border border-[#EAF2F8]">
            No viewing requests sent yet. Swipe through boarding houses on Home to inquire directly with verified hosts.
          </div>
        ) : (
          (() => {
            const displayed = inquiries.filter(inq => {
              if (inquirySegment === 'confirmed') return inq.status === 'stay_confirmed';
              if (inquirySegment === 'scheduled') return inq.type === 'schedule_viewing' && inq.status !== 'stay_confirmed' && inq.status !== 'cancelled_by_renter' && inq.status !== 'declined';
              if (inquirySegment === 'direct_message') return inq.type !== 'schedule_viewing' && inq.status !== 'stay_confirmed' && inq.status !== 'cancelled_by_renter' && inq.status !== 'declined';
              if (inquirySegment === 'cancel') return inq.status === 'cancelled_by_renter' || inq.status === 'declined';
              return true;
            });

            if (displayed.length === 0) {
              return (
                <div className="p-6 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] text-center text-xs text-[#4A6B82] space-y-1">
                  <p className="font-semibold">No requests found in this segment ({inquirySegment.replace('_', ' ')}).</p>
                  <p className="text-[11px] text-slate-400">Select "All" to view all your sent viewing appointments and messages.</p>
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
                      className={`p-4 rounded-3xl border bg-white shadow-2xs hover:shadow-xs transition-all space-y-3 text-xs ${
                        isConfirmed 
                          ? 'border-emerald-300 border-l-4 border-l-emerald-500' 
                          : isDeclined || isCancelled
                          ? 'border-rose-200 border-l-4 border-l-rose-400'
                          : isViewing
                          ? 'border-sky-300 border-l-4 border-l-[#4682B4]'
                          : 'border-[#CFDEEA] border-l-4 border-l-indigo-500'
                      }`}
                    >
                      {/* Top status & date row */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isConfirmed ? (
                            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Stay Confirmed (Bed Reserved)</span>
                            </span>
                          ) : isDeclined || isCancelled ? (
                            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300 flex items-center gap-1">
                              <AlertCircle className="w-3 h-3 text-rose-600" />
                              <span>{isDeclined ? 'Declined by You' : 'Cancelled'}</span>
                            </span>
                          ) : isViewing ? (
                            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-100 text-[#1B365D] border border-sky-300 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[#4682B4]" />
                              <span>Scheduled Viewing</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-900 border border-indigo-200 flex items-center gap-1">
                              <MessageSquare className="w-3 h-3 text-indigo-600" />
                              <span>Direct Message</span>
                            </span>
                          )}

                          {inq.hostReply && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                              ✓ Host Replied
                            </span>
                          )}
                        </div>

                        <span className="text-[10px] text-[#8C9E92]">
                          {new Date(inq.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>

                      {/* Property Info Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5">
                        <div>
                          <div className="flex items-center gap-1.5 font-extrabold text-sm text-[#1B365D]">
                            <MapPin className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
                            <span>{inq.listingTitle}</span>
                          </div>
                          {inq.listingAddress && (
                            <p className="text-[#4A6B82] text-[11px] pl-5 mt-0.5">{inq.listingAddress}</p>
                          )}
                        </div>

                        {/* Viewing / Room Context Chips */}
                        <div className="flex items-center sm:justify-end gap-1.5 flex-wrap">
                          {inq.preferredViewingDate && (
                            <span className="text-[10px] font-semibold text-[#4682B4] bg-[#EAF2F8] px-2 py-0.5 rounded-lg border border-[#CFDEEA] flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>{inq.preferredViewingDate} {inq.preferredViewingTime ? `at ${inq.preferredViewingTime}` : ''}</span>
                            </span>
                          )}
                          {inq.roomName && isConfirmed && (
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 flex items-center gap-1">
                              <Bed className="w-3 h-3" />
                              <span>{inq.roomName}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions & Clickable Message Icon Row */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                        {/* Clickable Message Icon Button (Requirement 2) */}
                        <button
                          type="button"
                          onClick={() => setActiveMessageInquiry(inq)}
                          className="inline-flex items-center gap-2 py-1.5 px-3 rounded-xl bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] hover:border-[#4682B4] font-bold text-xs transition cursor-pointer group shadow-2xs"
                          title="Click to view message and host reply"
                          aria-label={`View message for ${inq.listingTitle}`}
                        >
                          <MessageSquare className="w-4 h-4 text-[#4682B4] group-hover:scale-110 transition-transform" />
                          <span>View Message</span>
                          {inq.hostReply ? (
                            <span className="w-2 h-2 rounded-full bg-emerald-500" title="Host replied" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-slate-300" title="Sent to host" />
                          )}
                        </button>

                        {/* Renter Actions: Cancel or Change */}
                        <div className="flex items-center gap-2">
                          {isConfirmed ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenUpdateRequest(inq, 'inquire_again')}
                                className="py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-[11px] font-bold transition cursor-pointer"
                              >
                                Change to Inquiry
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenUpdateRequest(inq, 'decline')}
                                className="py-1 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-xl text-[11px] font-bold transition cursor-pointer"
                              >
                                Decline Stay
                              </button>
                            </div>
                          ) : !isDeclined && !isCancelled ? (
                            <button
                              type="button"
                              onClick={() => handleOpenUpdateRequest(inq, 'decline')}
                              className="py-1 px-3 text-[#4A6B82] hover:text-rose-700 text-[11px] font-semibold transition cursor-pointer"
                            >
                              Cancel Request
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Closed</span>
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

        {/* Dedicated Message Viewer Modal (Opens when message icon is clicked) */}
        <InquiryMessageModal
          isOpen={!!activeMessageInquiry}
          inquiry={activeMessageInquiry}
          isHost={false}
          onClose={() => setActiveMessageInquiry(null)}
          onCancelRequest={(inq, action) => handleOpenUpdateRequest(inq, action === 'inquire_again' ? 'inquire_again' : 'decline')}
        />
      </div>

      {/* Renter Update Request Modal (Decline Stay or Change to Inquiry) */}
      {activeUpdatingInq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#CFDEEA] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[#EAF2F8] pb-3">
              <div className="flex items-center gap-2">
                {updateType === 'decline' ? (
                  <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                )}
                <div>
                  <h3 className="text-sm font-extrabold text-[#1B365D]">
                    {updateType === 'decline' ? 'Decline Confirmed Stay' : 'Change to General Inquiry'}
                  </h3>
                  <span className="text-[11px] text-[#4A6B82] block">
                    {activeUpdatingInq.listingTitle}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveUpdatingInq(null)}
                className="p-1 text-[#8C9E92] hover:text-[#1B365D] rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Explanation Notice */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-1">
              <span className="font-extrabold block text-amber-950">
                ⚠️ What happens next:
              </span>
              <p className="leading-relaxed">
                The host will be notified immediately. 
                {activeUpdatingInq.bedDeducted && (
                  <strong className="text-amber-950 block mt-0.5">
                    ✓ The 1 bed currently reserved in {activeUpdatingInq.roomName || 'your room'} will be made available again for other boarders!
                  </strong>
                )}
              </p>
            </div>

            {/* If Declining: Reason selection */}
            {updateType === 'decline' ? (
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-[#1B365D]">
                  Select reason for declining:
                </label>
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
                      className="flex items-center gap-2 p-2 rounded-xl border border-[#CFDEEA] hover:bg-[#F6F9FB] cursor-pointer text-xs text-[#1B365D] font-medium"
                    >
                      <input
                        type="radio"
                        name="decline_reason"
                        value={preset}
                        checked={declineReasonPreset === preset}
                        onChange={() => setDeclineReasonPreset(preset)}
                        className="accent-[#4682B4]"
                      />
                      <span>{preset}</span>
                    </label>
                  ))}
                </div>

                <div className="space-y-1 pt-1">
                  <label className="block text-[11px] font-bold text-[#4A6B82]">
                    Optional message or notes for the host:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Thank you for accommodating me, but I found a place closer to my school..."
                    value={customReasonNote}
                    onChange={(e) => setCustomReasonNote(e.target.value)}
                    className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4]"
                  />
                </div>
              </div>
            ) : (
              /* If Changing to Inquiry */
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1B365D]">
                  What question would you like to ask the host?
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Hello host! I am still inquiring about the curfew hours and WiFi line before finalizing my decision..."
                  value={customReasonNote}
                  onChange={(e) => setCustomReasonNote(e.target.value)}
                  className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4]"
                />
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveUpdatingInq(null)}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteUpdateRequest}
                className={`flex-1 py-2.5 px-4 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                  updateType === 'decline'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#1B365D] hover:bg-[#132846]'
                }`}
              >
                {updateType === 'decline' ? 'Confirm Decline & Release Bed' : 'Update to Inquiry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        currentUser={currentUser}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveProfileRevisions}
      />

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-red-200 text-center animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-[#1B365D]">Delete Renter Profile?</h3>
            <p className="text-xs text-[#4A6B82] leading-relaxed">
              This will wipe your profile data, inquiry history, and saved properties. You will return to the guest splash screen.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
