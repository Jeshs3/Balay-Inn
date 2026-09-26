import React, { useState } from 'react';
import { MapPin, Navigation, X, Check, Search, Loader2 } from 'lucide-react';
import { Coordinates } from '../types';
import { VISAYAS_LOCATIONS, DEFAULT_CEBU_COORDS, geocodeVisayasLocation } from '../utils/distance';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLocationSelected: (locationName: string, coords: Coordinates, isGps: boolean) => void;
  currentLocationName: string;
}

export const LocationPermissionModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onLocationSelected,
  currentLocationName,
}) => {
  const [isLocating, setIsLocating] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const handleRequestGps = () => {
    setIsLocating(true);
    setGpsError(null);

    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported in this browser.');
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        onLocationSelected(
          'Your Current Location',
          {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
          true
        );
        onClose();
      },
      (error) => {
        setIsLocating(false);
        setGpsError(
          error.code === error.PERMISSION_DENIED
            ? 'Location access denied. Please select a town or city below.'
            : 'Could not determine GPS. Choose your town manually below.'
        );
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const handleSelectPreset = (preset: typeof VISAYAS_LOCATIONS[0]) => {
    onLocationSelected(`${preset.name}, ${preset.province}`, preset.coords, false);
    onClose();
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setGpsError(null);

    try {
      const result = await geocodeVisayasLocation(searchQuery);
      setIsSearching(false);
      if (result) {
        onLocationSelected(result.name, result.coords, false);
        onClose();
      } else {
        // Fallback default coordinates
        onLocationSelected(`${searchQuery.trim()}, Visayas`, DEFAULT_CEBU_COORDS, false);
        onClose();
      }
    } catch {
      setIsSearching(false);
      onLocationSelected(`${searchQuery.trim()}, Visayas`, DEFAULT_CEBU_COORDS, false);
      onClose();
    }
  };

  // Filtered preset list based on search query
  const filteredPresets = VISAYAS_LOCATIONS.filter(item => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return item.name.toLowerCase().includes(q) || item.province.toLowerCase().includes(q);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#D2E3D8] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#E8F0EC] text-[#15803D] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#143823]">Search Location</h3>
              <p className="text-xs text-[#4D6655]">Visayas Region</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#F3F7F4] text-[#4D6655]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* GPS Button */}
        <button
          onClick={handleRequestGps}
          disabled={isLocating}
          className="w-full mb-3 py-2.5 px-4 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Navigation className={`w-4 h-4 text-[#22C55E] ${isLocating ? 'animate-spin' : ''}`} />
          {isLocating ? 'Finding GPS...' : 'Use My GPS Location'}
        </button>

        {gpsError && (
          <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {gpsError}
          </div>
        )}

        {/* Search input form */}
        <form onSubmit={handleSearchSubmit} className="mb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C9E92] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Type any Visayas town (e.g. Sagbayan, Bohol)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-16 py-2.5 text-xs bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
            />
            {searchQuery && (
              <button
                type="submit"
                disabled={isSearching}
                className="absolute right-2 top-2 px-2.5 py-1 bg-[#15803D] text-white text-[11px] font-bold rounded-lg"
              >
                {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Find'}
              </button>
            )}
          </div>
        </form>

        {/* Presets List */}
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {filteredPresets.map((preset) => {
            const isCurrent = currentLocationName.toLowerCase().includes(preset.name.toLowerCase());
            return (
              <button
                key={`${preset.name}-${preset.province}`}
                onClick={() => handleSelectPreset(preset)}
                className={`w-full p-2.5 rounded-xl text-left text-xs flex items-center justify-between transition-colors ${
                  isCurrent
                    ? 'bg-[#E8F0EC] border border-[#15803D] font-bold text-[#143823]'
                    : 'bg-[#FAF9F5] hover:bg-[#F3F7F4] border border-[#E8F0EC] text-[#2A4736]'
                }`}
              >
                <div>
                  <span className="font-semibold">{preset.name}</span>
                  <span className="text-[11px] text-[#4D6655] ml-1.5 font-normal">
                    · {preset.province}
                  </span>
                </div>
                {isCurrent && <Check className="w-4 h-4 text-[#15803D]" />}
              </button>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="mt-3 w-full py-2 text-xs text-[#4D6655] hover:text-[#143823] font-medium"
        >
          Close
        </button>
      </div>
    </div>
  );
};

