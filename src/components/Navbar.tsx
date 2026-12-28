import React, { useState, useRef, useEffect } from 'react';
import { 
  MapPin, User, Building, Shield, Search, ChevronDown, 
  LogOut, CheckCircle2, Pencil, Trash2, AlertTriangle, X, Bell
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { EditProfileModal } from './EditProfileModal';
import { getAvatarUrl } from '../utils/characterAvatars';
import { formatCapitalizedName } from '../utils/nameFormatter';
import { BalayInnLogo } from './icons/BalayInnLogo';

interface Props {
  currentLocationName: string;
  currentUser: UserProfile;
  onOpenLocationModal: () => void;
  onOpenRolePrompt: () => void;
  onLogoClick?: () => void;
  onRoleChanged?: (role: UserRole) => void;
  onLogout?: () => void;
  onDeleteProfile?: () => void;
  onUpdateUser?: (updated: UserProfile) => void;
  onOpenScamGuide: () => void;
  onOpenAdminPortal?: () => void;
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
}

export const Navbar: React.FC<Props> = ({
  currentLocationName,
  currentUser,
  onOpenLocationModal,
  onOpenRolePrompt,
  onLogoClick,
  onRoleChanged,
  onLogout,
  onDeleteProfile,
  onUpdateUser,
  onOpenAdminPortal,
  unreadNotificationsCount = 0,
  onOpenNotifications,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Professional role color tokens
  const roleStyles: Record<UserRole, { badge: string; dot: string; label: string }> = {
    renter: {
      badge: 'bg-sky-50 text-sky-800 border-sky-200/80',
      dot: 'bg-sky-500',
      label: 'Renter',
    },
    host: {
      badge: 'bg-blue-50 text-blue-800 border-blue-200/80',
      dot: 'bg-blue-600',
      label: 'Host',
    },
    admin: {
      badge: 'bg-purple-50 text-purple-800 border-purple-200/80',
      dot: 'bg-purple-600',
      label: 'Admin',
    },
    guest: {
      badge: 'bg-slate-100 text-slate-700 border-slate-200/80',
      dot: 'bg-slate-400',
      label: 'Guest',
    },
  };

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return <Shield className="w-3.5 h-3.5 text-purple-700" />;
      case 'host':
        return <Building className="w-3.5 h-3.5 text-blue-700" />;
      case 'renter':
        return <User className="w-3.5 h-3.5 text-sky-700" />;
      case 'guest':
      default:
        return <Search className="w-3.5 h-3.5 text-slate-600" />;
    }
  };

  const handleLogoutClick = () => {
    setIsMenuOpen(false);
    if (onLogout) {
      onLogout();
    } else if (onRoleChanged) {
      onRoleChanged('guest');
    }
  };

  const handleConfirmDelete = () => {
    setShowDeleteConfirm(false);
    if (onDeleteProfile) {
      onDeleteProfile();
    }
  };

  const handleSaveProfileRevisions = (updatedData: Partial<UserProfile>, skipRemoteUpsert = false) => {
    if (onUpdateUser) {
      const updated: UserProfile = {
        ...currentUser,
        name: updatedData.name || currentUser.name,
        email: updatedData.email ?? currentUser.email,
        phone: updatedData.phone ?? currentUser.phone,
        isEmailVerified: updatedData.isEmailVerified ?? currentUser.isEmailVerified,
        emailVerifiedAt: updatedData.emailVerifiedAt ?? currentUser.emailVerifiedAt,
        avatar: updatedData.avatar ?? currentUser.avatar,
        characterId: updatedData.characterId ?? currentUser.characterId,
        privacyPreferences: {
          ...currentUser.privacyPreferences,
          ...(updatedData.privacyPreferences || {}),
        },
      };
      (onUpdateUser as any)(updated, skipRemoteUpsert);
    }
  };

  const currentRoleStyle = roleStyles[currentUser.role] || roleStyles.guest;
  const avatarUrl = getAvatarUrl(currentUser.avatar, currentUser.role);

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#CFDEEA] px-4 sm:px-6 lg:px-8 py-2.5 transition-colors">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">

          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={onLogoClick}
            className="flex items-center gap-2.5 text-left rounded-xl hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            title="Balay-Inn home"
          >
            <BalayInnLogo size={34} className="rounded-lg" />
            <span className="font-bold text-base text-[#1B365D] tracking-tight whitespace-nowrap">
              Balay-Inn
            </span>
          </button>

          {/* Location Selector */}
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F6F9FB] hover:bg-[#EAF2F8] border border-[#CFDEEA] text-xs font-semibold text-[#1B365D] transition-colors truncate max-w-[160px] sm:max-w-none cursor-pointer"
            title="Change location"
          >
            <MapPin className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
            <span className="truncate">{currentLocationName.split(',')[0]}</span>
            <ChevronDown className="w-3 h-3 text-[#6F8796] shrink-0" />
          </button>

          {/* Top-Right: Sign In (guest) or Account Menu + Host Notifications Bell */}
          {currentUser.role === 'guest' ? (
            <button
              type="button"
              onClick={onOpenRolePrompt}
              className="flex items-center gap-2 px-4 py-2 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="Sign in to your account"
            >
              <User className="w-3.5 h-3.5 text-sky-200" />
              <span>Sign in</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="flex items-center gap-2.5 p-1.5 sm:px-3 sm:py-1.5 bg-white hover:bg-slate-50 active:bg-slate-100 rounded-2xl border border-slate-200 shadow-xs transition-all cursor-pointer group"
                  aria-expanded={isMenuOpen}
                >
                {/* Character Avatar with Live Presence Indicator */}
                <div className="relative">
                  <div className="w-7 h-7 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={currentUser.name}
                        onError={(e) => {
                          const fallback = getAvatarUrl(undefined, currentUser.role);
                          if ((e.currentTarget as HTMLImageElement).src !== fallback) {
                            (e.currentTarget as HTMLImageElement).src = fallback;
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getRoleIcon(currentUser.role)
                    )}
                  </div>
                  <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${currentRoleStyle.dot} ring-2 ring-white`} />
                </div>

                  {/* User Name & quiet role label */}
                  <div className="text-left hidden sm:flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#1B365D] block leading-tight truncate max-w-[120px]">
                      {currentUser.role === 'admin' ? 'Admin' : formatCapitalizedName(currentUser.name.split(' ')[0])}
                    </span>
                    <span className="text-[#CFDEEA]" aria-hidden="true">·</span>
                    <span className="text-[11px] font-medium text-[#4682B4]">
                      {currentRoleStyle.label}
                    </span>
                  </div>

                  {/* Mobile role label */}
                  <span className="sm:hidden text-[11px] font-semibold text-[#4682B4]">
                    {currentRoleStyle.label}
                  </span>

                  <ChevronDown className={`w-3.5 h-3.5 text-[#6F8796] transition-transform duration-150 ${isMenuOpen ? 'rotate-180' : ''}`} />
                </button>

              {/* Account Dropdown */}
              {isMenuOpen && (
                <div className="absolute right-0 mt-2 w-68 bg-white rounded-2xl shadow-xl shadow-slate-900/10 border border-slate-200 p-2.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  
                  {/* Identity Card Header */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                        <img
                          src={avatarUrl}
                          alt={currentUser.name}
                          onError={(e) => {
                            const fallback = getAvatarUrl(undefined, currentUser.role);
                            if ((e.currentTarget as HTMLImageElement).src !== fallback) {
                              (e.currentTarget as HTMLImageElement).src = fallback;
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-1">
                          <h4 className="font-bold text-xs text-slate-900 truncate font-poppins">
                            {formatCapitalizedName(currentUser.name)}
                          </h4>
                          {currentUser.isEmailVerified && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {currentUser.email || currentUser.phone || 'Balay-Inn Account'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[10px]">
                      {currentUser.isEmailVerified ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Email Verified</span>
                        </span>
                      ) : (
                        <span className="text-amber-700 font-semibold">Email Unverified</span>
                      )}

                      <span className={`font-bold px-2 py-0.5 rounded-md border uppercase ${currentRoleStyle.badge}`}>
                        {currentRoleStyle.label}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-1 pt-2">
                    {/* Admin Portal Link */}
                    {currentUser.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuOpen(false);
                          if (onOpenAdminPortal) {
                            onOpenAdminPortal();
                          } else {
                            window.location.href = '/admin.html';
                          }
                        }}
                        className="w-full flex items-center gap-2.5 p-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-purple-200"
                      >
                        <Shield className="w-3.5 h-3.5 text-purple-600" />
                        <span>Admin Verification Portal</span>
                      </button>
                    )}

                    {/* Edit Profile */}
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        setIsEditProfileOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 p-2 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-sky-600" />
                      <span>Edit Profile</span>
                    </button>

                    {/* Log Out */}
                    <button
                      onClick={handleLogoutClick}
                      className="w-full flex items-center gap-2.5 p-2 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-slate-500" />
                      <span>Log Out</span>
                    </button>

                    {/* Delete Profile */}
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        setShowDeleteConfirm(true);
                      }}
                      className="w-full flex items-center gap-2.5 p-2 hover:bg-rose-50 text-rose-600 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Delete Account</span>
                    </button>
                  </div>
                </div>
              )}
              </div>

              {(currentUser.role === 'host' || currentUser.role === 'renter') && onOpenNotifications && (
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="relative w-9 h-9 rounded-xl bg-white hover:bg-[#EAF2F8] border border-slate-200 hover:border-[#CFDEEA] text-[#1B365D] flex items-center justify-center shadow-xs transition-all cursor-pointer shrink-0"
                  title="View notifications"
                  aria-label="View notifications"
                >
                  <Bell className="w-4 h-4 text-[#4682B4]" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                      {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        currentUser={currentUser}
        onClose={() => setIsEditProfileOpen(false)}
        onSave={handleSaveProfileRevisions}
      />

      {/* Delete Profile Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-rose-200 animate-in zoom-in-95 duration-200 text-center my-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 font-poppins">Delete Your Profile?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                This will wipe your profile data, inquiry history, and saved properties. You will return to the guest view.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
