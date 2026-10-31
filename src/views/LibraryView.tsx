import React, { useState, useMemo } from 'react';
import { 
  SlidersHorizontal, ArrowUpDown, MapPin, 
  Check, Search, Wifi, Zap, Droplets, Navigation,
  Sparkles, CheckCircle2, X
} from 'lucide-react';
import { BoardingHouseListing, Coordinates } from '../types';
import { ListingCard } from '../components/ListingCard';
import { calculateDistanceKm } from '../utils/distance';
import { getPropertyFourEssentials } from '../utils/propertyDetails';

interface Props {
  listings: BoardingHouseListing[];
  savedIds: string[];
  currentLocationName: string;
  currentCoords: Coordinates;
  onOpenLocationModal: () => void;
  onToggleSave: (id: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onReportListing?: (listing: BoardingHouseListing) => void;
}

export const LibraryView: React.FC<Props> = ({
  listings,
  savedIds,
  currentLocationName,
  currentCoords,
  onOpenLocationModal,
  onToggleSave,
  onSelectListing,
  onReportListing,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(6000);
  const [minAvailableBeds, setMinAvailableBeds] = useState<number>(0);
  const [selectedRadiusKm, setSelectedRadiusKm] = useState<number>(50); // Default 50 km per prompt
  const [selectedGender, setSelectedGender] = useState<'all' | 'female_only' | 'male_only'>('all');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'nearest' | 'lowest_price' | 'recently_updated'>('nearest');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  // 4 Essential Property Filters Requested by Customer
  const [wifiFilter, setWifiFilter] = useState<'all' | 'free_included'>('all');
  const [electricityFilter, setElectricityFilter] = useState<'all' | 'included' | 'submetered'>('all');
  const [waterFilter, setWaterFilter] = useState<'all' | 'included' | 'metered'>('all');
  const [highwayFilter, setHighwayFilter] = useState<'all' | 'along_close' | 'walking'>('all');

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
    setWifiFilter('all');
    setElectricityFilter('all');
    setWaterFilter('all');
    setHighwayFilter('all');
  };

  // Filter & calculate distance
  const filteredAndSortedListings = useMemo(() => {
    const list = listings
      .filter(item => !item.isIllustrativeDemo || item.status === 'approved')
      .map(item => {
        const distanceKm = calculateDistanceKm(currentCoords, {
          lat: item.latitude,
          lng: item.longitude,
        });
        const essentials = getPropertyFourEssentials(item);
        return { item, distanceKm, essentials };
      })
      .filter(({ item, distanceKm, essentials }) => {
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

        // 4 ESSENTIAL PROPERTY DETAIL FILTERS:
        // 1. WiFi filter
        if (wifiFilter === 'free_included' && !essentials.wifi.isPositive) {
          return false;
        }

        // 2. Electricity filter
        if (electricityFilter === 'included' && !essentials.electricity.isIncluded) {
          return false;
        }
        if (electricityFilter === 'submetered' && essentials.electricity.status !== 'submetered') {
          return false;
        }

        // 3. Water filter
        if (waterFilter === 'included' && !essentials.water.isIncluded) {
          return false;
        }
        if (waterFilter === 'metered' && essentials.water.status !== 'metered') {
          return false;
        }

        // 4. Distance from Highway filter
        if (highwayFilter === 'along_close') {
          if (essentials.highwayDistance.distanceCategory !== 'along' && essentials.highwayDistance.distanceCategory !== 'close') {
            return false;
          }
        }
        if (highwayFilter === 'walking') {
          if (essentials.highwayDistance.distanceCategory === 'interior') {
            return false;
          }
        }

        // Search text
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match = 
            item.title.toLowerCase().includes(q) ||
            item.barangay.toLowerCase().includes(q) ||
            item.nearbyLandmark.toLowerCase().includes(q) ||
            item.shortDescription.toLowerCase().includes(q) ||
            essentials.wifi.label.toLowerCase().includes(q) ||
            essentials.electricity.label.toLowerCase().includes(q) ||
            essentials.water.label.toLowerCase().includes(q) ||
            essentials.highwayDistance.label.toLowerCase().includes(q);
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
  }, [
    listings, currentCoords, selectedRadiusKm, maxPrice, minAvailableBeds, 
    selectedGender, selectedAmenities, searchQuery, sortBy,
    wifiFilter, electricityFilter, waterFilter, highwayFilter
  ]);

  const activeFilterCount = 
    (maxPrice < 6000 ? 1 : 0) + 
    (minAvailableBeds > 0 ? 1 : 0) + 
    (selectedRadiusKm !== 50 ? 1 : 0) + 
    (selectedGender !== 'all' ? 1 : 0) + 
    (wifiFilter !== 'all' ? 1 : 0) +
    (electricityFilter !== 'all' ? 1 : 0) +
    (waterFilter !== 'all' ? 1 : 0) +
    (highwayFilter !== 'all' ? 1 : 0) +
    selectedAmenities.length;

  return (
    <div className="space-y-5 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-poppins">
            Boarding House Library
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified property catalog within <strong className="text-slate-700 font-semibold">{selectedRadiusKm} km</strong> of {currentLocationName.split(',')[0]}
          </p>
        </div>

        {/* Change location button */}
        <button
          onClick={onOpenLocationModal}
          className="self-start sm:self-auto py-2 px-3.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 flex items-center gap-2 shadow-2xs hover:bg-slate-50 cursor-pointer transition-all"
        >
          <MapPin className="w-3.5 h-3.5 text-sky-600" />
          <span>{currentLocationName.split(',')[0]}</span>
        </button>
      </div>

      {/* 4 Main Essentials Transparency Header Banner */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.04)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-poppins">
              Essential Property Details
            </h3>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Standardized transparency for every listing
          </span>
        </div>

        {/* 4 Quick Filter Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {/* 1. WiFi Toggle */}
          <button
            type="button"
            onClick={() => setWifiFilter(prev => prev === 'free_included' ? 'all' : 'free_included')}
            className={`p-2 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
              wifiFilter === 'free_included'
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-white hover:bg-blue-50 text-[#1B365D] border-[#CFDEEA]'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <Wifi className={`w-4 h-4 shrink-0 ${wifiFilter === 'free_included' ? 'text-white' : 'text-blue-600'}`} />
              <div className="truncate">
                <span className="text-[10px] block font-bold leading-tight">WIFI</span>
                <span className={`text-[11px] truncate block ${wifiFilter === 'free_included' ? 'text-blue-100 font-semibold' : 'text-[#4A6B82]'}`}>
                  Free / Included
                </span>
              </div>
            </div>
            {wifiFilter === 'free_included' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 ml-1 text-white" />}
          </button>

          {/* 2. Electricity Toggle */}
          <button
            type="button"
            onClick={() => setElectricityFilter(prev => prev === 'included' ? 'all' : 'included')}
            className={`p-2 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
              electricityFilter === 'included'
                ? 'bg-[#36648B] text-white border-[#36648B] shadow-xs'
                : 'bg-white hover:bg-sky-50 text-[#1B365D] border-[#CFDEEA]'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <Zap className={`w-4 h-4 shrink-0 ${electricityFilter === 'included' ? 'text-white' : 'text-amber-600'}`} />
              <div className="truncate">
                <span className="text-[10px] block font-bold leading-tight">ELECTRICITY</span>
                <span className={`text-[11px] truncate block ${electricityFilter === 'included' ? 'text-sky-100 font-semibold' : 'text-[#4A6B82]'}`}>
                  Part of Rent
                </span>
              </div>
            </div>
            {electricityFilter === 'included' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 ml-1 text-white" />}
          </button>

          {/* 3. Water Toggle */}
          <button
            type="button"
            onClick={() => setWaterFilter(prev => prev === 'included' ? 'all' : 'included')}
            className={`p-2 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
              waterFilter === 'included'
                ? 'bg-cyan-700 text-white border-cyan-700 shadow-xs'
                : 'bg-white hover:bg-cyan-50 text-[#1B365D] border-[#CFDEEA]'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <Droplets className={`w-4 h-4 shrink-0 ${waterFilter === 'included' ? 'text-white' : 'text-cyan-600'}`} />
              <div className="truncate">
                <span className="text-[10px] block font-bold leading-tight">WATER</span>
                <span className={`text-[11px] truncate block ${waterFilter === 'included' ? 'text-cyan-100 font-semibold' : 'text-[#4A6B82]'}`}>
                  Part of Rental Fee
                </span>
              </div>
            </div>
            {waterFilter === 'included' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 ml-1 text-white" />}
          </button>

          {/* 4. Highway Distance Toggle */}
          <button
            type="button"
            onClick={() => setHighwayFilter(prev => prev === 'along_close' ? 'all' : 'along_close')}
            className={`p-2 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
              highwayFilter === 'along_close'
                ? 'bg-purple-700 text-white border-purple-700 shadow-xs'
                : 'bg-white hover:bg-purple-50 text-[#1B365D] border-[#CFDEEA]'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <Navigation className={`w-4 h-4 shrink-0 ${highwayFilter === 'along_close' ? 'text-white' : 'text-purple-600'}`} />
              <div className="truncate">
                <span className="text-[10px] block font-bold leading-tight">HIGHWAY</span>
                <span className={`text-[11px] truncate block ${highwayFilter === 'along_close' ? 'text-purple-100 font-semibold' : 'text-[#4A6B82]'}`}>
                  Along / Near (&lt;100m)
                </span>
              </div>
            </div>
            {highwayFilter === 'along_close' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 ml-1 text-white" />}
          </button>
        </div>
      </div>

      {/* Filter and Sort Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-[#CFDEEA] shadow-xs">
        {/* Search inside library */}
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-[#8C9E92] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by street, WiFi, sub-meter, or landmark..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden"
          />
        </div>

        {/* Filter Drawer Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilterDrawer(!showFilterDrawer)}
            className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border cursor-pointer ${
              activeFilterCount > 0
                ? 'bg-[#1B365D] text-white border-[#1B365D]'
                : 'bg-[#F6F9FB] text-[#1B365D] border-[#CFDEEA] hover:bg-[#EAF2F8]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters {activeFilterCount > 0 && `(${activeFilterCount})`}</span>
          </button>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-1.5 bg-[#F6F9FB] px-2.5 py-1.5 rounded-xl border border-[#CFDEEA] text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#4A6B82]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent font-semibold text-[#1B365D] focus:outline-hidden cursor-pointer"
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
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-[#CFDEEA] shadow-xs space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-[#EAF2F8] pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#4682B4]" />
              <h3 className="font-extrabold text-xs text-[#1B365D] uppercase tracking-wider">
                Full Property Details &amp; Pricing Filters
              </h3>
            </div>
            <button
              onClick={handleResetFilters}
              className="text-xs text-[#4682B4] hover:underline font-bold cursor-pointer"
            >
              Reset All
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            {/* Radius slider */}
            <div>
              <label className="font-bold text-[#1B365D] block mb-1">
                Distance Radius: {selectedRadiusKm} km
              </label>
              <input
                type="range"
                min={2}
                max={50}
                step={2}
                value={selectedRadiusKm}
                onChange={(e) => setSelectedRadiusKm(parseInt(e.target.value, 10))}
                className="w-full accent-[#4682B4]"
              />
              <div className="flex justify-between text-[10px] text-[#8C9E92] mt-0.5">
                <span>2 km</span>
                <span>25 km</span>
                <span>50 km (Default)</span>
              </div>
            </div>

            {/* Max Price Slider */}
            <div>
              <label className="font-bold text-[#1B365D] block mb-1">
                Max Monthly Rent: ₱{maxPrice.toLocaleString()}
              </label>
              <input
                type="range"
                min={1500}
                max={8000}
                step={250}
                value={maxPrice}
                onChange={(e) => setMaxPrice(parseInt(e.target.value, 10))}
                className="w-full accent-[#4682B4]"
              />
              <div className="flex justify-between text-[10px] text-[#8C9E92] mt-0.5">
                <span>₱1,500</span>
                <span>₱5,000</span>
                <span>₱8,000</span>
              </div>
            </div>

            {/* Electricity Policy Option */}
            <div>
              <label className="font-bold text-[#1B365D] block mb-1">
                Electricity Preference
              </label>
              <select
                value={electricityFilter}
                onChange={(e) => setElectricityFilter(e.target.value as any)}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
              >
                <option value="all">Any (Sub-metered or Part of Rent)</option>
                <option value="included">Already Part of Rent (Flat/Included)</option>
                <option value="submetered">Sub-metered (Pay actual usage)</option>
              </select>
            </div>

            {/* Water Policy Option */}
            <div>
              <label className="font-bold text-[#1B365D] block mb-1">
                Water Preference
              </label>
              <select
                value={waterFilter}
                onChange={(e) => setWaterFilter(e.target.value as any)}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
              >
                <option value="all">Any (Metered or Part of Rent)</option>
                <option value="included">Already Part of Rental Fee</option>
                <option value="metered">Metered / Sub-metered</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#EAF2F8] text-xs">
            {/* Highway Distance Selection */}
            <div>
              <label className="font-bold text-[#1B365D] block mb-1">
                Distance From National Highway
              </label>
              <select
                value={highwayFilter}
                onChange={(e) => setHighwayFilter(e.target.value as any)}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
              >
                <option value="all">Any Distance to Highway</option>
                <option value="along_close">Along Highway / &lt;100m Walking</option>
                <option value="walking">Walking Distance (&lt;300m to Highway)</option>
              </select>
            </div>

            {/* Available beds */}
            <div>
              <label className="font-bold text-[#1B365D] block mb-1">
                Available Beds
              </label>
              <select
                value={minAvailableBeds}
                onChange={(e) => setMinAvailableBeds(parseInt(e.target.value, 10))}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
              >
                <option value={0}>Any (including full)</option>
                <option value={1}>At least 1 bed available</option>
                <option value={2}>At least 2 beds available</option>
                <option value={4}>At least 4 beds available</option>
              </select>
            </div>

            {/* Gender Policy */}
            <div>
              <label className="font-bold text-[#1B365D] block mb-1">
                Gender Preference
              </label>
              <select
                value={selectedGender}
                onChange={(e) => setSelectedGender(e.target.value as any)}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
              >
                <option value="all">All / Any Gender</option>
                <option value="female_only">Female Only Residences</option>
                <option value="male_only">Male Only Residences</option>
              </select>
            </div>
          </div>

          {/* Amenities checklist */}
          <div className="pt-2 border-t border-[#EAF2F8]">
            <label className="font-bold text-xs text-[#1B365D] block mb-2">Additional Amenities</label>
            <div className="flex flex-wrap gap-2">
              {amenityOptions.map(amenity => {
                const checked = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    onClick={() => handleToggleAmenity(amenity)}
                    className={`py-1 px-3 rounded-full text-xs font-medium border transition-colors flex items-center gap-1 cursor-pointer ${
                      checked
                        ? 'bg-[#4682B4] text-white border-[#4682B4]'
                        : 'bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#2A4736] border-[#CFDEEA]'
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

      {/* Active Filter Chips summary bar if any active */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-bold text-[#4A6B82] shrink-0">Active Filters:</span>
          {wifiFilter === 'free_included' && (
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-semibold shrink-0">
              WiFi: Free/Included
              <X className="w-3 h-3 cursor-pointer" onClick={() => setWifiFilter('all')} />
            </span>
          )}
          {electricityFilter !== 'all' && (
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-[#1B365D] text-[11px] font-semibold shrink-0">
              Electricity: {electricityFilter === 'included' ? 'Part of Rent' : 'Sub-metered'}
              <X className="w-3 h-3 cursor-pointer" onClick={() => setElectricityFilter('all')} />
            </span>
          )}
          {waterFilter !== 'all' && (
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[11px] font-semibold shrink-0">
              Water: {waterFilter === 'included' ? 'Part of Rent' : 'Metered'}
              <X className="w-3 h-3 cursor-pointer" onClick={() => setWaterFilter('all')} />
            </span>
          )}
          {highwayFilter !== 'all' && (
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-semibold shrink-0">
              Highway: {highwayFilter === 'along_close' ? 'Along / <100m' : '<300m'}
              <X className="w-3 h-3 cursor-pointer" onClick={() => setHighwayFilter('all')} />
            </span>
          )}
          <button
            onClick={handleResetFilters}
            className="text-[11px] text-[#4682B4] hover:underline font-bold shrink-0 ml-1 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Results Count & Listings Grid */}
      <div className="flex items-center justify-between text-xs text-[#4A6B82] px-1">
        <span>
          Showing <strong>{filteredAndSortedListings.length}</strong> verified boarding houses
        </span>
        <span className="text-[11px] text-[#4682B4] font-semibold flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>WiFi, Electricity, Water &amp; Highway Access checked</span>
        </span>
      </div>

      {filteredAndSortedListings.length === 0 ? (
        <div className="p-10 bg-white rounded-3xl border border-[#CFDEEA] text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#F6F9FB] flex items-center justify-center mx-auto text-[#8C9E92]">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-[#1B365D]">No Properties Match These Filters</h3>
          <p className="text-xs text-[#4A6B82] max-w-sm mx-auto">
            Try adjusting your WiFi, electricity, or water billing preferences, or increasing your distance radius.
          </p>
          <button
            onClick={handleResetFilters}
            className="py-2.5 px-5 bg-[#1B365D] text-white rounded-2xl text-xs font-bold cursor-pointer hover:bg-[#132846] transition-colors"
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
              onReport={onReportListing}
            />
          ))}
        </div>
      )}
    </div>
  );
};
