import React, { useState } from 'react';
import { 
  User, Building, Search, CheckCircle2, 
  ArrowRight, X 
} from 'lucide-react';
import { UserRole } from '../types';

interface Props {
  isOpen: boolean;
  currentRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onClose?: () => void;
  canDismiss?: boolean;
}

interface RoleOption {
  role: UserRole;
  title: string;
  personaName: string;
  badge: string;
  badgeStyle: string;
  icon: React.ReactNode;
  description: string;
  capabilities: string[];
  restricted: string;
  colorBorder: string;
  colorBg: string;
}

export const RolePromptSplash: React.FC<Props> = ({
  isOpen,
  currentRole,
  onSelectRole,
  onClose,
  canDismiss = true,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    currentRole === 'admin' ? 'renter' : currentRole
  );

  if (!isOpen) return null;

  // ONLY 3 roles visible on the account identity selection: Renter, Host, Guest
  // Admin is removed from account selection and has a dedicated web app.
  const roles: RoleOption[] = [
    {
      role: 'renter',
      title: 'Renter / Tenant',
      personaName: 'Maria Santos · Active Seeker',
      badge: 'Renter',
      badgeStyle: 'bg-[#E8F0EC] text-[#15803D] border-[#15803D]',
      icon: <User className="w-6 h-6 text-[#15803D]" />,
      description: 'Search verified rooms, bedspaces, and dorms across the Visayas.',
      capabilities: [
        'Search rooms & live map',
        'Save places locally',
        'Request room viewings'
      ],
      restricted: 'Host tools locked.',
      colorBorder: 'hover:border-[#15803D] focus:border-[#15803D]',
      colorBg: selectedRole === 'renter' ? 'border-2 border-[#15803D] bg-[#F4F9F6]' : 'border-[#D2E3D8] bg-white',
    },
    {
      role: 'host',
      title: 'Boarding House Host',
      personaName: 'Carlos Mendoza · Landlord',
      badge: 'Host',
      badgeStyle: 'bg-blue-100 text-blue-800 border-blue-300',
      icon: <Building className="w-6 h-6 text-blue-700" />,
      description: 'Manage boarding houses, post listings, and track vacant beds.',
      capabilities: [
        'Host Property Dashboard',
        'Live bed availability tracker',
        'Manage tenant inquiries'
      ],
      restricted: 'Renter discovery isolated.',
      colorBorder: 'hover:border-blue-600 focus:border-blue-600',
      colorBg: selectedRole === 'host' ? 'border-2 border-blue-600 bg-blue-50/50' : 'border-[#D2E3D8] bg-white',
    },
    {
      role: 'guest',
      title: 'Guest Explorer',
      personaName: 'Anonymous Searcher',
      badge: 'Guest',
      badgeStyle: 'bg-gray-100 text-gray-700 border-gray-300',
      icon: <Search className="w-6 h-6 text-gray-600" />,
      description: 'Browse boarding houses and live maps without signing in.',
      capabilities: [
        'Browse all listings',
        'Filter by price and amenities',
        'Save places on device'
      ],
      restricted: 'Host tools locked.',
      colorBorder: 'hover:border-gray-400 focus:border-gray-400',
      colorBg: selectedRole === 'guest' ? 'border-2 border-gray-600 bg-gray-50' : 'border-[#D2E3D8] bg-white',
    },
  ];

  const handleConfirmRole = () => {
    onSelectRole(selectedRole);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] shadow-2xl border border-[#D2E3D8] flex flex-col overflow-hidden">
        
        {/* Top Header */}
        <div className="bg-[#143823] px-6 py-5 text-center relative border-b border-[#22C55E]/30 shrink-0">
          {canDismiss && onClose && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#22C55E]/20 text-[#22C55E] text-xs font-bold mb-2">
            <span>Visayas Boarding House Finder</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Choose Your Identity
          </h2>
          <p className="text-xs sm:text-sm text-[#D2E3D8] mt-1 max-w-md mx-auto">
            Select your account role to customize your experience.
          </p>
        </div>

        {/* Roles List */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-3 flex-1">
          {roles.map((r) => {
            const isSelected = selectedRole === r.role;
            return (
              <div
                key={r.role}
                onClick={() => setSelectedRole(r.role)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${r.colorBg} ${r.colorBorder} shadow-xs`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-white rounded-xl border border-[#D2E3D8] shadow-2xs shrink-0">
                      {r.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-extrabold text-sm text-[#143823]">{r.title}</h3>
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border uppercase ${r.badgeStyle}`}>
                          {r.badge}
                        </span>
                      </div>
                      <p className="text-xs text-[#4D6655] font-medium mt-0.5">{r.personaName}</p>
                      <p className="text-xs text-[#2A4736] mt-1.5 leading-relaxed">{r.description}</p>
                      
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-[#4D6655]">
                        {r.capabilities.map((cap, i) => (
                          <span key={i} className="flex items-center gap-1 font-medium">
                            <span className="text-[#15803D]">✓</span> {cap}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 mt-1">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      isSelected ? 'border-[#15803D] bg-[#15803D]' : 'border-[#8C9E92]'
                    }`}>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Action */}
        <div className="p-4 sm:p-5 bg-[#FAF9F5] border-t border-[#D2E3D8] flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#4D6655]">
            Role: <strong className="text-[#143823] capitalize">{selectedRole}</strong>
          </div>

          <button
            onClick={handleConfirmRole}
            className="py-2.5 px-6 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md transition-colors cursor-pointer"
          >
            <span>Continue as {selectedRole.toUpperCase()}</span>
            <ArrowRight className="w-4 h-4 text-[#22C55E]" />
          </button>
        </div>
      </div>
    </div>
  );
};
