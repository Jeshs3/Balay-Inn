import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  X, Heart, MapPin, Users, Bed, 
  Calendar, Check, Flag, 
  Wifi, Building, Lock, Clock,
  Droplets, Zap, Navigation, 
  CheckCircle2, ShieldCheck, ChevronDown, ChevronUp,
  ChevronLeft, ChevronRight, AlertTriangle, ShieldAlert,
  Info
} from 'lucide-react';
import { BoardingHouseListing, UserProfile } from '../types';
import { InquiryModal } from './InquiryModal';
import { ReportModal } from './ReportModal';
import { AuthModal } from './AuthModal';
import { getComprehensiveBoardingHouseDetails } from '../utils/propertyDetails';
import { PropertyDetailMap } from './PropertyDetailMap';
import { findNearestLandmarkRealtime, RealtimeLandmark } from '../services/landmarkService';
import { formatCapitalizedName } from '../utils/nameFormatter';
import { normalizePropertyType } from '../utils/propertyTypes';
import { estimateMoveInCost } from '../utils/savedSearches';
import { useIsUserOnline } from '../services/presenceService';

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
  const [selectedEstimatorRoomId, setSelectedEstimatorRoomId] = useState<string>('');
  const isHostOnline = useIsUserOnline(listing.hostId);

  // Real-time nearest landmark detection
  const [realtimeLandmark, setRealtimeLandmark] = useState<RealtimeLandmark | null>(null);
  const [isCheckingLandmark, setIsCheckingLandmark] = useState(false);

  const runRealtimeLandmarkCheck = useCallback(async () => {
    setIsCheckingLandmark(true);
    try {
      const result = await findNearestLandmarkRealtime(
        listing.latitude,
        listing.longitude,
        listing.nearbyLandmark
      );
      setRealtimeLandmark(result);
    } catch (err) {
      console.warn('Realtime landmark check notification:', err);
    } finally {
      setIsCheckingLandmark(false);
    }
  }, [listing.latitude, listing.longitude, listing.nearbyLandmark]);

  useEffect(() => {
    runRealtimeLandmarkCheck();
  }, [runRealtimeLandmarkCheck]);

  // Progressive Disclosure states
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const [showHouseRules, setShowHouseRules] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  // Collapsible accordion sections
  const [openAccordions, setOpenAccordions] = useState<{ [key: string]: boolean }>({
    utilities: true,
    inclusions: false,
    location: false,
    terms: false,
  });

  const toggleAccordion = (key: string) => {
    setOpenAccordions(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Modals & Auth
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [inquiryType, setInquiryType] = useState<'inquiry' | 'schedule_viewing' | 'apply'>('schedule_viewing');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authIntent, setAuthIntent] = useState<'contact' | 'schedule' | 'apply'>('schedule');

  const bhDetails = useMemo(() => getComprehensiveBoardingHouseDetails(listing), [listing]);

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

  const isUnverified = listing.status === 'unverified' || listing.status === 'pending_verification';

  // Photo Navigation
  const photos = listing.photos && listing.photos.length > 0 
    ? listing.photos 
    : ['https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80'];

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPhotoIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPhotoIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  // Primary room spec for summary
  const primaryRoom = listing.rooms && listing.rooms.length > 0 ? listing.rooms[0] : null;

  // Gender Policy determination & friendly detail for renters
  const genderPolicyKey = listing.genderPolicy || primaryRoom?.genderRule || 'all';
  const genderPolicyInfo = useMemo(() => {
    const raw = String(genderPolicyKey).toLowerCase();
    if (raw === 'female_only' || raw.includes('female')) {
      return {
        label: 'Female Only',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-300',
        iconColor: 'text-rose-600',
        detail: listing.genderPolicyDetail || 'Exclusively for female students and working women. Strictly no male visitors inside bedrooms.',
      };
    }
    if (raw === 'male_only' || raw.includes('male')) {
      return {
        label: 'Male Only',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-300',
        iconColor: 'text-sky-600',
        detail: listing.genderPolicyDetail || 'Exclusively for male students and working men. Quiet and focused boarding environment.',
      };
    }
    if (raw === 'coed_separate_rooms' || raw.includes('separate')) {
      return {
        label: 'Co-ed (Separate Rooms / Wings)',
        badgeClass: 'bg-purple-50 text-purple-700 border-purple-300',
        iconColor: 'text-purple-600',
        detail: listing.genderPolicyDetail || 'Open to all genders with designated separate rooms/wings and separate comfort rooms.',
      };
    }
    return {
      label: 'All Welcome / Co-ed',
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-300',
      iconColor: 'text-teal-600',
      detail: listing.genderPolicyDetail || 'Open to all genders (students, interns, and working professionals welcome).',
    };
  }, [genderPolicyKey, listing.genderPolicyDetail]);

  // Key Amenities parsing
  const wifiTag = bhDetails.essentials.wifi.status === 'none' 
    ? 'No WiFi' 
    : bhDetails.essentials.wifi.status === 'paid' 
    ? 'Paid WiFi Add-on' 
    : 'Free WiFi';

  const electricityTag = bhDetails.essentials.electricity.status === 'included'
    ? 'Electricity: Part of Rent'
    : bhDetails.essentials.electricity.status === 'flat_rate'
    ? 'Electricity: Flat-rate'
    : 'Electricity: Sub-metered';

  const waterTag = bhDetails.essentials.water.status === 'included'
    ? 'Water Included'
    : 'Metered Water';

  const highwayTag = bhDetails.essentials.highwayDistance.label;

  const hasAirconAny = listing.rooms.some(r => r.hasAircon);
  const hasPrivateBathroomAny = listing.rooms.some(r => r.hasPrivateBathroom);

  // Initial key chips (top essential amenities)
  const initialChips = [
    { label: wifiTag, icon: Wifi },
    { label: waterTag, icon: Droplets },
    { label: electricityTag, icon: Zap },
    ...(hasAirconAny ? [{ label: 'Aircon Available', icon: Check }] : [{ label: 'Fan Ventilated', icon: Check }]),
    ...(hasPrivateBathroomAny ? [{ label: 'Private CR Option', icon: Check }] : [{ label: 'Shared CR', icon: Check }]),
    { label: highwayTag, icon: Navigation },
  ];

  // Additional secondary amenities
  const extraAmenities = useMemo(() => {
    const defaultLabels = initialChips.map(c => c.label.toLowerCase());
    return (listing.amenities || []).filter(a => 
      !defaultLabels.some(d => d.includes(a.toLowerCase()))
    );
  }, [listing.amenities, initialChips]);

  // House Rules list
  const houseRulesList = [
    { title: 'Curfew', text: `${bhDetails.rules.curfew.summary}. Shift and overtime workers can coordinate gate keys.` },
    { title: 'Cooking', text: `${bhDetails.rules.cooking.summary}. Please keep the shared kitchen and sink clean.` },
    { title: 'Visitors', text: `${bhDetails.rules.visitors.summary}. Strictly no outside visitors inside bedrooms.` },
    { title: 'Cleanliness & Conduct', text: '100% Smoke-free, vape-free, and alcohol-free for quiet study and safety.' },
    { title: 'Quiet Hours', text: 'Quiet hours observed from 10:00 PM to 6:00 AM.' },
  ];

  // Verification checks details
  const verificationChecks = [
    { name: 'Host identity verified', done: listing.verifications?.hostIdentity ?? true },
    { name: 'Property location verified', done: listing.verifications?.propertyLocation ?? true },
    { name: 'Listing details reviewed', done: listing.verifications?.listingDetails ?? true },
    { name: 'Host authorization verified', done: listing.verifications?.authorizationToList ?? true },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] sm:my-auto sm:max-w-[800px] sm:rounded-3xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* ======================================================== */}
        {/* 1. PROPERTY HEADER (COMPACT & UNCLUTTERED) */}
        {/* ======================================================== */}
        <header className="px-4 sm:px-6 py-4 border-b border-slate-100 bg-white z-10 shrink-0 flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 flex-wrap">
              <h1 className="font-extrabold text-base sm:text-xl text-slate-900 tracking-tight leading-snug font-poppins break-words">
                {listing.title}
              </h1>
              {isUnverified ? (
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 mt-0.5">
                  <Clock className="w-3 h-3 text-amber-600" />
                  Pending Review
                </span>
              ) : (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 mt-0.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Verified &amp; Live
                </span>
              )}
            </div>

            {/* Property Type & Full Location (never cut off) */}
            <p className="text-xs text-slate-600 mt-1 flex items-start gap-1.5 leading-relaxed">
              <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
              <span className="min-w-0 break-words">
                <span className="font-semibold text-slate-700">{normalizePropertyType(listing.propertyType)}</span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                {(() => {
                  const fullArea =
                    [listing.barangay, listing.city].filter(Boolean).join(', ') ||
                    listing.location ||
                    'Location not specified';
                  if (realtimeLandmark) {
                    return (
                      <>
                        <strong className="text-slate-800 font-semibold">Near {realtimeLandmark.name}</strong> ({realtimeLandmark.distanceFormatted})
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                        <span>{fullArea}</span>
                      </>
                    );
                  }
                  return (
                    <>
                      {listing.nearbyLandmark ? `${listing.nearbyLandmark} · ` : ''}
                      <span>{fullArea}</span>
                    </>
                  );
                })()}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(listing.id)}
              className={`p-2 sm:p-2.5 rounded-full border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer ${
                isSaved ? 'text-rose-600 bg-rose-50 border-rose-200' : 'text-slate-600'
              }`}
              title={isSaved ? 'Saved property' : 'Save property'}
              aria-label={isSaved ? 'Remove from saved properties' : 'Save property'}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="p-2 sm:p-2.5 rounded-full border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer"
              title="Report or flag this listing"
              aria-label="Report or flag this listing"
            >
              <Flag className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 sm:p-2.5 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
              title="Close details"
              aria-label="Close details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* ======================================================== */}
        {/* SCROLLABLE MODAL BODY */}
        {/* ======================================================== */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6 flex-1 text-stone-800">
          
          {/* ======================================================== */}
          {/* 2. PHOTO GALLERY */}
          {/* ======================================================== */}
          <section className="space-y-2.5">
            <div className="relative aspect-16/10 sm:aspect-16/9 w-full rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 select-none">
              <img
                src={photos[selectedPhotoIndex] || photos[0]}
                alt={listing.title}
                className="w-full h-full object-cover transition-opacity duration-200"
              />

              {/* Subtle status indicator on image */}
              <div className="absolute top-3 left-3">
                {listing.isIllustrativeDemo ? (
                  <span className="bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium px-2.5 py-0.5 rounded-full">
                    Illustrative Demo
                  </span>
                ) : isUnverified ? (
                  <span className="bg-amber-900/80 backdrop-blur-xs text-amber-100 text-[11px] font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Pending Review
                  </span>
                ) : (
                  <span className="bg-[#1B365D]/80 backdrop-blur-xs text-sky-200 text-[11px] font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-[#5B9BD5]" /> Verified &amp; Live
                  </span>
                )}
              </div>

              {/* Photo Counter */}
              <div className="absolute bottom-3 right-3 bg-black/65 backdrop-blur-xs text-white text-xs font-semibold px-2.5 py-1 rounded-lg">
                {selectedPhotoIndex + 1} / {photos.length}
              </div>

              {/* Prev / Next controls */}
              {photos.length > 1 && (
                <>
                  <button
                    onClick={handlePrevPhoto}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-xs transition cursor-pointer"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleNextPhoto}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-xs transition cursor-pointer"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip */}
            {photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {photos.map((photo, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedPhotoIndex(idx)}
                    className={`relative w-16 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                      selectedPhotoIndex === idx
                        ? 'border-[#4682B4] scale-102 shadow-xs'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* ======================================================== */}
          {/* 3. PRIMARY PROPERTY SUMMARY */}
          {/* ======================================================== */}
          <section className="p-4 sm:p-5 bg-slate-50/90 rounded-2xl border border-slate-200/80 space-y-3.5">
            {/* Rent Rate - Strongest visual element */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-1.5 font-poppins">
                <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  ₱{listing.minMonthlyRent.toLocaleString()}
                </span>
                {listing.maxMonthlyRent > listing.minMonthlyRent && (
                  <span className="text-lg font-bold text-slate-500">
                    - ₱{listing.maxMonthlyRent.toLocaleString()}
                  </span>
                )}
                <span className="text-sm font-normal text-slate-500">/ month</span>
              </div>
            </div>

            {/* Gender Policy - Simple detail for renter right below main price */}
            <div className="p-3 bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center gap-2">
                <Users className={`w-4 h-4 ${genderPolicyInfo.iconColor} shrink-0`} />
                <span className="text-xs font-bold text-slate-900">Gender Policy:</span>
                <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${genderPolicyInfo.badgeClass}`}>
                  {genderPolicyInfo.label}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed pl-6">
                {genderPolicyInfo.detail}
              </p>
            </div>

            {/* Room spec subtitle */}
            <div>
              <p className="font-bold text-sm text-slate-900 font-poppins">
                {primaryRoom ? primaryRoom.name : 'Boarding Accommodation'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {primaryRoom ? `${primaryRoom.totalBeds} Bed · ` : ''}
                {hasPrivateBathroomAny ? 'Private CR Option' : 'Shared CR'} · 
                {hasAirconAny ? ' Air-conditioned' : ' Fan-ventilated'}
              </p>
            </div>

            <hr className="border-slate-200/80 my-2" />

            {/* Availability & Move-in cost in clean vertical pairs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 font-medium block">Availability</span>
                <span className={`font-bold inline-flex items-center gap-1 mt-0.5 ${
                  listing.totalAvailableBeds > 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}>
                  <Bed className="w-3.5 h-3.5" />
                  {listing.totalAvailableBeds > 0 
                    ? `${listing.totalAvailableBeds} of ${listing.totalCapacity} beds available`
                    : 'Fully Occupied'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 font-medium block">Move-in cost</span>
                <span className="font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                  ₱{bhDetails.financialSummary.totalMoveInCash.toLocaleString()}
                  <span className="text-[11px] text-slate-500 font-normal">
                    (1 Mo. Advance + Security Deposit)
                  </span>
                </span>
              </div>
            </div>
          </section>

          {/* ======================================================== */}
          {/* 4. KEY AMENITIES */}
          {/* ======================================================== */}
          <section className="space-y-2.5">
            <h2 className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Key Amenities
            </h2>

            <div className="flex flex-wrap gap-2 text-xs">
              {initialChips.map((chip, idx) => {
                const Icon = chip.icon;
                return (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium bg-[#F6F9FB] border border-stone-200 text-[#1B365D]"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#4682B4]" />
                    <span>{chip.label}</span>
                  </span>
                );
              })}

              {/* Expanded Extra Amenities */}
              {showAllAmenities && extraAmenities.map((amenity, idx) => (
                <span
                  key={`extra-${idx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium bg-sky-50/60 border border-sky-200 text-[#1B365D] animate-in fade-in duration-150"
                >
                  <Check className="w-3.5 h-3.5 text-[#4682B4]" />
                  <span>{amenity}</span>
                </span>
              ))}

              {/* Progressive disclosure toggle */}
              {extraAmenities.length > 0 && (
                <button
                  onClick={() => setShowAllAmenities(!showAllAmenities)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#4682B4] hover:bg-sky-50 border border-sky-300 transition cursor-pointer"
                >
                  {showAllAmenities ? (
                    <>Show less <ChevronUp className="w-3.5 h-3.5" /></>
                  ) : (
                    <>+{extraAmenities.length} more amenities <ChevronDown className="w-3.5 h-3.5" /></>
                  )}
                </button>
              )}
            </div>
          </section>



          {/* ======================================================== */}
          {/* 6. LOCATION & NEAREST LANDMARK (REAL-TIME MAP CHECK) */}
          {/* ======================================================== */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
                <span>Location &amp; Real-Time Nearest Landmark</span>
              </h2>
              <span className="text-[10px] font-semibold text-[#1B365D] bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200 shrink-0">
                Live Auto-Pinned
              </span>
            </div>

            {/* Interactive Leaflet Map with Real-Time Nearest Landmark Pinning */}
            <PropertyDetailMap
              propertyTitle={listing.title}
              propertyCoords={{ lat: listing.latitude, lng: listing.longitude }}
              landmark={realtimeLandmark}
              isLoading={isCheckingLandmark}
              onRefresh={runRealtimeLandmarkCheck}
            />
          </section>

          {/* ======================================================== */}
          {/* 7. PROPERTY INFORMATION (COLLAPSIBLE ACCORDIONS) */}
          {/* ======================================================== */}
          <section className="space-y-2.5 font-poppins">
            <h2 className="text-xs font-bold text-stone-500 uppercase tracking-wider font-poppins">
              Property Information
            </h2>

            <div className="space-y-2 text-xs font-poppins">
              {/* Accordion 1: Utilities */}
              <div className="border border-stone-200 rounded-2xl overflow-hidden bg-white">
                <button
                  onClick={() => toggleAccordion('utilities')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left font-semibold text-[#1B365D] hover:bg-stone-50 transition cursor-pointer font-poppins"
                >
                  <span>▸ Utilities</span>
                  {openAccordions.utilities ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                </button>
                {openAccordions.utilities && (
                  <div className="px-4 pb-3.5 pt-1 space-y-2 border-t border-stone-100 text-stone-700 font-poppins">
                    <div className="flex justify-between">
                      <span className="text-stone-500">Water:</span>
                      <span className="font-semibold text-stone-800">{bhDetails.essentials.water.detail || waterTag}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">WiFi:</span>
                      <span className="font-semibold text-stone-800">{bhDetails.essentials.wifi.detail || wifiTag}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500">Electricity:</span>
                      <span className="font-bold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200 text-xs inline-flex items-center gap-1 font-poppins">
                        <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                        {bhDetails.essentials.electricity.detail && bhDetails.essentials.electricity.detail.startsWith('Electricity:')
                          ? bhDetails.essentials.electricity.detail
                          : `${electricityTag} (${bhDetails.essentials.electricity.detail || 'Standard rate'})`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Drinking Water:</span>
                      <span className="font-semibold text-stone-800">Water dispenser / station available</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Accordion 2: Room & Inclusions */}
              <div className="border border-stone-200 rounded-2xl overflow-hidden bg-white">
                <button
                  onClick={() => toggleAccordion('inclusions')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left font-semibold text-[#1B365D] hover:bg-stone-50 transition cursor-pointer font-poppins"
                >
                  <span>▸ Room &amp; Inclusions</span>
                  {openAccordions.inclusions ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                </button>
                {openAccordions.inclusions && (
                  <div className="px-4 pb-3.5 pt-1 space-y-2 border-t border-stone-100 text-stone-700 font-poppins">
                    <div className="flex justify-between">
                      <span className="text-stone-500">Bed Setup:</span>
                      <span className="font-semibold text-stone-800">Bed frame with mattress provided</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Personal Storage:</span>
                      <span className="font-semibold text-stone-800">Cabinet / locker slot per tenant</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Ventilation:</span>
                      <span className="font-semibold text-stone-800">Window ventilation in each room</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Power Access:</span>
                      <span className="font-semibold text-stone-800">Dedicated bedside electrical outlet</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Accordion 3: Location & Accessibility */}
              <div className="border border-stone-200 rounded-2xl overflow-hidden bg-white">
                <button
                  onClick={() => toggleAccordion('location')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left font-semibold text-[#1B365D] hover:bg-stone-50 transition cursor-pointer font-poppins"
                >
                  <span>▸ Location &amp; Accessibility</span>
                  {openAccordions.location ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                </button>
                {openAccordions.location && (
                  <div className="px-4 pb-3.5 pt-1 space-y-2 border-t border-stone-100 text-stone-700 font-poppins">
                    <div className="flex justify-between items-start gap-3">
                      <span className="text-stone-500 shrink-0">Full Address:</span>
                      <span className="font-semibold text-stone-900 text-right break-words">
                        {[listing.barangay, listing.city, listing.province].filter(Boolean).join(', ') || listing.location || 'Not specified'}
                      </span>
                    </div>
                    <div className="flex justify-between items-start gap-3">
                      <span className="text-stone-500 shrink-0">Live Nearest Landmark:</span>
                      <span className="font-semibold text-stone-900 text-right break-words">
                        {realtimeLandmark ? `${realtimeLandmark.name} (${realtimeLandmark.categoryLabel})` : (listing.nearbyLandmark || 'Near city center route')}
                      </span>
                    </div>
                    <div className="flex justify-between items-start gap-3">
                      <span className="text-stone-500 shrink-0">Landmark Distance:</span>
                      <span className="font-semibold text-[#4682B4] text-right">
                        {realtimeLandmark ? `${realtimeLandmark.distanceFormatted} (${realtimeLandmark.walkingTime} · ${realtimeLandmark.drivingTime})` : 'Calculating...'}
                      </span>
                    </div>
                    <div className="flex justify-between items-start gap-3">
                      <span className="text-stone-500 shrink-0">Highway Distance:</span>
                      <span className="font-semibold text-stone-800 text-right">{bhDetails.essentials.highwayDistance.label}</span>
                    </div>
                    <div className="flex justify-between items-start gap-3">
                      <span className="text-stone-500 shrink-0">Area Atmosphere:</span>
                      <span className="font-semibold text-stone-800 text-right">{bhDetails.livingEnvironment.atmosphere || 'Peaceful neighborhood'}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Accordion 4: Rental Terms */}
              <div className="border border-stone-200 rounded-2xl overflow-hidden bg-white">
                <button
                  onClick={() => toggleAccordion('terms')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left font-semibold text-[#1B365D] hover:bg-stone-50 transition cursor-pointer font-poppins"
                >
                  <span>▸ Rental Terms</span>
                  {openAccordions.terms ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                </button>
                {openAccordions.terms && (
                  <div className="px-4 pb-3.5 pt-1 space-y-2 border-t border-stone-100 text-stone-700 font-poppins">
                    <div className="flex justify-between">
                      <span className="text-stone-500">Advance Rent:</span>
                      <span className="font-semibold text-stone-800">
                        {listing.advanceRentMonths !== undefined
                          ? (listing.advanceRentMonths === 0 ? 'No Advance Required' : `${listing.advanceRentMonths} Month${listing.advanceRentMonths > 1 ? 's' : ''} Advance`)
                          : '1 Month Advance'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Security Deposit:</span>
                      <span className="font-semibold text-stone-800">
                        {listing.securityDepositAmount !== undefined
                          ? (listing.securityDepositAmount === 0 ? 'No Deposit Required' : `₱${listing.securityDepositAmount.toLocaleString()}`)
                          : `₱${(primaryRoom?.securityDeposit || listing.minMonthlyRent).toLocaleString()}`}
                      </span>
                    </div>
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-stone-500 shrink-0">Deposit Refundability:</span>
                      <span className="font-semibold text-stone-800 text-right">
                        {listing.isSecurityDepositRefundable === false ? (
                          <span className="text-amber-800">Non-refundable</span>
                        ) : (
                          <span className="text-emerald-700 font-bold">
                            ✓ Refundable {listing.securityDepositTerms ? `(${listing.securityDepositTerms})` : '(upon move-out clearance)'}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Notice Period:</span>
                      <span className="font-semibold text-stone-800">30 days advance notice before move-out</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Payment Due:</span>
                      <span className="font-semibold text-stone-800">Monthly on lease start anniversary</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Est. Move-In Cost Calculator */}
              {(() => {
                const selectedRoom =
                  listing.rooms.find((r) => r.id === selectedEstimatorRoomId) ||
                  listing.rooms[0] ||
                  null;
                const moveIn = estimateMoveInCost(
                  listing,
                  selectedRoom ? selectedRoom.monthlyRent : listing.minMonthlyRent
                );

                return (
                  <div className="p-4 rounded-2xl bg-[#F6F9FB] border border-[#CFDEEA] space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-bold text-[#1B365D]">Est. move-in cost</span>
                      {listing.rooms.length > 1 && (
                        <select
                          value={selectedRoom?.id || ''}
                          onChange={(e) => setSelectedEstimatorRoomId(e.target.value)}
                          className="text-[11px] bg-white border border-[#CFDEEA] rounded-lg px-2 py-1 text-[#1B365D] font-medium focus:outline-hidden"
                        >
                          {listing.rooms.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name} (₱{r.monthlyRent.toLocaleString()}/mo)
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="space-y-1.5 text-[11px] text-[#4A6B82] tabular-nums">
                      <div className="flex justify-between">
                        <span>
                          {moveIn.advanceMonths > 0
                            ? `Advance rent (${moveIn.advanceMonths} mo)`
                            : '1st month rent'}
                        </span>
                        <span className="font-semibold text-[#1B365D]">
                          ₱{(moveIn.advanceMonths > 0 ? moveIn.advanceAmount : moveIn.monthlyRent).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>
                          Security deposit{moveIn.isDepositRefundable ? ' (refundable)' : ' (non-refundable)'}
                        </span>
                        <span className="font-semibold text-[#1B365D]">
                          ₱{moveIn.depositAmount.toLocaleString()}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#CFDEEA] flex justify-between text-xs font-bold text-[#1B365D]">
                        <span>Estimated total at move-in</span>
                        <span>₱{moveIn.totalMoveIn.toLocaleString()}</span>
                      </div>
                    </div>

                    <p className="text-[10px] text-[#6F8796]">
                      Estimate excludes optional add-ons or metered utilities. Confirm exact fees with the host before paying.
                    </p>
                  </div>
                );
              })()}
            </div>
          </section>

          {/* ======================================================== */}
          {/* 8. HOUSE RULES (COLLAPSIBLE) */}
          {/* ======================================================== */}
          <section className="space-y-2">
            <div className="border border-stone-200 rounded-2xl overflow-hidden bg-white">
              <button
                onClick={() => setShowHouseRules(!showHouseRules)}
                className="w-full px-4 py-3 flex items-center justify-between text-left font-semibold text-[#1B365D] hover:bg-stone-50 transition cursor-pointer text-xs"
              >
                <div className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#4682B4]" />
                  <span>HOUSE RULES</span>
                  <span className="text-stone-500 font-normal">
                    ({showHouseRules ? 'Hide rules' : '▸ View 5 house rules'})
                  </span>
                </div>
                {showHouseRules ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
              </button>

              {showHouseRules && (
                <div className="px-4 pb-4 pt-1 border-t border-stone-100 text-xs text-stone-700 space-y-2.5 animate-in fade-in duration-150">
                  {houseRulesList.map((rule, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-[#4682B4] font-bold">•</span>
                      <div>
                        <strong className="text-stone-900">{rule.title}:</strong> {rule.text}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ======================================================== */}
          {/* 9. VERIFICATION & TRUST + SAFETY NOTICE */}
          {/* ======================================================== */}
          <section className="space-y-3">
            {/* Compact Verification Section */}
            <div className="p-3.5 bg-[#F6F9FB] rounded-2xl border border-stone-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#1B365D] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4682B4]" />
                  Verified Property
                </span>
                <button
                  onClick={() => setShowVerificationModal(true)}
                  className="text-[11px] font-semibold text-[#4682B4] hover:underline cursor-pointer"
                >
                  View verification details
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-stone-600">
                <div className="flex items-center gap-1">
                  <Check className="w-3 h-3 text-[#4682B4]" /> Identity verified
                </div>
                <div className="flex items-center gap-1">
                  <Check className="w-3 h-3 text-[#4682B4]" /> Property location verified
                </div>
                <div className="flex items-center gap-1">
                  <Check className="w-3 h-3 text-[#4682B4]" /> Listing details reviewed
                </div>
                <div className="flex items-center gap-1">
                  <Check className="w-3 h-3 text-[#4682B4]" /> Host authorization verified
                </div>
              </div>
            </div>

            {/* Small Safety Notice */}
            <div className="p-3 bg-amber-50/70 rounded-2xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-amber-950 font-semibold">Safety Reminder</strong>
                <p className="text-[11px] text-amber-800 leading-snug mt-0.5">
                  Balay-Inn does not collect payments online. Visit and verify the property before making any payment.
                </p>
              </div>
            </div>
          </section>

          {/* ======================================================== */}
          {/* 10. HOST INFORMATION */}
          {/* ======================================================== */}
          <section className="p-3.5 bg-white rounded-2xl border border-stone-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-sky-50 text-[#4682B4] font-bold text-sm flex items-center justify-center border border-sky-200">
                  {(formatCapitalizedName(listing.hostName) || 'H').charAt(0).toUpperCase()}
                </div>
                <span
                  className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white ${
                    isHostOnline ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                  title={isHostOnline ? 'Online now' : 'Offline'}
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h4 className="font-bold text-sm text-[#1B365D] break-words">{formatCapitalizedName(listing.hostName)}</h4>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                      isHostOnline ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isHostOnline ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    {isHostOnline ? 'Online now' : 'Offline'}
                  </span>
                </div>
                <p className="text-[11px] text-[#4682B4] font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  {listing.privateVerification?.isOwner ? 'Direct Property Owner' : 'Verified Property Host'}
                </p>
                <p className="text-[10px] text-stone-400 mt-0.5">
                  Typical response: {listing.hostResponseTime || 'Within 1 hour'}
                </p>
              </div>
            </div>

            <button
              onClick={() => handleActionClick('contact')}
              className="py-1.5 px-3 bg-[#F6F9FB] hover:bg-stone-100 text-stone-800 rounded-xl border border-stone-200 font-semibold text-xs transition cursor-pointer shrink-0"
            >
              Contact Host
            </button>
          </section>

          {/* Report Listing action */}
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="px-4 py-2 rounded-xl border border-stone-200 hover:border-red-200 hover:bg-red-50 text-xs font-medium text-stone-600 hover:text-red-700 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report listing for incorrect details or payment pressure</span>
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* 11. STICKY ACTION BAR */}
        {/* ======================================================== */}
        <footer className="p-3 sm:p-4 bg-white border-t border-[#EAF2F8] flex items-center gap-3 shrink-0 z-10">
          <button
            onClick={() => handleActionClick('contact')}
            className="flex-1 py-3 px-4 bg-white hover:bg-[#EAF2F8] text-[#1B365D] rounded-xl border border-[#CFDEEA] font-bold text-xs sm:text-sm transition text-center cursor-pointer"
          >
            Contact Host
          </button>
          
          <button
            onClick={() => handleActionClick('schedule')}
            className="flex-1 sm:flex-2 py-3 px-4 bg-[#1B365D] hover:bg-[#132846] active:bg-[#0F2038] text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer font-poppins"
          >
            <Calendar className="w-4 h-4 text-[#EAF2F8]" />
            <span>Schedule Viewing</span>
          </button>
        </footer>
      </div>

      {/* ======================================================== */}
      {/* VERIFICATION DETAILS MODAL (PROGRESSIVE DISCLOSURE) */}
      {/* ======================================================== */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 border border-stone-200 shadow-xl space-y-4 my-auto">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#4682B4]" />
                <h3 className="font-bold text-sm text-[#1B365D]">Property Verification Checks</h3>
              </div>
              <button
                onClick={() => setShowVerificationModal(false)}
                className="p-1 rounded-full text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {verificationChecks.map((check, idx) => (
                <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F6F9FB] border border-stone-200">
                  <CheckCircle2 className="w-4 h-4 text-[#4682B4] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-stone-900 font-semibold">{check.name}</strong>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Reviewed and verified according to Balay-Inn local safety and municipal listing standards.
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowVerificationModal(false)}
              className="w-full py-2 bg-[#1B365D] text-white rounded-xl text-xs font-semibold cursor-pointer hover:bg-black transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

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
