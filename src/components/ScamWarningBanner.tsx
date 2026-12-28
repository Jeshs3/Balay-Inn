import React, { useState } from 'react';
import { ShieldAlert, X, ChevronRight, AlertTriangle } from 'lucide-react';

export const ScamWarningBanner: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <>
      {/* Sticky top mini advisory */}
      <div className="bg-amber-50/90 backdrop-blur-md border-b border-amber-200/80 px-3 sm:px-6 py-2 text-xs text-amber-900 flex items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2 overflow-hidden">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="truncate font-medium">
            <strong className="font-bold">Anti-Scam Advisory:</strong> Balay-Inn never collects advance rent or reservation fees online. Always inspect in person.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsOpen(true)}
            className="text-amber-800 hover:text-amber-950 font-semibold text-xs flex items-center gap-0.5 hover:underline cursor-pointer"
          >
            <span>Safety Guide</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 text-amber-700 hover:text-amber-950 rounded-lg hover:bg-amber-100/60 transition cursor-pointer"
            aria-label="Dismiss banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Advisory Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 my-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 font-poppins">Tenant Safety Notice</h3>
                  <p className="text-xs text-slate-500">Protecting bedspace seekers in Visayas</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <p className="font-bold text-slate-900 mb-0.5">1. No In-App Payments</p>
                <p>
                  Balay-Inn does <strong>not</strong> hold money, provide escrow, or collect security deposits online. Any host asking you to send payment through the platform is misrepresenting.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <p className="font-bold text-slate-900 mb-0.5">2. Inspect Before Sending Money</p>
                <p>
                  Scammers often demand "rush reservation deposits" through GCash before inspection. <strong>Always visit the boarding house in person</strong>, meet the caretaker or landlord, and check the room.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <p className="font-bold text-slate-900 mb-0.5">3. Verification Badges</p>
                <p>
                  Badges show factual verification steps (host submitted government ID, GPS location matched). Always review written house rules and terms in person.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <p className="font-bold text-slate-900 mb-0.5">4. Report Suspicious Demands</p>
                <p>
                  If a host pressures you for quick money, refuses an in-person viewing, or charges hidden fees, tap <strong>Report listing</strong> immediately.
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="mt-5 w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs transition cursor-pointer shadow-xs"
            >
              I Understand &amp; Will Inspect In Person
            </button>
          </div>
        </div>
      )}
    </>
  );
};
