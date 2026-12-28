import React, { useState } from 'react';
import { 
  X, AlertTriangle, ShieldAlert, CheckCircle2, 
  Send, Building, Flag, Phone, User, MessageSquare
} from 'lucide-react';
import { BoardingHouseListing, UserProfile, ListingReport } from '../types';
import { storageService } from '../services/storage';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  listing?: BoardingHouseListing | null;
  allListings?: BoardingHouseListing[];
  currentUser: UserProfile;
  onSuccess?: (report: ListingReport) => void;
}

export const ReportListingModal: React.FC<Props> = ({
  isOpen,
  onClose,
  listing,
  allListings = [],
  currentUser,
  onSuccess,
}) => {
  const [selectedListingId, setSelectedListingId] = useState<string>(listing?.id || (allListings[0]?.id || ''));
  const [reason, setReason] = useState<ListingReport['reason']>('host_misconduct');
  const [details, setDetails] = useState('');
  const [reporterName, setReporterName] = useState(currentUser.name || '');
  const [reporterPhone, setReporterPhone] = useState(currentUser.phone || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const currentTargetListing = listing || allListings.find(l => l.id === selectedListingId) || allListings[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) return;

    setIsSubmitting(true);
    try {
      const report = storageService.submitReport({
        listingId: currentTargetListing ? currentTargetListing.id : 'bh-reported-general',
        listingTitle: currentTargetListing ? currentTargetListing.title : 'Reported Boarding House',
        hostId: currentTargetListing ? currentTargetListing.hostId : 'host-reported',
        reporterId: currentUser.id,
        reporterName: reporterName.trim() || 'Verified Renter',
        reason,
        details: `${details.trim()}${reporterPhone ? ` (Contact: ${reporterPhone})` : ''}`,
      });

      setIsSubmitted(true);
      setTimeout(() => {
        onSuccess?.(report);
        setIsSubmitted(false);
        setDetails('');
        onClose();
      }, 1800);
    } catch (err) {
      console.error('Failed to submit report:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-red-200 animate-in zoom-in-95 duration-200 max-h-[90dvh] overflow-y-auto my-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#EAF2F8]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-[#1B365D]">
                Report Host or Property
              </h3>
              <p className="text-xs text-[#4A6B82]">
                Confidential regulatory report for municipal review
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 text-[#4A6B82] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="font-extrabold text-lg text-[#1B365D]">Report Submitted</h4>
            <p className="text-xs text-[#4A6B82] max-w-sm mx-auto leading-relaxed">
              Your report has been logged and forwarded directly to the municipal administrator desk for formal investigation. Thank you for keeping the community safe.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-3">
            
            {/* Target Property */}
            {listing ? (
              <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA]">
                <span className="text-[10px] font-bold text-[#4682B4] uppercase block">Target Property</span>
                <span className="font-bold text-xs text-[#1B365D] block mt-0.5">{listing.title}</span>
                <span className="text-[11px] text-[#4A6B82] block">{listing.barangay}, {listing.city} · Host: {listing.hostName}</span>
              </div>
            ) : allListings.length > 0 ? (
              <div>
                <label className="block text-xs font-bold text-[#1B365D] mb-1">Select Property to Report *</label>
                <select
                  value={selectedListingId}
                  onChange={(e) => setSelectedListingId(e.target.value)}
                  className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D] font-medium focus:outline-hidden focus:border-[#4682B4]"
                >
                  {allListings.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.title} ({l.barangay}, {l.city})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {/* Violation Category */}
            <div>
              <label className="block text-xs font-bold text-[#1B365D] mb-1">
                Reason for Report *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { key: 'host_misconduct', label: 'Host Misconduct / Bad Behavior', icon: '⚠️' },
                  { key: 'misleading_price', label: 'Misleading Rent / Undisclosed Fees', icon: '💰' },
                  { key: 'fake_property', label: 'Fake Property / Rental Scam', icon: '🚫' },
                  { key: 'unavailable_room', label: 'Ghost Vacancy / No Available Beds', icon: '🛏️' },
                  { key: 'impersonation', label: 'Landlord Identity Impersonation', icon: '🎭' },
                  { key: 'other', label: 'Substandard / Unsafe Living Conditions', icon: '🏚️' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setReason(item.key as any)}
                    className={`p-2.5 rounded-xl border text-left font-medium transition cursor-pointer flex items-center gap-2 ${
                      reason === item.key
                        ? 'bg-red-50 border-red-300 text-red-900 font-bold shadow-2xs'
                        : 'bg-[#F6F9FB] border-[#CFDEEA] text-[#4A6B82] hover:bg-[#EAF2F8]'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span className="text-[11px] leading-tight">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Detailed Description */}
            <div>
              <label className="block text-xs font-bold text-[#1B365D] mb-1">
                Explain What Happened *
              </label>
              <textarea
                required
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe your bad experience with the host or property (e.g. host refused inspection, demanded undeclared fees, harassment, or inaccurate rooms)..."
                className="w-full text-xs p-3 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D] focus:outline-hidden focus:border-red-400 focus:bg-white resize-none"
              />
            </div>

            {/* Reporter Contact Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Your Name</label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Anonymous or Your Name"
                  className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Phone (Optional for follow-up)</label>
                <input
                  type="text"
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(e.target.value)}
                  placeholder="+63 9..."
                  className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D]"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EAF2F8]">
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-[#4A6B82] rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !details.trim()}
                className="py-2.5 px-5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-md cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Submitting Report...' : 'Submit Incident Report'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
