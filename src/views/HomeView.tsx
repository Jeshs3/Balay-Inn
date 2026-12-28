import React, { useState, useMemo } from 'react';
import {
  Search,
  MapPin,
  AlertCircle,
  Loader2,
  X,
  SlidersHorizontal,
  Map as MapIcon,
  Bell,
} from 'lucide-react';
import { BoardingHouseListing, Coordinates, UserProfile } from '../types';
import { ListingCard } from '../components/ListingCard';
import { calculateDistanceKm } from '../utils/distance';
import { PROPERTY_TYPES, matchesPropertyTypeFilter } from '../utils/propertyTypes';
import { loadSavedSearches, matchesSavedSearch, LANDMARK_SHORTCUTS } from '../utils/savedSearches';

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
  currentUser,
  onOpenLocationModal,
  onToggleSave,
  onSelectListing,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPropertyType, setSelectedPropertyType] = useState<string>('all');
  const [selectedQuickTag, setSelectedQuickTag] = useState<string | null>(null);
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);
  const [hideFull, setHideFull] = useState(false);

  const primaryLocation = currentLocationName.split(',')[0].trim() || 'Visayas';

  const quickTags = [
    { label: 'Available now', value: 'available' },
    { label: 'Under ₱3,000', value: 'budget' },
    { label: 'Aircon', value: 'aircon' },
    { label: 'Female only', value: 'female' },
  ];

  // Saved search alerts summary
  const savedSearchAlert = useMemo(() => {
    const saved = loadSavedSearches(currentUser.id);
    if (saved.length === 0) return null;
    let totalMatches = 0;
    let topLabel = saved[0].label;
    let topCount = 0;
    saved.forEach((s) => {
      const count = listings.filter((l) => matchesSavedSearch(l, s) && l.totalAvailableBeds > 0).length;
      if (count > topCount) {
        topCount = count;
        topLabel = s.label;
      }
      totalMatches += count;
    });
    if (totalMatches === 0) return null;
    return { savedCount: saved.length, topLabel, topCount };
  }, [currentUser.id, listings]);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      if (item.isIllustrativeDemo && item.status !== 'approved') return false;
      if (!matchesPropertyTypeFilter(item.propertyType, selectedPropertyType)) return false;
      if (hideFull && item.totalAvailableBeds <= 0) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.barangay.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.shortDescription.toLowerCase().includes(q) ||
          item.nearbyLandmark.toLowerCase().includes(q) ||
          (item.propertyType || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      if (selectedQuickTag === 'budget' && item.minMonthlyRent > 3000) return false;
      if (selectedQuickTag === 'aircon') {
        const hasAircon =
          item.rooms.some((r) => r.hasAircon) ||
          item.amenities.some((a) => a.toLowerCase().includes('aircon'));
        if (!hasAircon) return false;
      }
      if (selectedQuickTag === 'female') {
        const hasFemale =
          item.genderPolicy === 'female_only' ||
          item.rooms.some((r) => r.genderRule === 'female_only');
        if (!hasFemale) return false;
      }
      if (selectedQuickTag === 'available' && item.totalAvailableBeds <= 0) return false;

      return true;
    });
  }, [listings, searchQuery, selectedPropertyType, selectedQuickTag, hideFull]);

  const listingsWithDistance = useMemo(() => {
    return filteredListings
      .map((listing) => ({
        listing,
        distanceKm: calculateDistanceKm(currentCoords, {
          lat: listing.latitude,
          lng: listing.longitude,
        }),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [filteredListings, currentCoords]);

  const activeFilterCount =
    (selectedPropertyType !== 'all' ? 1 : 0) + (hideFull ? 1 : 0);

  const hasAnyFilter =
    Boolean(searchQuery.trim()) ||
    selectedPropertyType !== 'all' ||
    Boolean(selectedQuickTag) ||
    hideFull;

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedPropertyType('all');
    setSelectedQuickTag(null);
    setHideFull(false);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Compact Header & Unified Search Bar */}
      <section className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1B365D] tracking-tight font-poppins">
              Stays near {primaryLocation}
            </h1>
            <p className="text-xs text-[#4A6B82] mt-0.5">
              Verified boarding houses, apartments, and studios across Visayas.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('library')}
            className="self-start sm:self-auto text-xs font-semibold text-[#4682B4] hover:text-[#1B365D] hover:underline transition cursor-pointer"
          >
            All listings &amp; filters ({listings.length}) &rarr;
          </button>
        </div>

        {/* Single Search + Location + Filters Row */}
        <div className="bg-white rounded-2xl border border-[#CFDEEA] p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
          {/* Location Trigger */}
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F6F9FB] hover:bg-[#EAF2F8] border border-[#EAF2F8] text-left transition cursor-pointer shrink-0 sm:max-w-[220px]"
            title="Change location"
          >
            <MapPin className="w-4 h-4 text-[#4682B4] shrink-0" />
            <span className="font-semibold text-xs text-[#1B365D] truncate flex-1">
              {primaryLocation}
            </span>
            <span className="text-[11px] font-semibold text-[#4682B4]">Change</span>
          </button>

          <div className="hidden sm:block w-px h-6 bg-[#EAF2F8]" />

          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#6F8796] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search street, barangay, or landmark (IT Park, USC...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-transparent text-xs sm:text-sm text-[#1B365D] placeholder-[#6F8796] focus:outline-hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6F8796] hover:text-[#1B365D] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filters Toggle */}
          <button
            type="button"
            onClick={() => setShowFiltersDrawer((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 border ${
              showFiltersDrawer || activeFilterCount > 0
                ? 'bg-[#1B365D] text-white border-[#1B365D]'
                : 'bg-[#F6F9FB] text-[#1B365D] border-[#CFDEEA] hover:bg-[#EAF2F8]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>
        </div>

        {/* Collapsible Filters Drawer */}
        {showFiltersDrawer && (
          <div className="bg-white rounded-2xl border border-[#CFDEEA] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1B365D]">Property type</span>
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-[#4682B4] hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPropertyType('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                  selectedPropertyType === 'all'
                    ? 'bg-[#1B365D] text-white border-[#1B365D]'
                    : 'bg-[#F6F9FB] text-[#4A6B82] border-[#CFDEEA] hover:bg-[#EAF2F8]'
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                      isActive
                        ? 'bg-[#1B365D] text-white border-[#1B365D]'
                        : 'bg-[#F6F9FB] text-[#4A6B82] border-[#CFDEEA] hover:bg-[#EAF2F8]'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#EAF2F8] flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[#1B365D] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideFull}
                  onChange={(e) => setHideFull(e.target.checked)}
                  className="rounded accent-[#4682B4]"
                />
                <span>Hide already-filled properties</span>
              </label>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-[#6F8796]">Near:</span>
                {LANDMARK_SHORTCUTS.slice(0, 4).map((lm) => (
                  <button
                    key={lm}
                    type="button"
                    onClick={() => setSearchQuery(searchQuery === lm ? '' : lm)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                      searchQuery === lm
                        ? 'bg-[#4682B4] text-white'
                        : 'bg-[#EAF2F8] text-[#1B365D] hover:bg-[#CFDEEA]/60'
                    }`}
                  >
                    {lm}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick Filters + View Mode Switcher */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {quickTags.map((tag) => {
              const isSelected = selectedQuickTag === tag.value;
              return (
                <button
                  key={tag.value}
                  type="button"
                  onClick={() => setSelectedQuickTag(isSelected ? null : tag.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer border ${
                    isSelected
                      ? 'bg-[#1B365D] text-white border-[#1B365D]'
                      : 'bg-white hover:bg-[#EAF2F8] text-[#4A6B82] border-[#CFDEEA]'
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-2 py-1.5 text-xs font-semibold text-[#4682B4] hover:underline whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('library')}
            className="px-3 py-1.5 rounded-xl bg-[#EAF2F8] hover:bg-[#DFECF6] text-[#1B365D] border border-[#CFDEEA] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <MapIcon className="w-3.5 h-3.5 text-[#4682B4]" />
            <span>Explore map</span>
          </button>
        </div>

        {/* Saved Search Alert Banner */}
        {savedSearchAlert && (
          <button
            type="button"
            onClick={() => onNavigateTab('library')}
            className="w-full px-3.5 py-2.5 bg-[#EAF2F8] hover:bg-[#DFECF6] border border-[#CFDEEA] rounded-xl flex items-center justify-between gap-2 text-left transition cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
              <span className="text-xs text-[#1B365D] truncate">
                <strong className="font-semibold tabular-nums">{savedSearchAlert.topCount}</strong> open matches for your saved search{' '}
                <strong className="font-semibold">{savedSearchAlert.topLabel}</strong>
              </span>
            </div>
            <span className="text-xs font-semibold text-[#4682B4] shrink-0">View &rarr;</span>
          </button>
        )}
      </section>

      {/* Main Listings Grid */}
      {isLoading ? (
        <div className="p-12 bg-white rounded-2xl border border-[#CFDEEA] text-center space-y-2">
          <Loader2 className="w-7 h-7 text-[#4682B4] animate-spin mx-auto" />
          <h3 className="font-bold text-sm text-[#1B365D]">Loading properties...</h3>
          <p className="text-xs text-[#4A6B82]">Finding stays near {currentLocationName}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[#4A6B82] px-0.5">
            <span className="tabular-nums">
              <strong className="text-[#1B365D] font-semibold">{listingsWithDistance.length}</strong>{' '}
              {listingsWithDistance.length === 1 ? 'property' : 'properties'} · sorted by distance
            </span>
            {selectedPropertyType !== 'all' && (
              <span className="font-medium text-[#4682B4]">{selectedPropertyType}</span>
            )}
          </div>

          {listingsWithDistance.length === 0 ? (
            <div className="p-10 bg-white rounded-2xl border border-[#CFDEEA] text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-[#6F8796] mx-auto" />
              <h3 className="font-bold text-base text-[#1B365D]">No matching properties</h3>
              <p className="text-xs text-[#4A6B82] max-w-sm mx-auto">
                Try another town, clear your filters, or view all listings across Visayas.
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onOpenLocationModal}
                  className="py-2 px-4 bg-[#1B365D] text-white rounded-xl text-xs font-semibold hover:bg-[#132846] transition cursor-pointer"
                >
                  Change location
                </button>
                {hasAnyFilter && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="py-2 px-4 border border-[#CFDEEA] text-[#1B365D] rounded-xl text-xs font-semibold hover:bg-[#EAF2F8] transition cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
      )}
    </div>
  );
};
