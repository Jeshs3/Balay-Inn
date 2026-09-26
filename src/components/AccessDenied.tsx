import React from 'react';
import { ShieldAlert, ArrowLeft, Building, Lock, CheckCircle2, XCircle, Info, Shield } from 'lucide-react';
import { UserRole } from '../types';

interface Props {
  requiredRole: 'host' | 'admin';
  currentRole: UserRole;
  attemptedRoute?: string;
  onSwitchRole?: (role: UserRole) => void;
  onGoHome: () => void;
  onOpenRoleGuide?: () => void;
}

export const AccessDenied: React.FC<Props> = ({
  requiredRole,
  currentRole,
  attemptedRoute = `#${requiredRole}`,
  onSwitchRole,
  onGoHome,
  onOpenRoleGuide,
}) => {
  const isHostRequired = requiredRole === 'host';

  return (
    <div className="max-w-2xl mx-auto my-6 p-6 sm:p-8 bg-white rounded-3xl border-2 border-red-300 shadow-xl space-y-6 animate-in fade-in zoom-in-95">
      {/* Alert Header Badge */}
      <div className="flex items-center justify-between bg-red-50 p-3 rounded-2xl border border-red-200">
        <div className="flex items-center gap-2 text-red-700 text-xs font-bold">
          <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
          <span>HTTP 403 · FORBIDDEN ROUTE INTERCEPTED</span>
        </div>
        <span className="text-[10px] font-mono bg-white text-red-700 px-2 py-0.5 rounded-md border border-red-200 font-bold">
          {attemptedRoute}
        </span>
      </div>

      {/* Icon & Heading */}
      <div className="flex flex-col items-center text-center space-y-3 pt-1">
        <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center border-2 border-red-200 shadow-md">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-red-700 bg-red-100/70 px-3 py-1 rounded-full border border-red-300">
            RBAC Access Control Enforcement
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-[#143823] mt-2.5">
            {isHostRequired ? 'Host Property Dashboard Restricted' : 'Admin & Moderation Portal Restricted'}
          </h2>
          <p className="text-xs sm:text-sm text-[#4D6655] mt-1.5 max-w-lg leading-relaxed">
            {isHostRequired
              ? 'The Host Dashboard contains sensitive room bed management and tenant booking controls reserved exclusively for verified property landlords.'
              : 'The Admin Center contains confidential landlord title deeds, Philippine IDs, and municipal audit tools reserved exclusively for platform moderators.'}
          </p>
        </div>
      </div>

      {/* Role State Diagnostic Table */}
      <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-2xl border border-[#D2E3D8] space-y-3 text-xs">
        <div className="flex items-center justify-between pb-2.5 border-b border-[#E8F0EC]">
          <div>
            <span className="text-[#8C9E92] text-[10px] font-bold uppercase tracking-wider block">
              Active User Role
            </span>
            <span className="font-extrabold capitalize text-sm text-[#143823] flex items-center gap-1.5 mt-0.5">
              <span className={`w-2.5 h-2.5 rounded-full ${
                currentRole === 'admin' ? 'bg-purple-600' : currentRole === 'host' ? 'bg-blue-600' : currentRole === 'renter' ? 'bg-[#15803D]' : 'bg-gray-500'
              }`} />
              {currentRole}
            </span>
          </div>

          <div className="text-right">
            <span className="text-[#8C9E92] text-[10px] font-bold uppercase tracking-wider block">
              Required Clearance
            </span>
            <span className="font-extrabold uppercase text-xs px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-300 inline-block mt-0.5">
              {requiredRole} Role
            </span>
          </div>
        </div>

        {/* Detailed Explanation */}
        <div className="space-y-2 text-[#2A4736] pt-1">
          <div className="flex items-start gap-2.5">
            <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>
              <strong>Access Denied for {currentRole}:</strong> Your current role has search, filter, and booking privileges, but does NOT possess clearance to open or view this protected management route.
            </span>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
            <span>
              <strong>Safe Sandbox Guarantee:</strong> No tenant data was modified or compromised. You have been placed into this secure barrier to safeguard landlord privacy and property integrity.
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5 pt-1">
        {onSwitchRole && (
          <button
            onClick={() => onSwitchRole(requiredRole)}
            className={`w-full py-3 px-4 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all ${
              isHostRequired
                ? 'bg-blue-800 hover:bg-blue-900 text-white'
                : 'bg-purple-900 hover:bg-purple-950 text-white'
            }`}
          >
            {isHostRequired ? (
              <Building className="w-4 h-4 text-[#22C55E]" />
            ) : (
              <Shield className="w-4 h-4 text-purple-300" />
            )}
            Switch Session to {isHostRequired ? 'Host Account (Carlos)' : 'Admin Moderator'}
          </button>
        )}

        <button
          onClick={onGoHome}
          className="w-full py-3 px-4 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Boarding House Search (Home)
        </button>

        {onOpenRoleGuide && (
          <button
            onClick={onOpenRoleGuide}
            className="w-full py-2.5 px-4 bg-[#FAF9F5] hover:bg-[#E8F0EC] text-[#2A4736] rounded-2xl border border-[#D2E3D8] font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Info className="w-4 h-4 text-[#15803D]" />
            View Role-Based Access Control (RBAC) Matrix
          </button>
        )}
      </div>
    </div>
  );
};
