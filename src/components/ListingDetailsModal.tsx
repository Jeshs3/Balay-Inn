import React, { useState } from 'react';
import { 
  X, Heart, MapPin, Users, Bed, ShieldAlert, 
  Calendar, Check, AlertTriangle, Flag, 
  Phone, Mail, Wifi, Sparkles, Building, Lock, Clock,
  Droplets, Zap, Navigation
} from 'lucide-react';
import { BoardingHouseListing, UserProfile } from '../types';
import { VerificationBadge } from './VerificationBadge';
import { InquiryModal } from './InquiryModal';
import { ReportModal } from './ReportModal';
import { AuthModal } from './AuthModal';

interface Props {
  listing: BoardingHouseListing;
  currentUser: UserProfile;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onUserSignedIn: (user: UserProfile) => void;
}

export const ListingDetailsModal: React.FC<Props> = ({
  listing,
  currentUser,
  isSaved,
  onClose,
  onToggleSave,
  onUserSignedIn,
}) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [inquiryType, setInquiryType] = useState<'inquiry' | 'schedule_viewing' | 'apply'>('schedule_viewing');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authIntent, setAuthIntent] = useState<'contact' | 'schedule' | 'apply'>('schedule');

  const handleActionClick = (type: 'contact' | 'schedule' | 'apply') => {
    if (currentUser.role === 'guest') {
      setAuthIntent(type);
      setShowAuthModal(true);
      return;
    }
    setInquiryType(type === 'contact' ? 'inquiry' : type === 'schedule' ? 'schedule_viewing' : 'apply');
    setShowInquiryModal(true);
  };

  const handleAuthSuccess = (signedInUser: UserProfile) => {
    onUserSignedIn(signedInUser);
    setInquiryType(authIntent === 'contact' ? 'inquiry' : authIntent === 'schedule' ? 'schedule_viewing' : 'apply');
    setShowInquiryModal(true);
  };

  // Format last updated availability
  const formattedUpdate = React.useMemo(() => {
    try {
      return new Date(listing.lastAvailabilityUpdate).toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return 'Recently';
    }
  }, [listing.lastAvailabilityUpdate]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[94vh] shadow-2xl border border-[#D2E3D8] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Sticky Header Bar */}
        <div className="px-4 py-3 border-b border-[#E8F0EC] flex items-center justify-between bg-white z-10 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-[#15803D] bg-[#E8F0EC] px-2.5 py-0.5 rounded-full shrink-0">
              {listing.barangay}, {listing.city}
            </span>
            <h2 className="font-bold text-base text-[#143823] truncate">
              {listing.title}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => onToggleSave(listing.id)}
              className={`p-2 rounded-full transition-colors ${
                isSaved ? 'text-red-500 bg-red-50' : 'text-[#4D6655] hover:bg-gray-100'
              }`}
              title={isSaved ? 'Saved' : 'Save'}
            >
              <Heart className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-gray-100 text-[#4D6655]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6 flex-1">
          
          {/* Photo Gallery */}
          <div className="space-y-2">
            <div className="relative aspect-16/10 rounded-2xl overflow-hidden bg-gray-100 border border-[#D2E3D8]">
              <img
                src={listing.photos[selectedPhotoIndex] || listing.photos[0]}
                alt={listing.title}
                className="w-full h-full object-cover"
              />
              {listing.isIllustrativeDemo && (
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-xs text-white text-[11px] font-medium px-3 py-1 rounded-full border border-white/20">
                  Illustrative Prototype Demo
                </div>
              )}
              <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-xs text-white text-xs px-2.5 py-1 rounded-lg">
                Photo {selectedPhotoIndex + 1} of {listing.photos.length}
              </div>
            </div>

            {/* Thumbnail Strip */}
            {listing.photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {listing.photos.map((photo, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedPhotoIndex(idx)}
                    className={`relative w-16 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                      selectedPhotoIndex === idx
                        ? 'border-[#15803D] scale-105'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pricing & Key Numbers */}
          <div className="flex flex-wrap items-baseline justify-between gap-4 p-4 bg-[#FAF9F5] rounded-3xl border border-[#E8F0EC]">
            <div>
              <p className="text-xs font-semibold text-[#4D6655] uppercase tracking-wider">Monthly Rental Rate</p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#143823]">
                  ₱{listing.minMonthlyRent.toLocaleString()}
                </span>
                {listing.maxMonthlyRent > listing.minMonthlyRent && (
                  <span className="text-base font-bold text-[#4D6655]">
                    - ₱{listing.maxMonthlyRent.toLocaleString()}
                  </span>
                )}
                <span className="text-sm font-medium text-[#4D6655]">/ month</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-3.5 py-2 rounded-2xl bg-white border border-[#D2E3D8] text-center shadow-xs">
                <p className="text-[10px] text-[#4D6655] font-semibold uppercase">Total Capacity</p>
                <p className="text-base font-extrabold text-[#143823] flex items-center justify-center gap-1">
                  <Users className="w-4 h-4 text-[#15803D]" /> {listing.totalCapacity} beds
                </p>
              </div>

              <div className={`px-3.5 py-2 rounded-2xl border text-center shadow-xs ${
                listing.totalAvailableBeds > 0 
                  ? 'bg-[#E8F0EC] border-[#15803D] text-[#143823]'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}>
                <p className="text-[10px] font-semibold uppercase">Available Now</p>
                <p className="text-base font-extrabold flex items-center justify-center gap-1">
                  <Bed className="w-4 h-4 text-[#15803D]" /> {listing.totalAvailableBeds} beds
                </p>
              </div>
            </div>
          </div>

          {/* Last Availability Update notice */}
          <div className="flex items-center gap-2 text-xs text-[#4D6655] px-1">
            <Clock className="w-3.5 h-3.5 text-[#15803D]" />
            <span>Availability verified and updated on <strong>{formattedUpdate}</strong></span>
          </div>

          {/* Verification Badge Section */}
          <VerificationBadge verifications={listing.verifications} />

          {/* Anti-Scam Callout */}
          <div className="p-4 bg-[#FEF3C7] rounded-3xl border border-[#FCD34D] flex items-start gap-3 text-xs text-[#92400E]">
            <ShieldAlert className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-sm text-[#78350F]">No Online Payments Warning</p>
              <p className="leading-relaxed">
                BH Finder does <strong>not</strong> collect deposits or rent through this website. Schedule an in-person viewing first, inspect room ventilation and locks, and sign written terms before making any payment.
              </p>
            </div>
          </div>

          {/* Room Breakdown & Transparency Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#143823] flex items-center gap-2">
                <Building className="w-4 h-4 text-[#15803D]" />
                Room Types &amp; Bed Availability
              </h3>
              <span className="text-xs text-[#4D6655]">Transparent bed count</span>
            </div>

            <div className="space-y-2.5">
              {listing.rooms.map((room) => (
                <div
                  key={room.id}
                  className="p-3.5 bg-white rounded-2xl border border-[#D2E3D8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-[#143823]">{room.name}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        room.genderRule === 'female_only'
                          ? 'bg-pink-100 text-pink-700'
                          : room.genderRule === 'male_only'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {room.genderRule === 'female_only' ? 'Women Only' : room.genderRule === 'male_only' ? 'Men Only' : 'Co-ed / All'}
                      </span>
                      {room.hasAircon && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200">
                          Aircon
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4D6655]">{room.utilityDetails}</p>
                    <div className="flex items-center gap-3 text-[11px] text-[#2A4736] pt-1">
                      <span>Security Deposit: <strong>₱{room.securityDeposit.toLocaleString()}</strong></span>
                      <span>•</span>
                      <span>Advance Rent: <strong>{room.advanceRentMonths} month</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E8F0EC]">
                    <span className="text-lg font-extrabold text-[#143823]">
                      ₱{room.monthlyRent.toLocaleString()}
                      <span className="text-xs font-normal text-[#4D6655]">/mo</span>
                    </span>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      room.availableBeds > 0
                        ? 'bg-[#E8F0EC] text-[#15803D]'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {room.availableBeds > 0 ? `${room.availableBeds} beds available` : 'Occupied'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h3 className="font-bold text-base text-[#143823]">About This Boarding House</h3>
            <p className="text-xs text-[#2A4736] leading-relaxed whitespace-pre-line bg-[#FAF9F5] p-4 rounded-2xl border border-[#E8F0EC]">
              {listing.fullDescription}
            </p>
          </div>

          {/* Detailed Living & Utility Specifications */}
          {listing.specifications && (
            <div className="space-y-2.5">
              <h3 className="font-bold text-base text-[#143823] flex items-center gap-2">
                <Building className="w-4 h-4 text-[#15803D]" />
                Utility &amp; Property Specifications
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {listing.specifications.wifiDetails && (
                  <div className="p-3 bg-white rounded-2xl border border-[#D2E3D8] flex items-start gap-2.5">
                    <Wifi className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">WiFi &amp; Internet</span>
                      <span className="text-xs font-semibold text-[#143823]">{listing.specifications.wifiDetails}</span>
                    </div>
                  </div>
                )}

                {listing.specifications.waterDetails && (
                  <div className="p-3 bg-white rounded-2xl border border-[#D2E3D8] flex items-start gap-2.5">
                    <Droplets className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Water Connection</span>
                      <span className="text-xs font-semibold text-[#143823]">{listing.specifications.waterDetails}</span>
                    </div>
                  </div>
                )}

                {listing.specifications.electricityDetails && (
                  <div className="p-3 bg-white rounded-2xl border border-[#D2E3D8] flex items-start gap-2.5">
                    <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Electricity &amp; Metering</span>
                      <span className="text-xs font-semibold text-[#143823]">{listing.specifications.electricityDetails}</span>
                    </div>
                  </div>
                )}

                {listing.specifications.roadProximity && (
                  <div className="p-3 bg-white rounded-2xl border border-[#D2E3D8] flex items-start gap-2.5">
                    <Navigation className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Highway &amp; Road Access</span>
                      <span className="text-xs font-semibold text-[#143823]">{listing.specifications.roadProximity}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Amenities Grid */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-base text-[#143823] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#15803D]" />
              Amenities &amp; Inclusions
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {listing.amenities.map((amenity, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2.5 bg-white rounded-xl border border-[#D2E3D8] text-xs text-[#143823]">
                  <Check className="w-4 h-4 text-[#15803D] shrink-0" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* House Rules */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-base text-[#143823] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#15803D]" />
              House Rules &amp; Policies
            </h3>
            <div className="space-y-1.5 bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E8F0EC]">
              {listing.houseRules.map((rule, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-[#2A4736]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#15803D] shrink-0 mt-1.5"></span>
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Approximate Location */}
          <div className="space-y-2">
            <h3 className="font-bold text-base text-[#143823] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#15803D]" />
              Location &amp; Landmark
            </h3>
            <div className="p-3 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC] space-y-1 text-xs text-[#2A4736]">
              <p className="font-bold text-[#143823]">{listing.barangay}, {listing.city}, {listing.province}</p>
              <p className="text-[#4D6655]">{listing.nearbyLandmark}</p>
              <p className="text-[11px] text-[#8C9E92] italic pt-1">
                * Exact door &amp; lot number is shared upon scheduling a viewing to protect tenant privacy.
              </p>
            </div>
          </div>

          {/* Host Card */}
          <div className="p-4 bg-white rounded-3xl border border-[#D2E3D8] shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F0EC] text-[#15803D] font-bold text-lg flex items-center justify-center">
                {listing.hostName.charAt(0)}
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#143823]">{listing.hostName}</h4>
                <p className="text-xs text-[#4D6655]">Host member since {listing.hostJoinedDate}</p>
                <p className="text-[11px] text-[#15803D] font-medium">Typical response: {listing.hostResponseTime}</p>
              </div>
            </div>

            <button
              onClick={() => handleActionClick('contact')}
              className="py-2 px-3.5 bg-[#FAF9F5] hover:bg-[#E8F0EC] text-[#143823] rounded-2xl border border-[#D2E3D8] font-semibold text-xs transition-colors shrink-0"
            >
              Ask Host
            </button>
          </div>

          {/* Report Button */}
          <div className="pt-2 text-center">
            <button
              onClick={() => setShowReportModal(true)}
              className="text-xs text-[#8C9E92] hover:text-red-600 transition-colors inline-flex items-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5" />
              Report listing for fake property, wrong price, or payment pressure
            </button>
          </div>
        </div>

        {/* Sticky Action Footer */}
        <div className="p-3 sm:p-4 bg-white border-t border-[#E8F0EC] flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => handleActionClick('contact')}
            className="flex-1 py-3 px-3 bg-[#FAF9F5] hover:bg-[#E8F0EC] text-[#143823] rounded-2xl border border-[#D2E3D8] font-bold text-xs transition-colors text-center"
          >
            Contact Host
          </button>
          
          <button
            onClick={() => handleActionClick('schedule')}
            className="flex-2 py-3 px-4 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            <Calendar className="w-4 h-4 text-[#22C55E]" />
            Schedule In-Person Viewing
          </button>
        </div>
      </div>

      {/* Inquiry / Viewing Modal */}
      {showInquiryModal && (
        <InquiryModal
          listing={listing}
          currentUser={currentUser}
          defaultType={inquiryType}
          onClose={() => setShowInquiryModal(false)}
          onSuccess={() => {}}
        />
      )}

      {/* Report Modal */}
      {showReportModal && (
        <ReportModal
          listing={listing}
          currentUser={currentUser}
          onClose={() => setShowReportModal(false)}
          onSuccess={() => {}}
        />
      )}

      {/* Auth Modal (if guest taps Contact/Schedule) */}
      {showAuthModal && (
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
          actionContextText={`To ${authIntent === 'contact' ? 'contact the host' : 'schedule a viewing'} for ${listing.title}, please sign in as a renter.`}
        />
      )}
    </div>
  );
};
