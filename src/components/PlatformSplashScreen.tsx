import React, { useState, useMemo } from 'react';
import { 
  Building, ShieldCheck, Bed, Calendar, MapPin, 
  Sparkles, CheckCircle2, ArrowRight, User, 
  Lock, Eye, ChevronRight, Phone, HeartHandshake,
  Search, AlertCircle, Flag, Info
} from 'lucide-react';
import { BoardingHouseListing } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onOpenAuthModal: () => void;
  onExploreListings?: () => void;
  listings?: BoardingHouseListing[];
  onSelectListing?: (listing: BoardingHouseListing) => void;
  savedListingIds?: string[];
  onToggleSave?: (id: string) => void;
  onReportListing?: (listing: BoardingHouseListing) => void;
}

export const PlatformSplashScreen: React.FC<Props> = ({
  isOpen,
  onClose,
  onOpenAuthModal,
  onExploreListings,
  listings = [],
  onSelectListing,
  savedListingIds = [],
  onToggleSave,
  onReportListing,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'browse'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedBudgetFilter, setSelectedBudgetFilter] = useState<string | null>(null);

  // Filter listings for public catalog preview (Only approved, no private drafts)
  const publicListings = useMemo(() => {
    return listings.filter(item => {
      if (item.status === 'unverified' || item.status === 'pending_verification') return false;

      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesBarangay = item.barangay.toLowerCase().includes(q);
        const matchesCity = item.city.toLowerCase().includes(q);
        const matchesProvince = item.province.toLowerCase().includes(q);
        const matchesLandmark = item.nearbyLandmark.toLowerCase().includes(q);
        if (!matchesTitle && !matchesBarangay && !matchesCity && !matchesProvince && !matchesLandmark) {
          return false;
        }
      }

      // Province filter
      if (selectedProvince !== 'all') {
        if (!item.province.toLowerCase().includes(selectedProvince.toLowerCase())) {
          return false;
        }
      }

      // Quick budget filter
      if (selectedBudgetFilter === 'under_3000') {
        if (item.minMonthlyRent > 3000) return false;
      }
      if (selectedBudgetFilter === 'aircon') {
        const hasAircon = item.rooms.some(r => r.hasAircon) || item.amenities.some(a => a.toLowerCase().includes('aircon'));
        if (!hasAircon) return false;
      }
      if (selectedBudgetFilter === 'available') {
        if (item.totalAvailableBeds <= 0) return false;
      }

      return true;
    });
  }, [listings, searchQuery, selectedProvince, selectedBudgetFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/85 backdrop-blur-md flex flex-col justify-between animate-in fade-in duration-200">
      
      {/* Top Clean Navigation Bar (No redundant middle tabs, exit browse by clicking BH icon) */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#CFDEEA] px-4 sm:px-8 py-3.5 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          
          {/* Logo & Brand on Left: Clicking BH icon exits browse mode back to overview */}
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'browse') {
                setActiveTab('overview');
              }
            }}
            className={`flex items-center gap-3 text-left transition-all ${
              activeTab === 'browse' ? 'cursor-pointer hover:opacity-85' : 'cursor-default'
            }`}
            title={activeTab === 'browse' ? 'Click BH icon to return to Platform Overview' : 'Balay-Inn'}
          >
            <div className={`w-10 h-10 rounded-2xl bg-[#1B365D] text-white flex items-center justify-center font-black text-base shadow-sm border border-[#5B9BD5]/40 transition-transform ${
              activeTab === 'browse' ? 'hover:scale-105 ring-2 ring-[#4682B4]/40' : ''
            }`}>
              BH
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg text-[#1B365D] tracking-tight">Balay-Inn</span>
                <span className="text-[10px] bg-[#EAF2F8] text-[#4682B4] font-bold px-2.5 py-0.5 rounded-full border border-[#CFDEEA]">
                  VISAYAS · PH
                </span>
                {activeTab === 'browse' && (
                  <span className="text-[10px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-full hidden sm:inline-block">
                    ← Click BH to exit
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#4A6B82] -mt-0.5 font-medium">
                Official Boarding House Platform for Visayas
              </p>
            </div>
          </button>

          {/* Right Header: Clean without X and Sign In buttons as requested */}
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-[#4A6B82]">
            <span>Visayas Student &amp; Seeker Network</span>
          </div>
        </div>
      </header>

      {/* Main Splash Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 sm:py-10">
        
        {/* ======================================================== */}
        {/* TAB 1: BROWSE BOARDING HOUSES */}
        {/* ======================================================== */}
        {activeTab === 'browse' ? (
          <div className="space-y-6 animate-in fade-in duration-150">
            
            {/* Top Catalog Banner (Clean, without redundant badges or fullscreen explorer button) */}
            <div className="p-4 sm:p-5 bg-white/95 rounded-3xl border border-[#CFDEEA] shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-black text-[#1B365D]">
                      Browse Boarding Houses
                    </h2>
                    <span className="text-xs bg-[#EAF2F8] text-[#4682B4] font-bold px-2.5 py-0.5 rounded-full border border-sky-200">
                      {publicListings.length} Places Available
                    </span>
                  </div>
                  <p className="text-xs text-[#4A6B82]">
                    Explore authentic rooms, dormitories, and live bed vacancies across Visayas. Click any property to view complete rates, photos, and rules.
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('overview')}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-[#1B365D] font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    ← Back to Overview
                  </button>
                </div>
              </div>

              {/* Search Bar & Filters */}
              <div className="space-y-2.5 pt-2 border-t border-[#EAF2F8]">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="Search by title, town, street, landmark, or barangay..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-2xl text-xs text-[#1B365D] placeholder-[#8C9E92] focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3.5 top-3 text-xs text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Province Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[11px] font-bold text-[#4A6B82] mr-1">Region:</span>
                  {[
                    { id: 'all', label: 'All Visayas' },
                    { id: 'cebu', label: 'Cebu' },
                    { id: 'bohol', label: 'Bohol' },
                    { id: 'iloilo', label: 'Iloilo' },
                    { id: 'leyte', label: 'Leyte / Negros' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProvince(p.id)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer border ${
                        selectedProvince === p.id
                          ? 'bg-[#1B365D] text-white border-[#1B365D]'
                          : 'bg-[#F6F9FB] text-[#4A6B82] border-[#CFDEEA] hover:bg-[#EAF2F8]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}

                  <span className="text-[11px] font-bold text-[#4A6B82] mx-1">|</span>

                  {[
                    { id: 'under_3000', label: '< ₱3,000 / mo' },
                    { id: 'aircon', label: 'With Aircon' },
                    { id: 'available', label: 'Available Beds' },
                  ].map((f) => {
                    const isSelected = selectedBudgetFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedBudgetFilter(isSelected ? null : f.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                          isSelected
                            ? 'bg-[#4682B4] text-white border-[#4682B4]'
                            : 'bg-[#F6F9FB] text-[#4A6B82] border-[#CFDEEA] hover:bg-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Public Property Cards Grid */}
            {publicListings.length === 0 ? (
              <div className="p-8 bg-white/95 rounded-3xl border border-[#CFDEEA] text-center space-y-3">
                <AlertCircle className="w-10 h-10 text-gray-400 mx-auto" />
                <h3 className="font-extrabold text-base text-[#1B365D]">No Boarding Houses Found</h3>
                <p className="text-xs text-[#4A6B82] max-w-sm mx-auto">
                  Try adjusting your search terms or province filter to view available properties.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedProvince('all');
                    setSelectedBudgetFilter(null);
                  }}
                  className="px-4 py-2 bg-[#1B365D] text-white rounded-xl text-xs font-bold hover:bg-[#132846] cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {publicListings.map((listing) => {
                  return (
                    <div
                      key={listing.id}
                      onClick={() => onSelectListing?.(listing)}
                      className="bg-white rounded-3xl overflow-hidden border border-[#CFDEEA] shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer flex flex-col group hover:-translate-y-0.5"
                    >
                      {/* Photo Thumbnail */}
                      <div className="relative aspect-4/3 overflow-hidden bg-gray-100">
                        <img
                          src={listing.photos[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80'}
                          alt={listing.title}
                          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                          loading="lazy"
                        />

                        {/* Top Left Verified Badge */}
                        <div className="absolute top-3 left-3 bg-[#1B365D]/90 backdrop-blur-xs text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-sky-300 shadow-xs flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-sky-300" />
                          <span>Verified Listing</span>
                        </div>

                        {/* Top Right Actions */}
                        <div className="absolute top-3 right-3 flex items-center gap-1 z-10">
                          {onReportListing && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onReportListing(listing);
                              }}
                              className="p-2 rounded-full bg-white/85 hover:bg-red-50 text-gray-500 hover:text-red-600 transition shadow-xs cursor-pointer"
                              title="Report this property"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Bottom Vacancy Ribbon */}
                        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-bold text-white bg-black/60 backdrop-blur-md px-3 py-1 rounded-xl">
                          <span className="flex items-center gap-1 text-emerald-300">
                            <Bed className="w-3.5 h-3.5" />
                            <span>{listing.totalAvailableBeds} beds open</span>
                          </span>
                          <span className="text-sky-200 text-[10px]">
                            {listing.rooms?.length || 1} room types
                          </span>
                        </div>
                      </div>

                      {/* Content Card Body */}
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-2.5">
                        <div>
                          <div className="flex items-center gap-1 text-[11px] text-[#4A6B82]">
                            <MapPin className="w-3 h-3 text-[#4682B4] shrink-0" />
                            <span className="truncate">{listing.barangay}, {listing.city}</span>
                          </div>

                          <h3 className="font-extrabold text-sm text-[#1B365D] group-hover:text-[#4682B4] transition-colors mt-0.5 line-clamp-1">
                            {listing.title}
                          </h3>

                          <p className="text-[11px] text-gray-600 line-clamp-2 mt-1">
                            {listing.shortDescription}
                          </p>
                        </div>

                        {/* Price & View CTA */}
                        <div className="pt-2 border-t border-[#EAF2F8] flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-[#4A6B82] block font-semibold">Monthly Rent</span>
                            <span className="text-sm font-black text-[#1B365D]">
                              ₱{listing.minMonthlyRent.toLocaleString()}
                              {listing.maxMonthlyRent > listing.minMonthlyRent && ` - ₱${listing.maxMonthlyRent.toLocaleString()}`}
                            </span>
                          </div>

                          <span className="text-xs font-bold text-[#4682B4] group-hover:underline flex items-center gap-0.5">
                            <span>Details</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ======================================================== */
          /* TAB 2: PLATFORM OVERVIEW & INTRODUCTION */
          /* ======================================================== */
          <div className="space-y-12">
            
            {/* Hero Section */}
            <div className="text-center space-y-5 max-w-3xl mx-auto pt-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-sky-200 text-[#1B365D] text-xs font-bold shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#4682B4]" />
                <span>Official Boarding House Platform for Visayas</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight sm:leading-tight">
                Find Safe, Verified &amp; Transparent Boarding Houses in Visayas
              </h1>

              <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto leading-relaxed">
                Find verified boarding houses, check real-time bed vacancies, and schedule viewings directly with trusted hosts.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="w-full sm:w-auto px-6 py-3.5 bg-[#4682B4] hover:bg-[#1B365D] active:bg-[#132846] text-white font-extrabold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-102"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('browse')}
                  className="w-full sm:w-auto px-6 py-3.5 bg-white/95 hover:bg-white text-[#1B365D] font-extrabold text-sm rounded-2xl shadow-md border border-white/40 transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-102"
                >
                  <Eye className="w-4 h-4 text-[#4682B4]" />
                  <span>Browse Boarding Houses ({listings.length})</span>
                </button>
              </div>
            </div>

            {/* 4 Core Pillars of Balay-Inn */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              
              <div className="p-6 bg-white/95 rounded-3xl border border-[#CFDEEA] shadow-lg space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-[#1B365D]">
                  Verified Physical Properties &amp; AI Safety Filter
                </h3>
                <p className="text-xs text-[#4A6B82] leading-relaxed">
                  Every listing undergoes rigorous verification against municipal zoning and real photos. Our built-in AI image detector verifies that uploaded photos genuinely depict the house exterior, bedrooms, comfort rooms, kitchens, or furniture, preventing fake profiles and rental scams.
                </p>
              </div>

              <div className="p-6 bg-white/95 rounded-3xl border border-[#CFDEEA] shadow-lg space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center">
                  <Bed className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-[#1B365D]">
                  Live Available Bed &amp; Room Vacancy Counter
                </h3>
                <p className="text-xs text-[#4A6B82] leading-relaxed">
                  No more arriving at fully occupied dormitories. Property owners update live vacancies per room (e.g. 2 of 4 beds available), letting you know the exact vacancy status in real-time before heading out.
                </p>
              </div>

              <div className="p-6 bg-white/95 rounded-3xl border border-[#CFDEEA] shadow-lg space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center">
                  <Calendar className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-[#1B365D]">
                  Direct In-Person Viewing Scheduling
                </h3>
                <p className="text-xs text-[#4A6B82] leading-relaxed">
                  Coordinate viewing appointments directly with the boarding house host. Select your preferred date, hour, and target move-in date. Hosts can confirm viewing requests directly from their dashboard.
                </p>
              </div>

              <div className="p-6 bg-white/95 rounded-3xl border border-[#CFDEEA] shadow-lg space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-[#1B365D]">
                  Transparent Move-in Cash &amp; Utilities
                </h3>
                <p className="text-xs text-[#4A6B82] leading-relaxed">
                  See the exact upfront move-in cash requirements: advance rent, security deposits, water access (free vs sub-metered), electricity billing (part of rent vs sub-metered), and internet types clearly labeled.
                </p>
              </div>
            </div>


            {/* Host Callout Banner */}
            <div className="p-6 sm:p-8 bg-gradient-to-r from-[#1B365D] to-[#2B4D7E] text-white rounded-3xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-2 text-center sm:text-left">
                <span className="text-xs font-bold text-sky-200 uppercase tracking-wider">
                  For Boarding House &amp; Dormitory Owners
                </span>
                <h3 className="font-black text-xl sm:text-2xl">
                  Are you a Host or Property Landlord in Visayas?
                </h3>
                <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
                  List your rooms, manage bed vacancies, coordinate scheduled viewings with verified tenants, and update property details anytime with our easy-to-use Host Dashboard.
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenAuthModal}
                className="px-6 py-3 bg-white text-[#1B365D] hover:bg-sky-50 font-extrabold text-xs sm:text-sm rounded-2xl shadow-md transition-all shrink-0 cursor-pointer hover:scale-102"
              >
                Get Started as Host
              </button>
            </div>

          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-white/20 bg-slate-900/90 py-5 px-4 text-center text-xs text-slate-300">
        <p>© {new Date().getFullYear()} Balay-Inn · Official Boarding House Platform for Visayas. All rights reserved.</p>
      </footer>
    </div>
  );
};
