import React, { useState, useRef, useEffect } from 'react';
import { 
  MapPin, User, Building, Shield, Search, ChevronDown, 
  LogOut, RefreshCw, ShieldAlert, CheckCircle2 
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { RolePermissionsModal } from './RolePermissionsModal';

interface Props {
  currentLocationName: string;
  currentUser: UserProfile;
  onOpenLocationModal: () => void;
  onOpenRolePrompt: () => void;
  onRoleChanged?: (role: UserRole) => void;
  onLogout?: () => void;
  onOpenScamGuide: () => void;
}

export const Navbar: React.FC<Props> = ({
  currentLocationName,
  currentUser,
  onOpenLocationModal,
  onOpenRolePrompt,
  onRoleChanged,
  onLogout,
}) => {
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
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
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-emerald-500/20',
      dot: 'bg-emerald-500',
      label: 'Renter',
    },
    host: {
      badge: 'bg-blue-50 text-blue-800 border-blue-300 ring-blue-500/20',
      dot: 'bg-blue-600',
      label: 'Host',
    },
    admin: {
      badge: 'bg-purple-50 text-purple-800 border-purple-300 ring-purple-500/20',
      dot: 'bg-purple-600',
      label: 'Admin',
    },
    guest: {
      badge: 'bg-stone-100 text-stone-700 border-stone-300 ring-stone-400/20',
      dot: 'bg-stone-400',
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
        return <User className="w-3.5 h-3.5 text-emerald-700" />;
      case 'guest':
      default:
        return <Search className="w-3.5 h-3.5 text-stone-600" />;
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

  const handleSwitchPersonaClick = () => {
    setIsMenuOpen(false);
    onOpenRolePrompt();
  };

  const currentRoleStyle = roleStyles[currentUser.role] || roleStyles.guest;

  return (
    <>
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#D2E3D8] px-3 sm:px-6 py-2.5 shadow-xs">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#143823] text-white flex items-center justify-center font-extrabold text-sm shadow-xs border border-[#22C55E]/40">
              BH
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base text-[#143823] tracking-tight">Balay-Inn</span>
                <span className="hidden sm:inline-block text-[10px] bg-[#E8F0EC] text-[#15803D] font-bold px-2 py-0.2 rounded-full border border-[#D2E3D8]">
                  VISAYAS · PH
                </span>
              </div>
              <p className="text-[10px] text-[#4D6655] -mt-0.5 hidden xs:block font-medium">
                Boarding House Finder
              </p>
            </div>
          </div>

          {/* Location Selector Pill */}
          <button
            onClick={onOpenLocationModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF9F5] hover:bg-[#E8F0EC] border border-[#D2E3D8] text-xs font-semibold text-[#143823] transition-colors truncate max-w-[130px] sm:max-w-none shadow-2xs"
            title="Click to change search location"
          >
            <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
            <span className="truncate">{currentLocationName.split(',')[0]}</span>
            <ChevronDown className="w-3 h-3 text-[#4D6655] shrink-0" />
          </button>

          {/* Refined Top-Right Professional User Role Component */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 bg-white hover:bg-[#FAF9F5] active:bg-[#E8F0EC] rounded-2xl border border-[#D2E3D8] shadow-xs transition-all cursor-pointer group"
              title="Account & Role options - Click to log out or switch"
              aria-expanded={isMenuOpen}
            >
              {/* Avatar / Icon with Live Presence Dot */}
              <div className="relative">
                {currentUser.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-xl object-cover border border-[#D2E3D8]"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-xl bg-[#FAF9F5] border border-[#D2E3D8] flex items-center justify-center">
                    {getRoleIcon(currentUser.role)}
                  </div>
                )}
                {/* Active Session Status Dot */}
                <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${currentRoleStyle.dot} ring-2 ring-white`} />
              </div>

              {/* User Name & Role Pill */}
              <div className="text-left hidden sm:block">
                <span className="text-xs font-extrabold text-[#143823] block leading-tight truncate max-w-[110px]">
                  {currentUser.role === 'admin' ? 'Admin Team' : currentUser.name.split(' ')[0]}
                </span>
                <span className="text-[10px] text-[#4D6655] font-medium block -mt-0.5">
                  Click to log out
                </span>
              </div>

              {/* Distinct Role Badge */}
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg border uppercase tracking-wider shadow-2xs ${currentRoleStyle.badge}`}>
                {currentRoleStyle.label}
              </span>

              <ChevronDown className={`w-3.5 h-3.5 text-[#8C9E92] group-hover:text-[#143823] transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Professional Account & Logout Popover Dropdown */}
            {isMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-3xl shadow-2xl border border-[#D2E3D8] p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                
                {/* Identity Header */}
                <div className="p-3 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC] space-y-2">
                  <div className="flex items-center gap-2.5">
                    {currentUser.avatar ? (
                      <img
                        src={currentUser.avatar}
                        alt={currentUser.name}
                        className="w-10 h-10 rounded-2xl object-cover border border-[#D2E3D8]"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-2xl bg-white border border-[#D2E3D8] flex items-center justify-center">
                        {getRoleIcon(currentUser.role)}
                      </div>
                    )}
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-extrabold text-xs text-[#143823] truncate">
                          {currentUser.name}
                        </h4>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      </div>
                      <p className="text-[10px] text-[#4D6655] truncate">
                        {currentUser.email || 'Anonymous Session'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[#E8F0EC] text-[10px]">
                    <span className="text-[#8C9E92] font-semibold">Active Role:</span>
                    <span className={`font-extrabold px-2 py-0.5 rounded-md border uppercase ${currentRoleStyle.badge}`}>
                      {currentRoleStyle.label}
                    </span>
                  </div>
                </div>

                {/* Primary Actions: Explicit Log Out */}
                <div className="space-y-1.5 pt-2.5">
                  <button
                    onClick={handleLogoutClick}
                    className="w-full flex items-center justify-between p-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-2xl text-xs font-bold transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                        <LogOut className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-left">
                        <span className="block leading-tight">Log Out</span>
                        <span className="text-[10px] font-normal text-red-600 block">End current session with details</span>
                      </div>
                    </div>
                    <span className="text-[10px] bg-red-200/60 px-2 py-0.5 rounded-md text-red-800">
                      Sign Out &rarr;
                    </span>
                  </button>

                  <button
                    onClick={handleSwitchPersonaClick}
                    className="w-full flex items-center gap-2 p-2.5 hover:bg-[#FAF9F5] text-[#143823] rounded-2xl text-xs font-semibold transition-colors cursor-pointer border border-transparent hover:border-[#D2E3D8]"
                  >
                    <div className="w-6 h-6 rounded-lg bg-[#E8F0EC] text-[#15803D] flex items-center justify-center shrink-0">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-left">
                      <span className="block leading-tight">Switch Persona</span>
                      <span className="text-[10px] font-normal text-[#4D6655] block">Change to Renter, Host, or Guest</span>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      setShowRoleModal(true);
                    }}
                    className="w-full flex items-center gap-2 p-2.5 hover:bg-[#FAF9F5] text-[#143823] rounded-2xl text-xs font-semibold transition-colors cursor-pointer border border-transparent hover:border-[#D2E3D8]"
                  >
                    <div className="w-6 h-6 rounded-lg bg-[#FAF9F5] text-[#4D6655] border border-[#D2E3D8] flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-left">
                      <span className="block leading-tight">Security &amp; Permissions</span>
                      <span className="text-[10px] font-normal text-[#4D6655] block">View access control rules</span>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Role Permissions Information Modal */}
      <RolePermissionsModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        currentRole={currentUser.role}
        onSelectRole={onRoleChanged || (() => {})}
      />
    </>
  );
};
