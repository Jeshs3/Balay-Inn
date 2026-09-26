import React, { useState } from 'react';
import { X, Calendar, Clock, Send, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { BoardingHouseListing, UserProfile } from '../types';
import { storageService } from '../services/storage';

interface Props {
  listing: BoardingHouseListing;
  currentUser: UserProfile;
  defaultType?: 'inquiry' | 'schedule_viewing' | 'apply';
  onClose: () => void;
  onSuccess: () => void;
}

export const InquiryModal: React.FC<Props> = ({
  listing,
  currentUser,
  defaultType = 'schedule_viewing',
  onClose,
  onSuccess,
}) => {
  const [type, setType] = useState<'inquiry' | 'schedule_viewing' | 'apply'>(defaultType);
  const [name, setName] = useState(currentUser.name || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [phone, setPhone] = useState(currentUser.phone || '+63 917 ');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('2:00 PM');
  const [moveInDate, setMoveInDate] = useState('');
  const [message, setMessage] = useState(
    defaultType === 'schedule_viewing'
      ? `Hello! I would like to schedule an in-person viewing of your available rooms at ${listing.title}. Please let me know what day works best.`
      : defaultType === 'apply'
      ? `Hello! I am interested in renting a bedspace/room at ${listing.title}. Here are my details.`
      : `Hello! I have a question regarding room availability and amenities at ${listing.title}.`
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      storageService.submitInquiry({
        listingId: listing.id,
        listingTitle: listing.title,
        listingAddress: `${listing.barangay}, ${listing.city}`,
        renterId: currentUser.id,
        renterName: name.trim() || 'Verified Renter',
        renterEmail: email.trim() || 'renter@demo.ph',
        renterPhone: phone.trim() || 'Unlisted',
        hostId: listing.hostId,
        type,
        targetMoveInDate: moveInDate || undefined,
        preferredViewingDate: preferredDate || undefined,
        preferredViewingTime: preferredTime || undefined,
        message: message.trim(),
      });

      setIsSubmitted(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#D2E3D8] animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-[11px] font-bold text-[#15803D] uppercase tracking-wider">
              Direct Host Contact
            </span>
            <h3 className="font-bold text-lg text-[#143823]">{listing.title}</h3>
            <p className="text-xs text-[#4D6655]">Host: {listing.hostName} ({listing.hostResponseTime})</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#F3F7F4] text-[#4D6655]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-[#E8F0EC] text-[#15803D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="font-bold text-lg text-[#143823]">Inquiry Sent to Host!</h4>
            <p className="text-xs text-[#4D6655] max-w-xs mx-auto">
              {listing.hostName} will receive your message. You can track host replies under your <strong>Profile &gt; My Inquiries</strong>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Anti-Scam Callout */}
            <div className="p-3 bg-[#FEF3C7] rounded-2xl border border-[#FCD34D] flex items-start gap-2 text-xs text-[#92400E]">
              <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              <div className="leading-tight">
                <strong>Safety Rule:</strong> Never wire money or GCash reservation fees before visiting the boarding house in person. BH Finder does not process payments.
              </div>
            </div>

            {/* Type selector */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#FAF9F5] border border-[#E8F0EC] rounded-2xl text-xs font-semibold text-[#143823]">
              <button
                type="button"
                onClick={() => setType('schedule_viewing')}
                className={`py-2 px-1 rounded-xl transition-colors ${
                  type === 'schedule_viewing'
                    ? 'bg-[#143823] text-white shadow-xs'
                    : 'hover:bg-white text-[#4D6655]'
                }`}
              >
                Schedule Viewing
              </button>
              <button
                type="button"
                onClick={() => setType('inquiry')}
                className={`py-2 px-1 rounded-xl transition-colors ${
                  type === 'inquiry'
                    ? 'bg-[#143823] text-white shadow-xs'
                    : 'hover:bg-white text-[#4D6655]'
                }`}
              >
                Ask Question
              </button>
              <button
                type="button"
                onClick={() => setType('apply')}
                className={`py-2 px-1 rounded-xl transition-colors ${
                  type === 'apply'
                    ? 'bg-[#143823] text-white shadow-xs'
                    : 'hover:bg-white text-[#4D6655]'
                }`}
              >
                Apply to Rent
              </button>
            </div>

            {/* Viewing Schedule Fields */}
            {type === 'schedule_viewing' && (
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC]">
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#15803D]" /> Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#15803D]" /> Preferred Time
                  </label>
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
                  >
                    <option value="9:00 AM">9:00 AM (Morning)</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="2:00 PM">2:00 PM (Afternoon)</option>
                    <option value="4:00 PM">4:00 PM</option>
                    <option value="6:00 PM">6:00 PM (After Shift)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Target Move-In Date */}
            {type === 'apply' && (
              <div className="p-3.5 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC]">
                <label className="block text-[11px] font-bold text-[#143823] mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#15803D]" /> Target Move-in Date
                </label>
                <input
                  type="date"
                  required
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
                />
              </div>
            )}

            {/* Renter Contact Info */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#143823] mb-1">Your Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Maria Santos"
                  className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#143823] mb-1">Mobile / Viber</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+63 917 123 4567"
                  className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
                />
              </div>
            </div>

            {/* Message Area */}
            <div>
              <label className="block text-[11px] font-semibold text-[#143823] mb-1">Message for Host</label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full text-xs p-2.5 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-[#22C55E]" />
              {isSubmitting ? 'Sending Request...' : 'Send to Host'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
