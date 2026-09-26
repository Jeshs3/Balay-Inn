import React, { useState, useMemo } from 'react';
import { 
  SlidersHorizontal, ArrowUpDown, MapPin, 
  Bed, X, Check, Search, ShieldCheck 
} from 'lucide-react';
import { BoardingHouseListing, Coordinates } from '../types';
import { ListingCard } from '../components/ListingCard';
import { calculateDistanceKm } from '../utils/distance';

interface Props {
  listings: BoardingHouseListing[];
  savedIds: string[];
  currentLocationName: string;
  currentCoords: Coordinates;
  onOpenLocationModal: () => void;
  onToggleSave: (id: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
}

export const LibraryView: React.FC<Props> = ({
  listings,
  savedIds,
  currentLocationName,
  currentCoords,
  onOpenLocationModal,
  onToggleSave,
  onSelectListing,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(6000);
  const [minAvailableBeds, setMinAvailableBeds] = useState<number>(0);
  const [selectedRadiusKm, setSelectedRadiusKm] = useState<number>(50); // Default 50 km per prompt!
  const [selectedGender, setSelectedGender] = useState<'all' | 'female_only' | 'male_only'>('all');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'nearest' | 'lowest_price' | 'recently_updated'>('nearest');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  const amenityOptions = [
    'Sub-metered Air Conditioning',
    'High-Speed Fiber WiFi',
    'Purified Drinking Water',
    '24/7 CCTV Security',
    'Shared Kitchen',
    'Motorcycle Parking Slot',
  ];

  const handleToggleAmenity = (name: string) => {
    setSelectedAmenities(prev => 
      prev.includes(name) ? prev.filter(a => a !== name) : [...prev, name]
    );
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setMaxPrice(6000);
    setMinAvailableBeds(0);
    setSelectedRadiusKm(50);
    setSelectedGender('all');
    setSelectedAmenities([]);
    setSortBy('nearest');
  };

  // Filter & calculate distance
  const filteredAndSortedListings = useMemo(() => {
    const list = listings
      .filter(item => item.status === 'approved')
      .map(item => {
        const distanceKm = calculateDistanceKm(currentCoords, {
          lat: item.latitude,
          lng: item.longitude,
        });
        return { item, distanceKm };
      })
      .filter(({ item, distanceKm }) => {
        // Radius check (default 50km)
        if (distanceKm > selectedRadiusKm) return false;

        // Max price filter
        if (item.minMonthlyRent > maxPrice) return false;

        // Available beds filter
        if (minAvailableBeds > 0 && item.totalAvailableBeds < minAvailableBeds) {
          return false;
        }

        // Gender filter
        if (selectedGender !== 'all') {
          const hasGenderMatch = item.rooms.some(r => r.genderRule === selectedGender || r.genderRule === 'all');
          if (!hasGenderMatch) return false;
        }

        // Amenities filter
        if (selectedAmenities.length > 0) {
          const hasAllSelected = selectedAmenities.every(reqAmenity =>
            item.amenities.some(a => a.toLowerCase().includes(reqAmenity.toLowerCase()))
          );
          if (!hasAllSelected) return false;
        }

        // Search text
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match = 
            item.title.toLowerCase().includes(q) ||
            item.barangay.toLowerCase().includes(q) ||
            item.nearbyLandmark.toLowerCase().includes(q) ||
            item.shortDescription.toLowerCase().includes(q);
          if (!match) return false;
        }

        return true;
      });

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'nearest') {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === 'lowest_price') {
        return a.item.minMonthlyRent - b.item.minMonthlyRent;
      }
      if (sortBy === 'recently_updated') {
        return new Date(b.item.lastAvailabilityUpdate).getTime() - new Date(a.item.lastAvailabilityUpdate).getTime();
      }
      return 0;
    });

    return list;
  }, [listings, currentCoords, selectedRadiusKm, maxPrice, minAvailableBeds, selectedGender, selectedAmenities, searchQuery, sortBy]);

  const activeFilterCount = 
    (maxPrice < 6000 ? 1 : 0) + 
    (minAvailableBeds > 0 ? 1 : 0) + 
    (selectedRadiusKm !== 50 ? 1 : 0) + 
    (selectedGender !== 'all' ? 1 : 0) + 
    selectedAmenities.length;

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
        <div>
          <h1 className="text-2xl font-extrabold text-[#143823] tracking-tight">
            Boarding House Library
          </h1>
          <p className="text-xs text-[#4D6655]">
            Showing approved properties within <strong>{selectedRadiusKm} km</strong> of {currentLocationName.split(',')[0]}
          </p>
        </div>

        {/* Change location button */}
        <button
          onClick={onOpenLocationModal}
          className="self-start sm:self-auto py-1.5 px-3 bg-white border border-[#D2E3D8] rounded-xl text-xs font-semibold text-[#143823] flex items-center gap-1.5 shadow-2xs hover:bg-[#FAF9F5]"
        >
          <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
          <span>{currentLocationName.split(',')[0]}</span>
        </button>
      </div>

      {/* Filter and Sort Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-[#D2E3D8] shadow-xs">
        {/* Search inside library */}
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-[#8C9E92] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Filter library by street or keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden"
          />
        </div>

        {/* Filter Drawer Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilterDrawer(!showFilterDrawer)}
            className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border ${
              activeFilterCount > 0
                ? 'bg-[#143823] text-white border-[#143823]'
                : 'bg-[#FAF9F5] text-[#143823] border-[#D2E3D8] hover:bg-[#E8F0EC]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters {activeFilterCount > 0 && `(${activeFilterCount})`}</span>
          </button>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-1.5 bg-[#FAF9F5] px-2.5 py-1.5 rounded-xl border border-[#D2E3D8] text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#4D6655]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent font-semibold text-[#143823] focus:outline-hidden cursor-pointer"
            >
              <option value="nearest">Nearest First</option>
              <option value="lowest_price">Lowest Price</option>
              <option value="recently_updated">Recently Updated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Expanded Filter Panel */}
      {showFilterDrawer && (
        <div className="bg-white p-4 rounded-3xl border border-[#D2E3D8] shadow-xs space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-[#E8F0EC] pb-2">
            <h3 className="font-bold text-xs text-[#143823] uppercase tracking-wider">
              Filter Options
            </h3>
            <button
              onClick={handleResetFilters}
              className="text-xs text-[#15803D] hover:underline font-semibold"
            >
              Reset All
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            {/* Radius slider */}
            <div>
              <label className="font-bold text-[#143823] block mb-1">
                Distance Radius: {selectedRadiusKm} km
              </label>
              <input
                type="range"
                min={2}
                max={50}
                step={2}
                value={selectedRadiusKm}
                onChange={(e) => setSelectedRadiusKm(parseInt(e.target.value, 10))}
                className="w-full accent-[#15803D]"
              />
              <div className="flex justify-between text-[10px] text-[#8C9E92] mt-0.5">
                <span>2 km</span>
                <span>25 km</span>
                <span>50 km (Default)</span>
              </div>
            </div>

            {/* Max Price Slider */}
            <div>
              <label className="font-bold text-[#143823] block mb-1">
                Max Monthly Rent: ₱{maxPrice.toLocaleString()}
              </label>
              <input
                type="range"
                min={1500}
                max={8000}
                step={250}
                value={maxPrice}
                onChange={(e) => setMaxPrice(parseInt(e.target.value, 10))}
                className="w-full accent-[#15803D]"
              />
              <div className="flex justify-between text-[10px] text-[#8C9E92] mt-0.5">
                <span>₱1,500</span>
                <span>₱5,000</span>
                <span>₱8,000</span>
              </div>
            </div>

            {/* Available beds */}
            <div>
              <label className="font-bold text-[#143823] block mb-1">
                Available Beds
              </label>
              <select
                value={minAvailableBeds}
                onChange={(e) => setMinAvailableBeds(parseInt(e.target.value, 10))}
                className="w-full p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl font-medium"
              >
                <option value={0}>Any (including full)</option>
                <option value={1}>At least 1 bed available</option>
                <option value={2}>At least 2 beds available</option>
                <option value={4}>At least 4 beds available</option>
              </select>
            </div>

            {/* Gender Policy */}
            <div>
              <label className="font-bold text-[#143823] block mb-1">
                Gender Preference
              </label>
              <select
                value={selectedGender}
                onChange={(e) => setSelectedGender(e.target.value as any)}
                className="w-full p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl font-medium"
              >
                <option value="all">All / Any Gender</option>
                <option value="female_only">Female Only Residences</option>
                <option value="male_only">Male Only Residences</option>
              </select>
            </div>
          </div>

          {/* Amenities checklist */}
          <div className="pt-2 border-t border-[#E8F0EC]">
            <label className="font-bold text-xs text-[#143823] block mb-2">Amenities</label>
            <div className="flex flex-wrap gap-2">
              {amenityOptions.map(amenity => {
                const checked = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    onClick={() => handleToggleAmenity(amenity)}
                    className={`py-1 px-3 rounded-full text-xs font-medium border transition-colors flex items-center gap-1 ${
                      checked
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-[#FAF9F5] hover:bg-[#E8F0EC] text-[#2A4736] border-[#D2E3D8]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                    <span>{amenity}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Results Count & Listings Grid */}
      <div className="flex items-center justify-between text-xs text-[#4D6655] px-1">
        <span>
          Showing <strong>{filteredAndSortedListings.length}</strong> published boarding houses
        </span>
        <span className="text-[11px] text-[#15803D] font-semibold">
          All listings verified by Lapu-Lapu moderation
        </span>
      </div>

      {filteredAndSortedListings.length === 0 ? (
        <div className="p-10 bg-white rounded-3xl border border-[#D2E3D8] text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#FAF9F5] flex items-center justify-center mx-auto text-[#8C9E92]">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-[#143823]">No Properties Match These Filters</h3>
          <p className="text-xs text-[#4D6655] max-w-sm mx-auto">
            Try expanding the distance radius slider or increasing your maximum monthly rent threshold.
          </p>
          <button
            onClick={handleResetFilters}
            className="py-2.5 px-5 bg-[#143823] text-white rounded-2xl text-xs font-bold"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAndSortedListings.map(({ item, distanceKm }) => (
            <ListingCard
              key={item.id}
              listing={item}
              distanceKm={distanceKm}
              isSaved={savedIds.includes(item.id)}
              onToggleSave={onToggleSave}
              onSelectListing={onSelectListing}
            />
          ))}
        </div>
      )}
    </div>
  );
};
