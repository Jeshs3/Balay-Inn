import React, { useState } from 'react';
import { ShieldCheck, UserCheck, FileCheck, MapPin, CheckCircle2, Info, X } from 'lucide-react';
import { VerificationChecks } from '../types';

interface Props {
  verifications: VerificationChecks;
  compact?: boolean;
}

export const VerificationBadge: React.FC<Props> = ({ verifications, compact = false }) => {
  const [showModal, setShowModal] = useState(false);

  const checks = [
    {
      key: 'hostIdentity',
      label: 'Host identity checked',
      completed: verifications.hostIdentity,
      desc: verifications.hostIdentityType 
        ? `Verified via ${verifications.hostIdentityType}`
        : 'Government ID submitted and reviewed by admin.',
      icon: UserCheck,
    },
    {
      key: 'authorizationToList',
      label: 'Authorization to list checked',
      completed: verifications.authorizationToList,
      desc: verifications.authorizationRole === 'owner'
        ? 'Verified property owner with title deed / tax declaration.'
        : verifications.authorizationRole === 'authorized_manager'
        ? 'Authorized property manager with notarized authorization contract.'
        : 'Reviewed proof of authority (a utility bill alone is not accepted).',
      icon: FileCheck,
    },
    {
      key: 'propertyLocation',
      label: 'Property location checked',
      completed: verifications.propertyLocation,
      desc: 'Address and GPS pin cross-checked with exterior facade photo.',
      icon: MapPin,
    },
    {
      key: 'listingDetails',
      label: 'Listing details reviewed',
      completed: verifications.listingDetails,
      desc: 'Transparent rent, security deposit, and bed capacity verified.',
      icon: CheckCircle2,
    },
  ];

  const completedCount = checks.filter(c => c.completed).length;

  if (compact) {
    return (
      <>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowModal(true);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF2F8] hover:bg-[#D6E5DC] text-[#1B365D] text-xs font-medium transition-colors border border-[#CFDEEA]"
          title="Click to view verified checks"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#4682B4]" />
          <span>{completedCount}/4 Checks</span>
          <Info className="w-3 h-3 text-[#4A6B82] opacity-70" />
        </button>

        {showModal && (
          <VerificationModal
            checks={checks}
            verifications={verifications}
            onClose={() => setShowModal(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="bg-[#F3F7F4] border border-[#CFDEEA] rounded-2xl p-3.5">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#4682B4]" />
          <h4 className="text-xs font-bold text-[#1B365D] uppercase tracking-wider">
            Verified Checks ({completedCount} of 4 Completed)
          </h4>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="text-[11px] text-[#4682B4] hover:underline font-semibold flex items-center gap-1"
        >
          Check Details <Info className="w-3 h-3" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {checks.map(item => {
          const Icon = item.icon;
          return (
            <div
              key={item.key}
              className={`flex items-center gap-2 p-2 rounded-xl text-xs ${
                item.completed
                  ? 'bg-white border border-[#CFDEEA] text-[#1B365D]'
                  : 'bg-white/50 border border-dashed border-[#CFDEEA] text-[#8C9E92]'
              }`}
            >
              <div className={`p-1 rounded-lg ${item.completed ? 'bg-[#EAF2F8] text-[#4682B4]' : 'bg-gray-100 text-gray-400'}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold truncate text-[11px] leading-tight">
                  {item.label}
                </p>
                <p className="text-[10px] text-[#4A6B82] truncate">
                  {item.completed ? 'Verified' : 'Pending'}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-2 text-[10px] text-[#4A6B82] italic">
        * Badges confirm specific factual reviews by admin. They do not constitute an endorsement or a 100% guarantee of personal safety. Always inspect in person.
      </p>

      {showModal && (
        <VerificationModal
          checks={checks}
          verifications={verifications}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

const VerificationModal: React.FC<{
  checks: any[];
  verifications: VerificationChecks;
  onClose: () => void;
}> = ({ checks, verifications, onClose }) => {
  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl border border-[#CFDEEA] animate-in fade-in zoom-in-95 duration-200 my-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#1B365D]">Verification Audit Breakdown</h3>
              <p className="text-xs text-[#4A6B82]">Independent administrative checks</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#F3F7F4] text-[#4A6B82]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {checks.map(c => {
            const Icon = c.icon;
            return (
              <div 
                key={c.key} 
                className={`p-3 rounded-2xl border ${
                  c.completed ? 'bg-[#F6F9FB] border-[#CFDEEA]' : 'bg-gray-50 border-gray-200 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`p-1.5 rounded-xl ${c.completed ? 'bg-[#EAF2F8] text-[#4682B4]' : 'bg-gray-200 text-gray-400'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-[#1B365D]">{c.label}</h4>
                  <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    c.completed ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-gray-200 text-gray-600'
                  }`}>
                    {c.completed ? 'COMPLETED' : 'PENDING'}
                  </span>
                </div>
                <p className="text-xs text-[#4A6B82] pl-8">{c.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-4 p-3 bg-[#FEF3C7] rounded-2xl text-[11px] text-[#92400E] leading-normal border border-[#FCD34D]">
          <strong>Notice:</strong> We do not issue blanket "100% safe" ratings. Verification checks prevent fake listings and unauthorized sub-leasing, but renters should always inspect the room in person and review lease terms.
        </div>

        {verifications.verifiedBy && (
          <div className="mt-3 text-[11px] text-[#4A6B82] text-right">
            Verified by: <strong>{verifications.verifiedBy}</strong>
            {verifications.lastVerifiedAt && ` on ${new Date(verifications.lastVerifiedAt).toLocaleDateString()}`}
          </div>
        )}

        <button
          onClick={onClose}
          className="mt-4 w-full py-2.5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-2xl font-semibold text-xs transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
};
