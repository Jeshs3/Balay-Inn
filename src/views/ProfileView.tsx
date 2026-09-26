import React, { useState } from 'react';
import { 
  User, Shield, Calendar, Heart, Building, 
  MapPin, Clock, LogOut, CheckCircle2, ChevronRight, 
  Sparkles, Lock, MessageSquare, Info, RefreshCw 
} from 'lucide-react';
import { UserProfile, UserRole, Inquiry } from '../types';
import { storageService } from '../services/storage';

interface Props {
  currentUser: UserProfile;
  savedCount: number;
  onRoleChanged: (newRole: UserRole) => void;
  onLogout?: () => void;
  onOpenSavedTab: () => void;
  onOpenHostDashboard: () => void;
  onOpenAdminPortal: () => void;
  onTriggerSignIn: () => void;
  onResetData: () => void;
  onOpenRolePrompt?: () => void;
}

export const ProfileView: React.FC<Props> = ({
  currentUser,
  savedCount,
  onRoleChanged,
  onLogout,
  onOpenSavedTab,
  onOpenHostDashboard,
  onTriggerSignIn,
  onResetData,
  onOpenRolePrompt,
}) => {
  const [inquiries] = useState<Inquiry[]>(() => 
    storageService.getInquiriesForUser(currentUser.id, currentUser.role)
  );

  // Host properties count (if host)
  const hostListingsCount = React.useMemo(() => {
    if (currentUser.role !== 'host') return 0;
    return storageService.getListings('host', currentUser.id).filter(l => l.hostId === currentUser.id).length;
  }, [currentUser.role, currentUser.id]);

  // ==========================================
  // HOST PROFILE (Explicitly Simple per User Prompt)
  // ==========================================
  if (currentUser.role === 'host') {
    return (
      <div className="space-y-5 pb-12 pt-1">
        {/* Simple Host Profile Card */}
        <div className="bg-white p-6 rounded-3xl border border-[#D2E3D8] shadow-xs space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-2xl overflow-hidden border border-[#D2E3D8] shrink-0">
              {currentUser.avatar ? (
                <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                <Building className="w-8 h-8 text-blue-700" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-xl text-[#143823]">{currentUser.name}</h2>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 uppercase">
                  Host
                </span>
              </div>
              <p className="text-xs text-[#4D6655] mt-0.5">{currentUser.email || 'carlos.mendoza@lapulapu-host.ph'}</p>
              {currentUser.phone && (
                <p className="text-xs text-[#8C9E92] mt-0.5">{currentUser.phone}</p>
              )}
            </div>
          </div>

          {/* Simple Host Stats */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E8F0EC]">
            <div className="p-4 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC]">
              <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Added Properties</span>
              <span className="text-xl font-black text-[#143823]">{hostListingsCount}</span>
            </div>
            <div className="p-4 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC]">
              <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Tenant Inquiries</span>
              <span className="text-xl font-black text-blue-700">{inquiries.length}</span>
            </div>
          </div>

          {/* Simple Actions */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
            {onLogout && (
              <button
                onClick={onLogout}
                className="w-full sm:flex-1 py-3 px-4 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            )}
            {onOpenRolePrompt && (
              <button
                onClick={onOpenRolePrompt}
                className="w-full sm:flex-1 py-3 px-4 bg-[#FAF9F5] hover:bg-[#E8F0EC] text-[#143823] border border-[#D2E3D8] rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-[#15803D]" />
                <span>Switch to Renter / Guest</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENTER / GUEST PROFILE
  // ==========================================
  return (
    <div className="space-y-5 pb-12 pt-1">
      {/* Account Profile Card */}
      <div className="bg-white p-5 rounded-3xl border border-[#D2E3D8] shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#E8F0EC] text-[#143823] flex items-center justify-center font-bold text-xl overflow-hidden border border-[#D2E3D8]">
              {currentUser.avatar ? (
                <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <User className="w-7 h-7 text-[#15803D]" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-lg text-[#143823]">{currentUser.name}</h2>
                <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                  currentUser.role === 'renter'
                    ? 'bg-[#E8F0EC] text-[#15803D] border border-[#15803D]'
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {currentUser.role}
                </span>
              </div>
              <p className="text-xs text-[#4D6655]">
                {currentUser.email || 'Guest mode (No registration required to search)'}
              </p>
              {currentUser.phone && (
                <p className="text-[11px] text-[#8C9E92]">{currentUser.phone}</p>
              )}
            </div>
          </div>

          {currentUser.role === 'guest' ? (
            <button
              onClick={onTriggerSignIn}
              className="py-2 px-4 bg-[#143823] text-white rounded-2xl font-bold text-xs shadow-xs hover:bg-[#0D2417] transition-colors"
            >
              Sign In
            </button>
          ) : (
            onLogout && (
              <button
                onClick={onLogout}
                className="py-2 px-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Log Out
              </button>
            )
          )}
        </div>

        {/* Stats Grid for Renter / Guest */}
        <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#E8F0EC]">
          <button
            onClick={onOpenSavedTab}
            className="p-3 bg-[#FAF9F5] hover:bg-[#F3F7F4] rounded-2xl border border-[#E8F0EC] text-left transition-colors flex items-center justify-between"
          >
            <div>
              <span className="text-[10px] text-[#4D6655] font-semibold uppercase block">Saved Places</span>
              <span className="text-lg font-extrabold text-[#143823]">{savedCount}</span>
            </div>
            <Heart className="w-5 h-5 text-[#EF4444]" />
          </button>

          <div className="p-3 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC] text-left flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#4D6655] font-semibold uppercase block">Inquiries Sent</span>
              <span className="text-lg font-extrabold text-[#143823]">{inquiries.length}</span>
            </div>
            <Calendar className="w-5 h-5 text-[#15803D]" />
          </div>
        </div>

        {/* Switch Role option */}
        {onOpenRolePrompt && (
          <div className="pt-2 border-t border-[#E8F0EC] flex justify-end">
            <button
              onClick={onOpenRolePrompt}
              className="text-xs font-bold text-[#15803D] hover:underline flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Switch Account Identity
            </button>
          </div>
        )}
      </div>

      {/* Renter Inquiries */}
      {currentUser.role === 'renter' && (
        <div className="bg-white p-5 rounded-3xl border border-[#D2E3D8] shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#15803D]" />
              <h3 className="font-bold text-sm text-[#143823]">My Viewing Requests &amp; Inquiries</h3>
            </div>
            <span className="text-xs text-[#4D6655]">{inquiries.length} total</span>
          </div>

          {inquiries.length === 0 ? (
            <div className="p-4 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC] text-center text-xs text-[#4D6655]">
              You have not contacted any hosts yet. When you schedule an in-person room viewing, details will appear here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {inquiries.map(inq => (
                <div
                  key={inq.id}
                  className="p-3.5 bg-[#FAF9F5] rounded-2xl border border-[#D2E3D8] space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-[#143823]">{inq.listingTitle}</h4>
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      inq.status === 'viewing_scheduled'
                        ? 'bg-[#E8F0EC] text-[#15803D]'
                        : inq.status === 'replied'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {inq.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  {inq.preferredViewingDate && (
                    <p className="text-[#2A4736]">
                      📅 Viewing Date: <strong>{inq.preferredViewingDate}</strong> ({inq.preferredViewingTime})
                    </p>
                  )}

                  <p className="text-[#4D6655] italic">&ldquo;{inq.message}&rdquo;</p>

                  {inq.hostReply && (
                    <div className="p-2.5 bg-white rounded-xl border border-[#15803D] text-[#143823]">
                      <span className="font-bold text-[#15803D]">Host Response:</span> {inq.hostReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
