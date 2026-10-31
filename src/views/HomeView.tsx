import React, { useState, useMemo } from 'react';
import { 
  Search, MapPin, Building2, AlertCircle, Loader2, Flag, X
} from 'lucide-react';
import { BoardingHouseListing, Coordinates, UserProfile } from '../types';
import { ListingCard } from '../components/ListingCard';
import { MapComponent } from '../components/MapComponent';
import { calculateDistanceKm } from '../utils/distance';

interface Props {
  listings: BoardingHouseListing[];
  isLoading?: boolean;
  savedIds: string[];
  currentLocationName: string;
  currentCoords: Coordinates;
  currentUser: UserProfile;
  onOpenLocationModal: () => void;
  onMapClick?: (coords: Coordinates) => void;
  onToggleSave: (id: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onNavigateTab: (tab: 'home' | 'library' | 'saved' | 'profile') => void;
  onReportListing?: (listing: BoardingHouseListing) => void;
}

export const HomeView: React.FC<Props> = ({
  listings,
  isLoading = false,
  savedIds,
  currentLocationName,
  currentCoords,
  currentUser: _currentUser,
  onOpenLocationModal,
  onMapClick,
  onToggleSave,
  onSelectListing,
  onNavigateTab,
  onReportListing,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedQuickTag, setSelectedQuickTag] = useState<string | null>(null);

  // Mutable location filter label based on active location selection
  const primaryLocation = currentLocationName.split(',')[0].trim() || 'Visayas';

  const quickTags = [
    { label: `All ${primaryLocation}`, value: 'location_match' },
    { label: 'Under ₱3,000', value: 'budget' },
    { label: 'With Aircon', value: 'aircon' },
    { label: 'Female Only', value: 'female' },
    { label: 'Available Now', value: 'available' },
  ];

  // Filter listings based on search and mutable quick tag
  const filteredListings = useMemo(() => {
    return listings.filter(item => {
      // Demo listings only shown if approved; real user properties visible across roles
      if (item.isIllustrativeDemo && item.status !== 'approved') return false;

      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesBarangay = item.barangay.toLowerCase().includes(q);
        const matchesCity = item.city.toLowerCase().includes(q);
        const matchesDesc = item.shortDescription.toLowerCase().includes(q);
        const matchesLandmark = item.nearbyLandmark.toLowerCase().includes(q);
        if (!matchesTitle && !matchesBarangay && !matchesCity && !matchesDesc && !matchesLandmark) {
          return false;
        }
      }

      // Dynamic Location filter
      if (selectedQuickTag === 'location_match') {
        const locQ = primaryLocation.toLowerCase();
        const matches = 
          item.barangay.toLowerCase().includes(locQ) ||
          item.city.toLowerCase().includes(locQ) ||
          item.province.toLowerCase().includes(locQ) ||
          item.nearbyLandmark.toLowerCase().includes(locQ);
        if (!matches) return false;
      }

      // Quick Tag filters
      if (selectedQuickTag === 'budget') {
        if (item.minMonthlyRent > 3000) return false;
      }
      if (selectedQuickTag === 'aircon') {
        const hasAircon = item.rooms.some(r => r.hasAircon) || item.amenities.some(a => a.toLowerCase().includes('aircon'));
        if (!hasAircon) return false;
      }
      if (selectedQuickTag === 'female') {
        const hasFemale = item.rooms.some(r => r.genderRule === 'female_only');
        if (!hasFemale) return false;
      }
      if (selectedQuickTag === 'available') {
        if (item.totalAvailableBeds <= 0) return false;
      }

      return true;
    });
  }, [listings, searchQuery, selectedQuickTag, primaryLocation]);

  // Calculate distances and sort by distance
  const listingsWithDistance = useMemo(() => {
    return filteredListings.map(listing => {
      const distanceKm = calculateDistanceKm(currentCoords, {
        lat: listing.latitude,
        lng: listing.longitude,
      });
      return { listing, distanceKm };
    }).sort((a, b) => a.distanceKm - b.distanceKm);
  }, [filteredListings, currentCoords]);

  return (
    <div className="space-y-6 pb-8">
      
      {/* Modern Hero & Search Dock */}
      <section className="space-y-4 pt-2">
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-poppins">
            Find Boarding Houses in Visayas
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">
            Live vacancies, transparent rates, and student landmarks across Cebu, Bohol, Iloilo, Leyte, and Negros.
          </p>
        </div>

        {/* Integrated Command Search Dock */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)] p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 transition-all">
          
          {/* Location Trigger */}
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="flex items-center justify-between sm:justify-start gap-2.5 px-3 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/80 text-left transition-colors cursor-pointer shrink-0 sm:max-w-xs"
            title="Click to select city, town or barangay"
          >
            <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-[10px] text-slate-400 block font-medium uppercase tracking-wider">Search Near</span>
              <span className="font-bold text-xs text-slate-900 truncate block">{currentLocationName}</span>
            </div>
            <span className="text-[10px] font-bold text-sky-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md ml-auto sm:ml-2">
              Change
            </span>
          </button>

          {/* Divider on Desktop */}
          <div className="hidden sm:block w-px h-8 bg-slate-200" />

          {/* Search Input Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by dorm title, street, barangay, or landmark..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 sm:py-3 bg-transparent text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Filter Chips (Interactive Segmented Controls) */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar items-center">
          {quickTags.map((tag) => {
            const isSelected = selectedQuickTag === tag.value;
            return (
              <button
                key={tag.value}
                onClick={() => setSelectedQuickTag(isSelected ? null : tag.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Real-time Interactive Map */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <Building2 className="w-3.5 h-3.5" />
            </div>
            <h2 className="font-bold text-xs text-slate-900 uppercase tracking-wider font-poppins">
              Interactive Map
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {filteredListings.length} {filteredListings.length === 1 ? 'place' : 'places'} shown
          </span>
        </div>

        <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 shadow-sm">
          <MapComponent
            listings={filteredListings}
            center={currentCoords}
            zoom={14}
            locationName={currentLocationName}
            onSelectListing={onSelectListing}
            onMapClick={onMapClick}
            heightClass="h-56 sm:h-72"
          />
        </div>
      </section>

      {/* Boarding Houses List Section */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-extrabold text-lg sm:text-xl text-slate-900 font-poppins">
              Available near {primaryLocation}
            </h2>
            <p className="text-xs text-slate-500">Sorted by distance from your chosen location</p>
          </div>

          <div className="flex items-center gap-2">
            {onReportListing && (
              <button
                type="button"
                onClick={() => onReportListing(listings[0] || null as any)}
                className="py-1.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                title="Report a bad experience with a host or boarding house"
              >
                <Flag className="w-3.5 h-3.5 text-rose-600" />
                <span className="hidden sm:inline">Report Host/Issue</span>
                <span className="sm:hidden">Report</span>
              </button>
            )}

            <button
              onClick={() => onNavigateTab('library')}
              className="text-xs font-bold text-sky-700 hover:text-sky-900 hover:underline transition"
            >
              All Listings ({listings.length}) &rarr;
            </button>
          </div>
        </div>

        {/* Loading State during live scrape */}
        {isLoading ? (
          <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
            <Loader2 className="w-8 h-8 text-sky-600 animate-spin mx-auto" />
            <h3 className="font-bold text-sm text-slate-900 font-poppins">Searching listings...</h3>
            <p className="text-xs text-slate-500">Finding verified accommodations near {currentLocationName}</p>
          </div>
        ) : listingsWithDistance.length === 0 ? (
          <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 font-poppins">Boarding houses not available.</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              No boarding houses found near {primaryLocation}. Try searching another town or city in the Visayas.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                onClick={onOpenLocationModal}
                className="py-2.5 px-4 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
              >
                Choose Another Town
              </button>
              {(searchQuery || selectedQuickTag) && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedQuickTag(null);
                  }}
                  className="py-2.5 px-4 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {listingsWithDistance.map(({ listing, distanceKm }) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                distanceKm={distanceKm}
                isSaved={savedIds.includes(listing.id)}
                onToggleSave={onToggleSave}
                onSelectListing={onSelectListing}
                onReport={onReportListing}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
