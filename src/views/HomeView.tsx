import React, { useState, useMemo } from 'react';
import { 
  Search, MapPin, Building2, AlertCircle, Loader2 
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
}

export const HomeView: React.FC<Props> = ({
  listings,
  isLoading = false,
  savedIds,
  currentLocationName,
  currentCoords,
  currentUser,
  onOpenLocationModal,
  onMapClick,
  onToggleSave,
  onSelectListing,
  onNavigateTab,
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
      if (item.status !== 'approved') return false;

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
    <div className="space-y-4 pb-6">
      
      {/* Search Header Banner */}
      <div className="space-y-2.5 pt-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#143823] tracking-tight">
            Find Boarding Houses near You
          </h1>
          <p className="text-xs text-[#4D6655] mt-0.5">
            Verified rooms, dorms, and bedspaces across the Visayas.
          </p>
        </div>

        {/* Location selector trigger */}
        <button
          onClick={onOpenLocationModal}
          className="w-full p-2.5 bg-white hover:bg-[#FAF9F5] border border-[#D2E3D8] rounded-2xl flex items-center justify-between text-xs text-[#143823] shadow-xs transition-colors"
        >
          <div className="flex items-center gap-2 truncate">
            <div className="w-7 h-7 rounded-xl bg-[#E8F0EC] text-[#15803D] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="text-left truncate">
              <span className="text-[10px] text-[#4D6655] block font-medium">Location:</span>
              <span className="font-bold text-xs truncate block">{currentLocationName}</span>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#15803D] bg-[#E8F0EC] px-2.5 py-1 rounded-xl shrink-0">
            Change
          </span>
        </button>

        {/* Search input bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#8C9E92] absolute left-3.5 top-3.5" />
          <input
            type="text"
            placeholder="Search boarding house, street, or landmark..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 bg-white border border-[#D2E3D8] rounded-2xl text-xs text-[#143823] placeholder-[#8C9E92] focus:outline-hidden focus:border-[#15803D] shadow-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-3 text-xs text-[#8C9E92] hover:text-[#143823]"
            >
              Clear
            </button>
          )}
        </div>

        {/* Quick Tag Pills (Mutable with selected location) */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {quickTags.map((tag) => {
            const isSelected = selectedQuickTag === tag.value;
            return (
              <button
                key={tag.value}
                onClick={() => setSelectedQuickTag(isSelected ? null : tag.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border ${
                  isSelected
                    ? 'bg-[#143823] text-white border-[#143823] shadow-xs'
                    : 'bg-white hover:bg-[#FAF9F5] text-[#2A4736] border-[#D2E3D8]'
                }`}
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Real-time Interactive Map */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#15803D]" />
            <h2 className="font-extrabold text-xs text-[#143823] uppercase tracking-wider">
              Live Map
            </h2>
          </div>
          <span className="text-[11px] text-[#4D6655]">
            {filteredListings.length} {filteredListings.length === 1 ? 'place' : 'places'} shown
          </span>
        </div>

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

      {/* Boarding Houses List Section */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-extrabold text-base text-[#143823]">
              Near {primaryLocation}
            </h2>
            <p className="text-[11px] text-[#4D6655]">Sorted by nearest distance</p>
          </div>

          <button
            onClick={() => onNavigateTab('library')}
            className="text-xs font-bold text-[#15803D] hover:underline"
          >
            View All ({listings.filter(l => l.status === 'approved').length}) &rarr;
          </button>
        </div>

        {/* Loading State during live scrape */}
        {isLoading ? (
          <div className="p-8 bg-white rounded-3xl border border-[#D2E3D8] text-center space-y-2.5">
            <Loader2 className="w-8 h-8 text-[#15803D] animate-spin mx-auto" />
            <h3 className="font-bold text-sm text-[#143823]">Searching internet...</h3>
            <p className="text-xs text-[#4D6655]">Finding boarding houses near {currentLocationName}</p>
          </div>
        ) : listingsWithDistance.length === 0 ? (
          /* Exact constraint: "if no information, say 'Boarding houses not available.'" */
          <div className="p-8 bg-white rounded-3xl border border-[#D2E3D8] text-center space-y-2.5">
            <AlertCircle className="w-9 h-9 text-[#8C9E92] mx-auto" />
            <h3 className="font-bold text-base text-[#143823]">Boarding houses not available.</h3>
            <p className="text-xs text-[#4D6655] max-w-sm mx-auto">
              No boarding houses found near {primaryLocation}. Try searching another town or city in the Visayas.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <button
                onClick={onOpenLocationModal}
                className="py-2 px-4 bg-[#143823] text-white rounded-xl text-xs font-semibold hover:bg-[#0D2417]"
              >
                Choose Another Town
              </button>
              {(searchQuery || selectedQuickTag) && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedQuickTag(null);
                  }}
                  className="py-2 px-3 border border-[#D2E3D8] text-[#143823] rounded-xl text-xs font-semibold hover:bg-[#FAF9F5]"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {listingsWithDistance.map(({ listing, distanceKm }) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                distanceKm={distanceKm}
                isSaved={savedIds.includes(listing.id)}
                onToggleSave={onToggleSave}
                onSelectListing={onSelectListing}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
