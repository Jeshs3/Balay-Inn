import React from 'react';
import { Shield, Check, X, Building, User, Eye, Lock } from 'lucide-react';
import { UserRole } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  onSelectRole: (role: UserRole) => void;
}

export const RolePermissionsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentRole,
  onSelectRole,
}) => {
  if (!isOpen) return null;

  const roles = [
    {
      role: 'guest' as UserRole,
      title: 'Guest Searcher',
      subtitle: 'Anonymous browsing without registration',
      color: 'border-gray-200 bg-gray-50/50',
      badge: 'bg-gray-100 text-gray-700 border-gray-300',
      can: [
        'Search & filter boarding houses up to 50 km',
        'Inspect public rates, photos, and amenities',
        'Save favorites locally on device (offline/guest)',
        'Check barangay distance from Pajo / Cebu locations',
      ],
      cannot: [
        'Cannot access Host Dashboard or list rooms',
        'Cannot access Admin / Moderation center',
        'Cannot schedule in-person viewings without signing in',
      ],
    },
    {
      role: 'renter' as UserRole,
      title: 'Renter (Maria Santos)',
      subtitle: 'Verified room seeker / tenant account',
      color: 'border-[#4682B4]/30 bg-[#F6F9FB]',
      badge: 'bg-[#EAF2F8] text-[#4682B4] border-[#4682B4]',
      can: [
        'All Guest search & filter capabilities',
        'Sync saved properties across devices',
        'Schedule in-person room viewing appointments',
        'Submit reports for payment pressure or ghost listings',
        'Direct inquiry messaging with hosts',
      ],
      cannot: [
        'Strictly CANNOT see or open Host Dashboard',
        'Strictly CANNOT edit room availability or bed counts',
        'Strictly CANNOT view host verification files or Admin portal',
      ],
    },
    {
      role: 'host' as UserRole,
      title: 'Host (Carlos Mendoza)',
      subtitle: 'Boarding house owner / property manager',
      color: 'border-blue-200 bg-blue-50/30',
      badge: 'bg-blue-100 text-blue-800 border-blue-300',
      can: [
        'Access private Host Dashboard',
        'Create draft listings with room bed capacities',
        'Live 1-click bed vacancy updater (Occupied vs Available)',
        'Submit legal verification documents to city admin',
        'Manage tenant viewing appointments and replies',
      ],
      cannot: [
        'Strictly CANNOT access Admin & Moderation center',
        'Strictly CANNOT self-approve listings into search',
        'Strictly CANNOT inspect other hosts’ private deeds or IDs',
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90dvh] shadow-2xl border border-[#CFDEEA] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAF2F8] flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center border border-[#CFDEEA]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-[#1B365D]">
                Role-Based Access Control (RBAC)
              </h2>
              <p className="text-xs text-[#4A6B82]">
                Strict permission boundaries enforced across Balay-Inn
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-xs font-bold text-[#4A6B82] hover:text-[#1B365D] px-2.5 py-1 rounded-xl bg-[#F6F9FB] border border-[#CFDEEA]"
          >
            Close
          </button>
        </div>

        {/* Content list */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <p className="text-xs text-[#2A4736] bg-[#F6F9FB] p-3 rounded-2xl border border-[#CFDEEA]">
            <strong>Enforcement Rule:</strong> Renters cannot see or access host dashboards or room bed editing controls. Hosts cannot access moderation tools or approve their own listings. Select any role below to test the active view and verify the boundary restrictions.
          </p>

          <div className="space-y-3">
            {roles.map((item) => {
              const isCurrent = currentRole === item.role;
              return (
                <div
                  key={item.role}
                  className={`p-4 rounded-2xl border transition-all ${item.color} ${
                    isCurrent ? 'ring-2 ring-[#4682B4] shadow-xs' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-[#1B365D]">{item.title}</h3>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${item.badge}`}>
                          {item.role.toUpperCase()}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold text-[#4682B4] bg-white px-2 py-0.5 rounded-full border border-[#4682B4]">
                            Active Session
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#4A6B82] mt-0.5">{item.subtitle}</p>
                    </div>

                    {!isCurrent && (
                      <button
                        onClick={() => {
                          onSelectRole(item.role);
                          onClose();
                        }}
                        className="py-1.5 px-3 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold shadow-2xs shrink-0"
                      >
                        Switch to {item.role}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1 border-t border-black/5">
                    {/* Allowed */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-[#4682B4] uppercase tracking-wide block">
                        Authorized Permissions:
                      </span>
                      {item.can.map((c, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-[#2A4736] text-[11px]">
                          <Check className="w-3.5 h-3.5 text-[#4682B4] shrink-0 mt-0.5" />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>

                    {/* Prohibited */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-red-600 uppercase tracking-wide block">
                        Strictly Prohibited:
                      </span>
                      {item.cannot.map((c, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-red-700 text-[11px]">
                          <X className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#F6F9FB] border-t border-[#EAF2F8] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="py-2 px-5 bg-[#1B365D] text-white rounded-2xl text-xs font-bold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
