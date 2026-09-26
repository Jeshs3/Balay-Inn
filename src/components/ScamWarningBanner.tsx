import React, { useState } from 'react';
import { ShieldAlert, X, ChevronRight, AlertTriangle } from 'lucide-react';

export const ScamWarningBanner: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <>
      {/* Sticky top mini advisory */}
      <div className="bg-[#FEF3C7] border-b border-[#FCD34D] px-3 py-1.5 text-xs text-[#92400E] flex items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-hidden">
          <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0" />
          <span className="truncate font-medium">
            <strong>Anti-Scam Alert:</strong> BH Finder never collects rent or reservation fees online.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsOpen(true)}
            className="text-[#B45309] underline hover:text-[#78350F] font-semibold text-[11px] flex items-center"
          >
            Guidelines <ChevronRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 text-[#B45309] hover:text-[#78350F] rounded-full"
            aria-label="Dismiss banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Advisory Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#D2E3D8] animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#143823]">Tenant Safety & Anti-Scam Notice</h3>
                  <p className="text-xs text-[#4D6655]">Protecting bedspace seekers across the Visayas</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F3F7F4] text-[#4D6655]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs text-[#2A4736] leading-relaxed">
              <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E8F0EC]">
                <p className="font-bold text-[#143823] mb-1">1. No In-App Payments in MVP</p>
                <p>
                  BH Finder does <strong>not</strong> hold money, provide escrow, or collect security deposits or monthly rent. Any host asking you to send payment via the app is misrepresenting the platform.
                </p>
              </div>

              <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E8F0EC]">
                <p className="font-bold text-[#143823] mb-1">2. Never Wire Money Before an In-Person Viewing</p>
                <p>
                  Scammers often demand "rush reservation deposits" through GCash or bank transfer before you inspect the room. <strong>Always visit the boarding house in person</strong>, meet the caretaker or landlord, and check the room.
                </p>
              </div>

              <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E8F0EC]">
                <p className="font-bold text-[#143823] mb-1">3. What Verification Badges Mean</p>
                <p>
                  Our badges show specific factual checks completed (e.g., host submitted ID, GPS coordinates verified). <strong>Verification is not a 100% guarantee of quality or personality</strong>. Always review written house rules and lease agreements.
                </p>
              </div>

              <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E8F0EC]">
                <p className="font-bold text-[#143823] mb-1">4. Report Suspicious Demands</p>
                <p>
                  If a host pressures you for money, refuses an in-person viewing, or quotes a rate different from their listing, tap <strong>Report listing</strong> immediately.
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="mt-5 w-full py-3 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-semibold text-sm transition-colors"
            >
              I Understand & Will Inspect First
            </button>
          </div>
        </div>
      )}
    </>
  );
};
