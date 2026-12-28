import React, { useState, useMemo, useEffect } from 'react';
import {
  SlidersHorizontal,
  ArrowUpDown,
  MapPin,
  Check,
  Search,
  Wifi,
  Zap,
  Droplets,
  Navigation,
  X,
  Bookmark,
  Bell,
  Map as MapIcon,
} from 'lucide-react';
import { BoardingHouseListing, Coordinates } from '../types';
import { ListingCard } from '../components/ListingCard';
import { MapComponent } from '../components/MapComponent';
import { calculateDistanceKm } from '../utils/distance';
import { getPropertyFourEssentials } from '../utils/propertyDetails';
import { PROPERTY_TYPES, matchesPropertyTypeFilter } from '../utils/propertyTypes';
import {
  SavedSearch,
  loadSavedSearches,
  saveSavedSearches,
  matchesSavedSearch,
  buildSavedSearchLabel,
  LANDMARK_SHORTCUTS,
} from '../utils/savedSearches';

interface Props {
  listings: BoardingHouseListing[];
  savedIds: string[];
  currentLocationName: string;
  currentCoords: Coordinates;
  currentUserId?: string;
  onOpenLocationModal: () => void;
  onMapClick?: (coords: Coordinates) => void;
  onToggleSave: (id: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onReportListing?: (listing: BoardingHouseListing) => void;
}

export const LibraryView: React.FC<Props> = ({
  listings,
  savedIds,
  currentLocationName,
  currentCoords,
  currentUserId,
  onOpenLocationModal,
  onMapClick,
  onToggleSave,
  onSelectListing,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPropertyType, setSelectedPropertyType] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(6000);
  const [minAvailableBeds, setMinAvailableBeds] = useState<number>(0);
  const [selectedRadiusKm, setSelectedRadiusKm] = useState<number>(50);
  const [hasCustomRadius, setHasCustomRadius] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [selectedGender, setSelectedGender] = useState<'all' | 'female_only' | 'male_only'>('all');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'nearest' | 'lowest_price' | 'recently_updated'>('nearest');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [showFullProperties, setShowFullProperties] = useState(false);

  // 4 Essential utility & access filters
  const [wifiFilter, setWifiFilter] = useState<'all' | 'free_included'>('all');
  const [electricityFilter, setElectricityFilter] = useState<'all' | 'included' | 'submetered'>('all');
  const [waterFilter, setWaterFilter] = useState<'all' | 'included' | 'metered'>('all');
  const [highwayFilter, setHighwayFilter] = useState<'all' | 'along_close' | 'walking'>('all');

  // Saved searches state (persisted in localStorage per user)
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() =>
    loadSavedSearches(currentUserId)
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    setSavedSearches(loadSavedSearches(currentUserId));
  }, [currentUserId]);

  const amenityOptions = [
    'Sub-metered Air Conditioning',
    'High-Speed Fiber WiFi',
    'Purified Drinking Water',
    '24/7 CCTV Security',
    'Shared Kitchen',
    'Motorcycle Parking Slot',
  ];

  const handleToggleAmenity = (name: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedPropertyType('all');
    setMaxPrice(6000);
    setMinAvailableBeds(0);
    setSelectedRadiusKm(50);
    setHasCustomRadius(false);
    setSelectedGender('all');
    setSelectedAmenities([]);
    setSortBy('nearest');
    setWifiFilter('all');
    setElectricityFilter('all');
    setWaterFilter('all');
    setHighwayFilter('all');
    setShowFullProperties(false);
  };

  const handleSaveCurrentSearch = () => {
    const label = buildSavedSearchLabel({
      query: searchQuery,
      propertyType: selectedPropertyType,
      maxPrice,
      selectedGender,
      wifiFilter,
      locationName: currentLocationName,
    });

    const newEntry: SavedSearch = {
      id: `ss_${Date.now()}`,
      label,
      query: searchQuery.trim(),
      propertyType: selectedPropertyType,
      maxPrice,
      selectedGender,
      minAvailableBeds,
      wifiFilter,
      electricityFilter,
      waterFilter,
      highwayFilter,
      hideFull: !showFullProperties,
      locationName: currentLocationName,
      createdAt: new Date().toISOString(),
    };

    const next = [newEntry, ...savedSearches.filter((s) => s.label !== label)].slice(0, 6);
    setSavedSearches(next);
    saveSavedSearches(currentUserId, next);
    setSaveNotice('Saved search alert added');
    setTimeout(() => setSaveNotice(null), 2500);
  };

  const handleApplySavedSearch = (s: SavedSearch) => {
    setSearchQuery(s.query);
    setSelectedPropertyType(s.propertyType);
    setMaxPrice(s.maxPrice);
    setSelectedGender(s.selectedGender);
    setMinAvailableBeds(s.minAvailableBeds);
    setWifiFilter(s.wifiFilter);
    setElectricityFilter(s.electricityFilter);
    setWaterFilter(s.waterFilter);
    setHighwayFilter(s.highwayFilter);
    setShowFullProperties(!s.hideFull);
  };

  const handleRemoveSavedSearch = (id: string) => {
    const next = savedSearches.filter((s) => s.id !== id);
    setSavedSearches(next);
    saveSavedSearches(currentUserId, next);
  };

  // In All types or text search, include properties from all areas unless user narrows radius
  const includeAllAreas =
    !hasCustomRadius && (selectedPropertyType === 'all' || searchQuery.trim().length > 0);

  // Base filtered list (before hide-full split so we know exact hidden full count)
  const { visibleListings, hiddenFullCount } = useMemo(() => {
    const matched = listings
      .filter((item) => !item.isIllustrativeDemo || item.status === 'approved')
      .map((item) => ({
        item,
        distanceKm: calculateDistanceKm(currentCoords, {
          lat: item.latitude,
          lng: item.longitude,
        }),
        essentials: getPropertyFourEssentials(item),
      }))
      .filter(({ item, distanceKm, essentials }) => {
        if (!matchesPropertyTypeFilter(item.propertyType, selectedPropertyType)) return false;
        if (!includeAllAreas && distanceKm > selectedRadiusKm) return false;
        if (item.minMonthlyRent > maxPrice) return false;
        if (minAvailableBeds > 0 && item.totalAvailableBeds < minAvailableBeds) return false;

        if (selectedGender !== 'all') {
          const hasGenderMatch =
            item.genderPolicy === selectedGender ||
            item.rooms.some((r) => r.genderRule === selectedGender || r.genderRule === 'all');
          if (!hasGenderMatch) return false;
        }

        if (selectedAmenities.length > 0) {
          const hasAll = selectedAmenities.every((req) =>
            item.amenities.some((a) => a.toLowerCase().includes(req.toLowerCase()))
          );
          if (!hasAll) return false;
        }

        if (wifiFilter === 'free_included' && !essentials.wifi.isPositive) return false;
        if (electricityFilter === 'included' && !essentials.electricity.isIncluded) return false;
        if (electricityFilter === 'submetered' && essentials.electricity.status !== 'submetered') return false;
        if (waterFilter === 'included' && !essentials.water.isIncluded) return false;
        if (waterFilter === 'metered' && essentials.water.status !== 'metered') return false;
        if (
          highwayFilter === 'along_close' &&
          essentials.highwayDistance.distanceCategory !== 'along' &&
          essentials.highwayDistance.distanceCategory !== 'close'
        ) {
          return false;
        }
        if (highwayFilter === 'walking' && essentials.highwayDistance.distanceCategory === 'interior') {
          return false;
        }

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match =
            item.title.toLowerCase().includes(q) ||
            item.barangay.toLowerCase().includes(q) ||
            item.city.toLowerCase().includes(q) ||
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

    matched.sort((a, b) => {
      if (sortBy === 'nearest') return a.distanceKm - b.distanceKm;
      if (sortBy === 'lowest_price') return a.item.minMonthlyRent - b.item.minMonthlyRent;
      if (sortBy === 'recently_updated') {
        return (
          new Date(b.item.lastAvailabilityUpdate).getTime() -
          new Date(a.item.lastAvailabilityUpdate).getTime()
        );
      }
      return 0;
    });

    if (showFullProperties) {
      return { visibleListings: matched, hiddenFullCount: 0 };
    }

    const openOnly = matched.filter((m) => m.item.totalAvailableBeds > 0);
    return {
      visibleListings: openOnly,
      hiddenFullCount: matched.length - openOnly.length,
    };
  }, [
    listings,
    currentCoords,
    selectedPropertyType,
    selectedRadiusKm,
    maxPrice,
    minAvailableBeds,
    selectedGender,
    selectedAmenities,
    searchQuery,
    sortBy,
    wifiFilter,
    electricityFilter,
    waterFilter,
    highwayFilter,
    showFullProperties,
    includeAllAreas,
  ]);

  const activeChips: { key: string; label: string; onClear: () => void }[] = [];
  if (searchQuery.trim()) {
    activeChips.push({
      key: 'q',
      label: `"${searchQuery.trim()}"`,
      onClear: () => setSearchQuery(''),
    });
  }
  if (selectedPropertyType !== 'all') {
    activeChips.push({
      key: 'type',
      label: selectedPropertyType,
      onClear: () => setSelectedPropertyType('all'),
    });
  }
  if (maxPrice < 6000) {
    activeChips.push({
      key: 'price',
      label: `Max ₱${maxPrice.toLocaleString()}`,
      onClear: () => setMaxPrice(6000),
    });
  }
  if (hasCustomRadius) {
    activeChips.push({
      key: 'radius',
      label: `Within ${selectedRadiusKm} km`,
      onClear: () => {
        setSelectedRadiusKm(50);
        setHasCustomRadius(false);
      },
    });
  }
  if (selectedGender !== 'all') {
    activeChips.push({
      key: 'gender',
      label: selectedGender === 'female_only' ? 'Female only' : 'Male only',
      onClear: () => setSelectedGender('all'),
    });
  }
  if (minAvailableBeds > 0) {
    activeChips.push({
      key: 'beds',
      label: `${minAvailableBeds}+ beds open`,
      onClear: () => setMinAvailableBeds(0),
    });
  }
  if (wifiFilter === 'free_included') {
    activeChips.push({
      key: 'wifi',
      label: 'Free WiFi',
      onClear: () => setWifiFilter('all'),
    });
  }
  if (electricityFilter !== 'all') {
    activeChips.push({
      key: 'elec',
      label: electricityFilter === 'included' ? 'Power included' : 'Power sub-metered',
      onClear: () => setElectricityFilter('all'),
    });
  }
  if (waterFilter !== 'all') {
    activeChips.push({
      key: 'water',
      label: waterFilter === 'included' ? 'Water included' : 'Water metered',
      onClear: () => setWaterFilter('all'),
    });
  }
  if (highwayFilter !== 'all') {
    activeChips.push({
      key: 'highway',
      label: highwayFilter === 'along_close' ? 'Near highway (<100m)' : 'Walkable (<300m)',
      onClear: () => setHighwayFilter('all'),
    });
  }
  selectedAmenities.forEach((am) => {
    activeChips.push({
      key: `am_${am}`,
      label: am,
      onClear: () => handleToggleAmenity(am),
    });
  });

  const activeFilterCount = activeChips.length;

  return (
    <div className="space-y-4 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1B365D] tracking-tight font-poppins">
            Explore Properties
          </h1>
          <p className="text-xs text-[#4A6B82] mt-0.5 tabular-nums">
            {includeAllAreas ? (
              <>
                Showing all locations · sorted nearest to{' '}
                <strong className="text-[#1B365D] font-semibold">
                  {currentLocationName.split(',')[0]}
                </strong>
              </>
            ) : (
              <>
                Within <strong className="text-[#1B365D] font-semibold">{selectedRadiusKm} km</strong> of{' '}
                {currentLocationName.split(',')[0]}
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition ${
              showMap
                ? 'bg-[#1B365D] text-white border-[#1B365D]'
                : 'bg-white text-[#1B365D] border-[#CFDEEA] hover:bg-[#EAF2F8]'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{showMap ? 'Hide map' : 'Show map'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLocationModal}
            className="py-2 px-3 bg-white border border-[#CFDEEA] rounded-xl text-xs font-semibold text-[#1B365D] flex items-center gap-1.5 hover:bg-[#EAF2F8] cursor-pointer transition"
          >
            <MapPin className="w-3.5 h-3.5 text-[#4682B4]" />
            <span>{currentLocationName.split(',')[0]}</span>
          </button>
        </div>
      </div>

      {/* Property Type Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-[#EAF2F8] rounded-xl overflow-x-auto no-scrollbar border border-[#CFDEEA]/60">
        <button
          type="button"
          onClick={() => setSelectedPropertyType('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
            selectedPropertyType === 'all'
              ? 'bg-white text-[#1B365D] shadow-2xs'
              : 'text-[#4A6B82] hover:text-[#1B365D]'
          }`}
        >
          All types
        </button>
        {PROPERTY_TYPES.map((type) => {
          const isActive = selectedPropertyType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedPropertyType(isActive ? 'all' : type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                isActive
                  ? 'bg-white text-[#1B365D] shadow-2xs'
                  : 'text-[#4A6B82] hover:text-[#1B365D]'
              }`}
            >
              {type}
            </button>
          );
        })}
      </div>

      {/* Search, Save Search, Filters, and Sort Toolbar */}
      <div className="bg-white p-3 rounded-2xl border border-[#CFDEEA] space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#6F8796] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search street, barangay, landmark, or utility..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-8 py-2 text-xs bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D] placeholder-[#6F8796] focus:outline-hidden focus:border-[#4682B4]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6F8796] hover:text-[#1B365D] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilterDrawer(!showFilterDrawer)}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border cursor-pointer ${
              showFilterDrawer || activeFilterCount > 0
                ? 'bg-[#1B365D] text-white border-[#1B365D]'
                : 'bg-[#F6F9FB] text-[#1B365D] border-[#CFDEEA] hover:bg-[#EAF2F8]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCurrentSearch}
            className="py-2 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-[#EAF2F8] hover:bg-[#DFECF6] text-[#1B365D] border border-[#CFDEEA] transition cursor-pointer"
            title="Save these filters as an alert"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#4682B4]" />
            <span>Save search</span>
          </button>

          <div className="flex items-center gap-1.5 bg-[#F6F9FB] px-2.5 py-2 rounded-xl border border-[#CFDEEA] text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#4A6B82]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent font-semibold text-[#1B365D] focus:outline-hidden cursor-pointer"
            >
              <option value="nearest">Nearest first</option>
              <option value="lowest_price">Lowest price</option>
              <option value="recently_updated">Recently updated</option>
            </select>
          </div>
        </div>

        {/* Landmark & Commute Shortcuts */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          <span className="text-[11px] font-medium text-[#6F8796] shrink-0">Near landmark:</span>
          {LANDMARK_SHORTCUTS.map((landmark) => {
            const active = searchQuery.toLowerCase() === landmark.toLowerCase();
            return (
              <button
                key={landmark}
                type="button"
                onClick={() => setSearchQuery(active ? '' : landmark)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-[#4682B4] text-white'
                    : 'bg-[#F6F9FB] text-[#4A6B82] hover:bg-[#EAF2F8] hover:text-[#1B365D] border border-[#EAF2F8]'
                }`}
              >
                {landmark}
              </button>
            );
          })}
        </div>

        {/* Compact Essential Toggles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#EAF2F8]">
          <button
            type="button"
            onClick={() => setWifiFilter((prev) => (prev === 'free_included' ? 'all' : 'free_included'))}
            className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
              wifiFilter === 'free_included'
                ? 'bg-[#4682B4] text-white border-[#4682B4]'
                : 'bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border-[#CFDEEA]'
            }`}
          >
            <Wifi className={`w-3.5 h-3.5 shrink-0 ${wifiFilter === 'free_included' ? 'text-white' : 'text-[#4682B4]'}`} />
            <span className="text-xs font-semibold truncate">Free WiFi</span>
          </button>

          <button
            type="button"
            onClick={() => setElectricityFilter((prev) => (prev === 'included' ? 'all' : 'included'))}
            className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
              electricityFilter === 'included'
                ? 'bg-[#4682B4] text-white border-[#4682B4]'
                : 'bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border-[#CFDEEA]'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 shrink-0 ${electricityFilter === 'included' ? 'text-white' : 'text-[#4682B4]'}`} />
            <span className="text-xs font-semibold truncate">Power included</span>
          </button>

          <button
            type="button"
            onClick={() => setWaterFilter((prev) => (prev === 'included' ? 'all' : 'included'))}
            className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
              waterFilter === 'included'
                ? 'bg-[#4682B4] text-white border-[#4682B4]'
                : 'bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border-[#CFDEEA]'
            }`}
          >
            <Droplets className={`w-3.5 h-3.5 shrink-0 ${waterFilter === 'included' ? 'text-white' : 'text-[#4682B4]'}`} />
            <span className="text-xs font-semibold truncate">Water included</span>
          </button>

          <button
            type="button"
            onClick={() => setHighwayFilter((prev) => (prev === 'along_close' ? 'all' : 'along_close'))}
            className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
              highwayFilter === 'along_close'
                ? 'bg-[#4682B4] text-white border-[#4682B4]'
                : 'bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border-[#CFDEEA]'
            }`}
          >
            <Navigation className={`w-3.5 h-3.5 shrink-0 ${highwayFilter === 'along_close' ? 'text-white' : 'text-[#4682B4]'}`} />
            <span className="text-xs font-semibold truncate">Near highway</span>
          </button>
        </div>
      </div>

      {/* Saved Searches & Alerts Strip */}
      {(savedSearches.length > 0 || saveNotice) && (
        <div className="bg-[#EAF2F8]/70 border border-[#CFDEEA] rounded-2xl px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#1B365D] flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#4682B4]" />
              <span>Saved searches &amp; alerts</span>
            </span>
            {saveNotice && (
              <span className="text-[11px] font-semibold text-emerald-700">{saveNotice}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {savedSearches.map((s) => {
              const matchCount = listings.filter((l) => matchesSavedSearch(l, s)).length;
              return (
                <div
                  key={s.id}
                  className="inline-flex items-center gap-1 bg-white border border-[#CFDEEA] rounded-lg px-2.5 py-1 text-[11px] shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => handleApplySavedSearch(s)}
                    className="font-semibold text-[#1B365D] hover:text-[#4682B4] transition cursor-pointer flex items-center gap-1.5"
                  >
                    <span>{s.label}</span>
                    <span className="text-[#4682B4] tabular-nums">({matchCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveSavedSearch(s.id)}
                    className="text-[#6F8796] hover:text-rose-600 ml-0.5 cursor-pointer"
                    aria-label={`Remove saved search ${s.label}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expanded Filter Panel */}
      {showFilterDrawer && (
        <div className="bg-white p-4 rounded-2xl border border-[#CFDEEA] space-y-4">
          <div className="flex items-center justify-between border-b border-[#EAF2F8] pb-2">
            <h3 className="font-bold text-xs text-[#1B365D]">Pricing, utilities &amp; rules</h3>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs text-[#4682B4] hover:underline font-semibold cursor-pointer"
            >
              Reset all
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="font-semibold text-[#1B365D] block mb-1 tabular-nums">
                Distance radius: {hasCustomRadius ? `${selectedRadiusKm} km` : 'All areas'}
              </label>
              <input
                type="range"
                min={2}
                max={50}
                step={2}
                value={selectedRadiusKm}
                onChange={(e) => {
                  setSelectedRadiusKm(parseInt(e.target.value, 10));
                  setHasCustomRadius(true);
                }}
                className="w-full accent-[#4682B4]"
              />
              <div className="flex justify-between items-center text-[10px] text-[#6F8796] mt-0.5 tabular-nums">
                <span>2 km</span>
                <span>25 km</span>
                {hasCustomRadius ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRadiusKm(50);
                      setHasCustomRadius(false);
                    }}
                    className="text-[#4682B4] font-semibold hover:underline cursor-pointer"
                  >
                    All areas
                  </button>
                ) : (
                  <span>50 km</span>
                )}
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#1B365D] block mb-1 tabular-nums">
                Max monthly rent: ₱{maxPrice.toLocaleString()}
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
              <div className="flex justify-between text-[10px] text-[#6F8796] mt-0.5 tabular-nums">
                <span>₱1,500</span>
                <span>₱5,000</span>
                <span>₱8,000</span>
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#1B365D] block mb-1">Electricity</label>
              <select
                value={electricityFilter}
                onChange={(e) => setElectricityFilter(e.target.value as any)}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D] font-medium"
              >
                <option value="all">Any billing</option>
                <option value="included">Included in rent</option>
                <option value="submetered">Sub-metered</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-[#1B365D] block mb-1">Water</label>
              <select
                value={waterFilter}
                onChange={(e) => setWaterFilter(e.target.value as any)}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D] font-medium"
              >
                <option value="all">Any billing</option>
                <option value="included">Included in rent</option>
                <option value="metered">Metered / sub-metered</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#EAF2F8] text-xs">
            <div>
              <label className="font-semibold text-[#1B365D] block mb-1">Highway access</label>
              <select
                value={highwayFilter}
                onChange={(e) => setHighwayFilter(e.target.value as any)}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D] font-medium"
              >
                <option value="all">Any distance</option>
                <option value="along_close">Along highway (&lt;100m)</option>
                <option value="walking">Walking distance (&lt;300m)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-[#1B365D] block mb-1">Open beds</label>
              <select
                value={minAvailableBeds}
                onChange={(e) => setMinAvailableBeds(parseInt(e.target.value, 10))}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D] font-medium"
              >
                <option value={0}>Any open count</option>
                <option value={1}>At least 1 bed open</option>
                <option value={2}>At least 2 beds open</option>
                <option value={4}>At least 4 beds open</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-[#1B365D] block mb-1">Room policy</label>
              <select
                value={selectedGender}
                onChange={(e) => setSelectedGender(e.target.value as any)}
                className="w-full p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-[#1B365D] font-medium"
              >
                <option value="all">All genders</option>
                <option value="female_only">Female only</option>
                <option value="male_only">Male only</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[#EAF2F8]">
            <label className="font-semibold text-xs text-[#1B365D] block mb-2">Amenities</label>
            <div className="flex flex-wrap gap-1.5">
              {amenityOptions.map((amenity) => {
                const checked = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => handleToggleAmenity(amenity)}
                    className={`py-1 px-2.5 rounded-lg text-xs font-medium border transition flex items-center gap-1 cursor-pointer ${
                      checked
                        ? 'bg-[#1B365D] text-white border-[#1B365D]'
                        : 'bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border-[#CFDEEA]'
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

      {/* Single Active Filters Row */}
      {activeChips.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
          <span className="text-[11px] font-semibold text-[#6F8796] shrink-0">Active:</span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF2F8] hover:bg-[#CFDEEA]/70 text-[#1B365D] text-[11px] font-semibold shrink-0 cursor-pointer transition"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3 text-[#4A6B82]" />
            </button>
          ))}
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-[11px] text-[#4682B4] hover:underline font-semibold shrink-0 ml-1 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Interactive Property Map with Type-Labeled Pins */}
      {showMap && (
        <section className="space-y-1.5">
          <MapComponent
            listings={visibleListings.map((entry) => entry.item)}
            center={currentCoords}
            zoom={13}
            locationName={currentLocationName}
            onSelectListing={onSelectListing}
            onMapClick={onMapClick}
            heightClass="h-64 sm:h-80"
            showTypeLegend={true}
            fitAllPins={includeAllAreas}
          />
        </section>
      )}

      {/* Results Count + Show Full Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A6B82] px-0.5">
        <span className="tabular-nums">
          Showing <strong className="text-[#1B365D] font-semibold">{visibleListings.length}</strong>{' '}
          {selectedPropertyType === 'all' ? 'properties' : `${selectedPropertyType.toLowerCase()} listings`}
          {!showFullProperties && hiddenFullCount > 0 && (
            <span className="text-[#6F8796]"> · {hiddenFullCount} full hidden</span>
          )}
        </span>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1B365D] cursor-pointer">
          <input
            type="checkbox"
            checked={showFullProperties}
            onChange={(e) => setShowFullProperties(e.target.checked)}
            className="rounded accent-[#4682B4]"
          />
          <span>Show full properties</span>
        </label>
      </div>

      {/* Results Grid */}
      {visibleListings.length === 0 ? (
        <div className="p-10 bg-white rounded-2xl border border-[#CFDEEA] text-center space-y-3">
          <Search className="w-8 h-8 text-[#6F8796] mx-auto" />
          <h3 className="font-bold text-base text-[#1B365D]">No matching properties</h3>
          <p className="text-xs text-[#4A6B82] max-w-sm mx-auto">
            {hiddenFullCount > 0 && !showFullProperties
              ? `${hiddenFullCount} matching ${hiddenFullCount === 1 ? 'property is' : 'properties are'} currently filled. Turn on "Show full properties" to see them.`
              : 'Try adjusting your budget, utility filters, or search radius.'}
          </p>
          <div className="flex justify-center gap-2">
            {hiddenFullCount > 0 && !showFullProperties && (
              <button
                type="button"
                onClick={() => setShowFullProperties(true)}
                className="py-2 px-4 bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-semibold cursor-pointer hover:bg-[#DFECF6] transition"
              >
                Show full ({hiddenFullCount})
              </button>
            )}
            <button
              type="button"
              onClick={handleResetFilters}
              className="py-2 px-4 bg-[#1B365D] text-white rounded-xl text-xs font-semibold cursor-pointer hover:bg-[#132846] transition"
            >
              Clear filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleListings.map(({ item, distanceKm }) => (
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
