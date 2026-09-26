import React, { useState } from 'react';
import { X, AlertOctagon, CheckCircle2, Shield } from 'lucide-react';
import { BoardingHouseListing, UserProfile, ListingReport } from '../types';
import { storageService } from '../services/storage';

interface Props {
  listing: BoardingHouseListing;
  currentUser: UserProfile;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReportModal: React.FC<Props> = ({
  listing,
  currentUser,
  onClose,
  onSuccess,
}) => {
  const [reason, setReason] = useState<ListingReport['reason']>('fake_property');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const reasonsList: { value: ListingReport['reason']; title: string; desc: string }[] = [
    {
      value: 'payment_pressure',
      title: 'Payment Pressure / Demanding Wire',
      desc: 'Host pressured me to send GCash or money transfer before inspecting the room.',
    },
    {
      value: 'fake_property',
      title: 'Fake Property / Incorrect Address',
      desc: 'Address does not exist, photos belong to another building, or building is closed.',
    },
    {
      value: 'misleading_price',
      title: 'Misleading Price or Hidden Charges',
      desc: 'Quoted monthly rent differs from listing or undisclosed mandatory fees.',
    },
    {
      value: 'unavailable_room',
      title: 'Unavailable Room (Ghost Listing)',
      desc: 'Host confirmed all beds are full or property is permanently closed.',
    },
    {
      value: 'impersonation',
      title: 'Impersonation / Unauthorized Sub-lease',
      desc: 'The lister is not the actual owner, authorized manager, or landlord.',
    },
    {
      value: 'other',
      title: 'Other Policy Violation',
      desc: 'Unsafe living conditions, harassment, discriminatory house rules, etc.',
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      storageService.submitReport({
        listingId: listing.id,
        listingTitle: listing.title,
        hostId: listing.hostId,
        reporterId: currentUser.id,
        reporterName: currentUser.name || 'Anonymous Searcher',
        reason,
        details: details.trim(),
      });

      setSubmitted(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1800);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#D2E3D8] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#143823]">Report Listing</h3>
              <p className="text-xs text-[#4D6655] line-clamp-1">{listing.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#F3F7F4] text-[#4D6655]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#E8F0EC] text-[#15803D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="font-bold text-base text-[#143823]">Report Ingested for Review</h4>
            <p className="text-xs text-[#4D6655]">
              Thank you for keeping Lapu-Lapu City boarding houses safe. Our moderation team has queued this listing for immediate audit.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="bg-[#FAF9F5] p-3 rounded-2xl border border-[#E8F0EC] flex items-center gap-2 text-xs text-[#4D6655]">
              <Shield className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>Your report is anonymous to the host and sent directly to moderators.</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#143823] mb-2">Select Primary Reason</label>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {reasonsList.map(r => (
                  <label
                    key={r.value}
                    className={`block p-2.5 rounded-2xl border cursor-pointer transition-colors ${
                      reason === r.value
                        ? 'bg-[#E8F0EC] border-[#15803D] text-[#143823]'
                        : 'bg-white hover:bg-[#FAF9F5] border-[#D2E3D8] text-[#2A4736]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="reportReason"
                        value={r.value}
                        checked={reason === r.value}
                        onChange={() => setReason(r.value)}
                        className="text-[#15803D] focus:ring-[#15803D]"
                      />
                      <span className="font-bold text-xs">{r.title}</span>
                    </div>
                    <p className="text-[11px] text-[#4D6655] pl-5 mt-0.5 leading-snug">{r.desc}</p>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#143823] mb-1">
                Specific Details &amp; Evidence
              </label>
              <textarea
                required
                rows={3}
                placeholder="Explain what happened (e.g. host requested ₱2,000 reservation fee on GCash, refused viewing)..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full text-xs p-2.5 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D] resize-none"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#4D6655] rounded-2xl font-semibold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !details.trim()}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-semibold text-xs transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
