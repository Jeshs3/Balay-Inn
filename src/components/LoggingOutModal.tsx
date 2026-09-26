import React, { useEffect, useState } from 'react';
import { LogOut, CheckCircle2, ShieldCheck, ArrowRight, Shield } from 'lucide-react';
import { UserRole } from '../types';

interface Props {
  isOpen: boolean;
  fromRole: UserRole;
  fromName: string;
  toRole?: UserRole;
  toName?: string;
  isDirectLogout?: boolean;
  onComplete: () => void;
}

export const LoggingOutModal: React.FC<Props> = ({
  isOpen,
  fromRole,
  fromName,
  toRole = 'guest',
  toName = 'Guest Explorer',
  isDirectLogout = false,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      return;
    }

    const t1 = setTimeout(() => setStep(2), 600);
    const t2 = setTimeout(() => setStep(3), 1200);
    const t3 = setTimeout(() => {
      onComplete();
    }, 1800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isOpen, onComplete]);

  if (!isOpen) return null;

  const roleLabels: Record<UserRole, string> = {
    guest: 'Guest Searcher',
    renter: 'Renter',
    host: 'Host Landlord',
    admin: 'Admin Moderator',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl border border-[#D2E3D8] space-y-5 animate-in zoom-in-95 duration-200">
        
        {/* Animated Icon Container */}
        <div className="relative mx-auto w-16 h-16">
          <div className="w-16 h-16 rounded-2xl bg-[#E8F0EC] text-[#15803D] flex items-center justify-center mx-auto shadow-xs border border-[#D2E3D8]">
            {step === 1 && <LogOut className="w-7 h-7 text-amber-600 animate-pulse" />}
            {step === 2 && <ShieldCheck className="w-7 h-7 text-[#15803D] animate-spin" />}
            {step === 3 && <CheckCircle2 className="w-7 h-7 text-[#22C55E]" />}
          </div>
          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white border-2 border-white shadow-xs flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-[#15803D] animate-ping" />
          </div>
        </div>

        {/* Title and Detail Header */}
        <div className="space-y-1">
          <h3 className="text-xl font-black text-[#143823] tracking-tight">
            {step === 1 && 'Logging Out...'}
            {step === 2 && 'Clearing Session Data...'}
            {step === 3 && (isDirectLogout ? 'Logged Out Successfully' : `Switching Account...`)}
          </h3>
          <p className="text-xs text-[#4D6655]">
            Ending active session for <strong className="text-[#143823]">{fromName || roleLabels[fromRole]}</strong> ({roleLabels[fromRole]}).
          </p>
        </div>

        {/* Live Step Checklist Details */}
        <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E8F0EC] text-left space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C9E92] mb-1">
            Logout Operations:
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
              step >= 1 ? 'bg-[#15803D] text-white' : 'bg-[#D2E3D8] text-[#4D6655]'
            }`}>
              {step > 1 ? '✓' : '1'}
            </span>
            <span className={step === 1 ? 'font-bold text-[#143823]' : 'text-[#4D6655]'}>
              Terminating role authorization token
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
              step >= 2 ? 'bg-[#15803D] text-white' : 'bg-[#D2E3D8] text-[#4D6655]'
            }`}>
              {step > 2 ? '✓' : '2'}
            </span>
            <span className={step === 2 ? 'font-bold text-[#143823]' : 'text-[#4D6655]'}>
              Clearing private role workspace cache
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
              step === 3 ? 'bg-[#15803D] text-white' : 'bg-[#D2E3D8] text-[#4D6655]'
            }`}>
              {step === 3 ? '✓' : '3'}
            </span>
            <span className={step === 3 ? 'font-bold text-[#143823]' : 'text-[#4D6655]'}>
              {isDirectLogout
                ? 'Redirecting to public guest mode'
                : `Signing into ${toName} (${roleLabels[toRole]})`}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="w-full bg-[#E8F0EC] h-2 rounded-full overflow-hidden">
            <div
              className="bg-[#15803D] h-full transition-all duration-500 ease-out"
              style={{ width: step === 1 ? '30%' : step === 2 ? '70%' : '100%' }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-semibold text-[#8C9E92] px-0.5">
            <span>Security checkpoint</span>
            <span>{step === 1 ? '30%' : step === 2 ? '70%' : '100%'}</span>
          </div>
        </div>

        <div className="pt-0.5 flex items-center justify-center gap-1.5 text-[11px] text-[#4D6655]">
          <Shield className="w-3.5 h-3.5 text-[#15803D]" />
          <span>Role-Based Access Control verified</span>
        </div>
      </div>
    </div>
  );
};
