import React from 'react';
import { Heart, MapPin, Users, Bed, Clock, Wifi, Zap, Droplets, Navigation, Flag } from 'lucide-react';
import { BoardingHouseListing } from '../types';
import { VerificationBadge } from './VerificationBadge';
import { formatDistance } from '../utils/distance';
import { getPropertyFourEssentials } from '../utils/propertyDetails';

interface Props {
  listing: BoardingHouseListing;
  isSaved: boolean;
  distanceKm?: number;
  onToggleSave: (listingId: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onReport?: (listing: BoardingHouseListing) => void;
}

export const ListingCard: React.FC<Props> = ({
  listing,
  isSaved,
  distanceKm,
  onToggleSave,
  onSelectListing,
  onReport,
}) => {
  const hasAvailableBeds = listing.totalAvailableBeds > 0;
  const essentials = React.useMemo(() => getPropertyFourEssentials(listing), [listing]);

  // Format last updated availability
  const timeAgo = React.useMemo(() => {
    try {
      const diffMs = Date.now() - new Date(listing.lastAvailabilityUpdate).getTime();
      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHrs < 1) return 'Updated just now';
      if (diffHrs < 24) return `Updated ${diffHrs}h ago`;
      const diffDays = Math.floor(diffHrs / 24);
      return `Updated ${diffDays}d ago`;
    } catch {
      return 'Recently updated';
    }
  }, [listing.lastAvailabilityUpdate]);

  return (
    <article
      onClick={() => onSelectListing(listing)}
      className="group bg-white rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200/80 hover:border-sky-300 transition-all duration-300 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_16px_32px_-8px_rgba(15,23,42,0.12)] hover:-translate-y-1 cursor-pointer flex flex-col"
    >
      {/* Photo Container */}
      <div className="relative aspect-4/3 sm:aspect-16/10 w-full overflow-hidden bg-slate-100">
        <img
          src={listing.photos[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80'}
          alt={listing.title}
          className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Subtle Dark Scrim on Bottom for overlay legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-black/20 pointer-events-none" />

        {/* Status Badge */}
        {listing.isIllustrativeDemo ? (
          <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-0.5 rounded-full border border-white/20">
            Illustrative Demo
          </div>
        ) : (listing.status === 'unverified' || listing.status === 'pending_verification') ? (
          <div className="absolute top-3 left-3 bg-amber-500/95 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-amber-300/40 shadow-xs flex items-center gap-1">
            <span>Pending Audit</span>
          </div>
        ) : (
          <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md text-emerald-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30 shadow-xs flex items-center gap-1">
            <span>✓ Verified &amp; Live</span>
          </div>
        )}

        {/* Top Right Action Buttons: Report & Save */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          {onReport && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReport(listing);
              }}
              className="p-2 rounded-full backdrop-blur-md bg-white/90 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-all active:scale-90 shadow-sm cursor-pointer group/rep"
              title="Report bad experience with host or property"
              aria-label="Report property or host"
            >
              <Flag className="w-3.5 h-3.5 group-hover/rep:fill-current" />
            </button>
          )}

          {/* Save Heart Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(listing.id);
            }}
            className={`p-2 rounded-full backdrop-blur-md transition-all active:scale-90 shadow-sm cursor-pointer ${
              isSaved
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 ring-2 ring-white/50'
                : 'bg-white/90 text-slate-700 hover:bg-white hover:text-rose-600'
            }`}
            aria-label={isSaved ? 'Remove from saved' : 'Save property'}
            title={isSaved ? 'Remove from saved' : 'Save property'}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bed Availability Pill on Image */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold shadow-md flex items-center gap-1.5 backdrop-blur-md ${
              hasAvailableBeds
                ? 'bg-slate-900/90 text-white border border-emerald-400/30'
                : 'bg-rose-950/90 text-rose-200 border border-rose-400/30'
            }`}
          >
            <Bed className={`w-3.5 h-3.5 ${hasAvailableBeds ? 'text-emerald-400' : 'text-rose-400'}`} />
            <span>{hasAvailableBeds ? `${listing.totalAvailableBeds} beds available` : 'Fully Occupied'}</span>
          </span>
        </div>
      </div>

      {/* Content Container */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Price Header */}
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <div className="flex items-baseline gap-1 font-poppins">
              <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                ₱{listing.minMonthlyRent.toLocaleString()}
              </span>
              {listing.maxMonthlyRent > listing.minMonthlyRent && (
                <span className="text-xs sm:text-sm font-semibold text-slate-500">
                  - ₱{listing.maxMonthlyRent.toLocaleString()}
                </span>
              )}
              <span className="text-xs text-slate-500 font-normal">/mo</span>
            </div>
            
            {/* Distance badge if calculable */}
            {distanceKm !== undefined && (
              <span className="text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-lg shrink-0">
                {formatDistance(distanceKm)}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="font-bold text-base text-slate-900 line-clamp-1 mb-1.5 group-hover:text-sky-600 transition-colors font-poppins">
            {listing.title}
          </h3>

          {/* Location & Landmark */}
          <div className="flex items-center gap-1 text-xs text-slate-500 mb-3 truncate">
            <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span className="truncate font-medium">{listing.barangay}, {listing.city}</span>
            {listing.nearbyLandmark && (
              <>
                <span className="text-slate-300">·</span>
                <span className="truncate text-slate-400">{listing.nearbyLandmark}</span>
              </>
            )}
          </div>

          {/* FOUR MAIN ESSENTIALS (WiFi, Electricity, Water, Highway Distance) */}
          <div className="grid grid-cols-2 gap-1.5 mb-3.5 p-2.5 bg-slate-50/80 rounded-xl border border-slate-100">
            {/* 1. WiFi */}
            <div 
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-semibold truncate ${
                essentials.wifi.isPositive 
                  ? 'bg-blue-50/90 text-blue-900' 
                  : 'bg-slate-100 text-slate-600'
              }`}
              title={essentials.wifi.detail}
            >
              <Wifi className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">WiFi: {essentials.wifi.badgeText}</span>
            </div>

            {/* 2. Electricity */}
            <div 
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-semibold truncate ${
                essentials.electricity.isIncluded 
                  ? 'bg-sky-50 text-sky-900' 
                  : 'bg-amber-50 text-amber-900'
              }`}
              title={essentials.electricity.detail}
            >
              <Zap className="w-3 h-3 text-amber-600 shrink-0" />
              <span className="truncate">
                {essentials.electricity.badgeText.toLowerCase().startsWith('electricity')
                  ? essentials.electricity.badgeText
                  : `Electricity: ${essentials.electricity.badgeText}`}
              </span>
            </div>

            {/* 3. Water */}
            <div 
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-semibold truncate ${
                essentials.water.isIncluded 
                  ? 'bg-cyan-50 text-cyan-900' 
                  : 'bg-sky-50 text-sky-900'
              }`}
              title={essentials.water.detail}
            >
              <Droplets className="w-3 h-3 text-cyan-600 shrink-0" />
              <span className="truncate">Water: {essentials.water.badgeText}</span>
            </div>

            {/* 4. Distance to Highway */}
            <div 
              className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-semibold truncate bg-indigo-50 text-indigo-900"
              title={essentials.highwayDistance.detail}
            >
              <Navigation className="w-3 h-3 text-indigo-600 shrink-0" />
              <span className="truncate">{essentials.highwayDistance.badgeText}</span>
            </div>
          </div>

          {/* Short Description */}
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-3">
            {listing.shortDescription}
          </p>
        </div>

        {/* Footer Info & Verification mini badges */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-medium text-slate-700">
              <Users className="w-3 h-3 text-sky-600" />
              Cap: {listing.totalCapacity}
            </span>
            <span className="text-slate-300">·</span>
            <span className="flex items-center gap-1 text-slate-400">
              <Clock className="w-3 h-3" />
              {timeAgo}
            </span>
          </div>

          <VerificationBadge verifications={listing.verifications} compact />
        </div>
      </div>
    </article>
  );
};
