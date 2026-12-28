import React, { useState } from 'react';
import { Heart, MapPin, Users, Clock, Wifi, Zap, Droplets, Navigation, Home } from 'lucide-react';
import { BoardingHouseListing } from '../types';
import { VerificationBadge } from './VerificationBadge';
import { formatDistance } from '../utils/distance';
import { getPropertyFourEssentials } from '../utils/propertyDetails';
import { normalizePropertyType } from '../utils/propertyTypes';
import { useIsUserOnline } from '../services/presenceService';

interface Props {
  listing: BoardingHouseListing;
  isSaved: boolean;
  distanceKm?: number;
  onToggleSave: (listingId: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  /** Kept optional for backwards compatibility; reporting lives cleanly inside ListingDetailsModal. */
  onReport?: (listing: BoardingHouseListing) => void;
}

export const ListingCard: React.FC<Props> = ({
  listing,
  isSaved,
  distanceKm,
  onToggleSave,
  onSelectListing,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const isHostOnline = useIsUserOnline(listing.hostId);
  const hasAvailableBeds = listing.totalAvailableBeds > 0;
  const essentials = React.useMemo(() => getPropertyFourEssentials(listing), [listing]);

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

  const statusLabel = listing.isIllustrativeDemo
    ? 'Demo'
    : listing.status === 'unverified' || listing.status === 'pending_verification'
    ? 'Under review'
    : 'Verified';

  const statusColorClass = listing.isIllustrativeDemo
    ? 'text-[#6F8796]'
    : listing.status === 'unverified' || listing.status === 'pending_verification'
    ? 'text-amber-700'
    : 'text-[#4682B4]';

  const photoUrl = listing.photos[0];

  return (
    <article
      onClick={() => onSelectListing(listing)}
      className="group h-full bg-white rounded-2xl overflow-hidden border border-[#CFDEEA] hover:border-[#4682B4] transition-all duration-200 hover:shadow-md cursor-pointer flex flex-col"
    >
      {/* Photo Container — only the Save heart sits on the photo */}
      <div className="relative aspect-16/10 w-full overflow-hidden bg-[#EAF2F8]">
        {photoUrl && !imgFailed ? (
          <img
            src={photoUrl}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500 ease-out"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#6F8796] gap-1.5">
            <Home className="w-7 h-7 opacity-60" />
            <span className="text-[11px] font-medium">No photo available</span>
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(listing.id);
          }}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full transition-all active:scale-90 cursor-pointer z-10 shadow-sm ${
            isSaved
              ? 'bg-rose-600 text-white'
              : 'bg-white/95 text-[#1B365D] hover:bg-white hover:text-rose-600'
          }`}
          aria-label={isSaved ? 'Remove from saved' : 'Save property'}
          title={isSaved ? 'Remove from saved' : 'Save property'}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Content Container */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          {/* Price + Distance */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <div className="flex flex-wrap items-baseline gap-1 font-poppins tabular-nums">
              <span className="text-lg sm:text-xl font-extrabold text-[#1B365D] tracking-tight">
                ₱{listing.minMonthlyRent.toLocaleString()}
              </span>
              {listing.maxMonthlyRent > listing.minMonthlyRent && (
                <span className="text-xs font-semibold text-[#6F8796]">
                  – ₱{listing.maxMonthlyRent.toLocaleString()}
                </span>
              )}
              <span className="text-xs text-[#6F8796] font-normal">/mo</span>
            </div>

            {distanceKm !== undefined && (
              <span className="text-xs font-semibold text-[#4682B4] tabular-nums shrink-0">
                {formatDistance(distanceKm)}
              </span>
            )}
          </div>

          {/* Unboxed status, availability & type metadata */}
          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-1 text-[11px] font-medium leading-snug">
            <span className={`font-semibold tabular-nums ${hasAvailableBeds ? 'text-emerald-700' : 'text-rose-700'}`}>
              {hasAvailableBeds ? `${listing.totalAvailableBeds} beds open` : 'Already filled'}
            </span>
            <span className="text-[#CFDEEA]" aria-hidden="true">·</span>
            <span className={`font-semibold ${statusColorClass}`}>{statusLabel}</span>
            <span className="text-[#CFDEEA]" aria-hidden="true">·</span>
            <span className="text-[#6F8796]">{normalizePropertyType(listing.propertyType)}</span>
            {listing.furnishedStatus && (
              <>
                <span className="text-[#CFDEEA]" aria-hidden="true">·</span>
                <span className="text-[#6F8796]">{listing.furnishedStatus}</span>
              </>
            )}
            {isHostOnline && (
              <>
                <span className="text-[#CFDEEA]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  Host online
                </span>
              </>
            )}
          </div>

          {/* Title */}
          <h3 className="font-bold text-[15px] leading-snug text-[#1B365D] line-clamp-2 break-words group-hover:text-[#4682B4] transition-colors font-poppins pt-0.5">
            {listing.title}
          </h3>

          {/* Location & Landmark (wraps cleanly without cutting off) */}
          <div className="flex items-start gap-1.5 text-xs text-[#4A6B82] leading-snug">
            <MapPin className="w-3.5 h-3.5 text-[#4682B4] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">
              <span className="font-medium text-[#1B365D]/90">
                {[listing.barangay, listing.city].filter(Boolean).join(', ') || listing.location || 'Location not specified'}
              </span>
              {listing.nearbyLandmark && (
                <>
                  <span className="mx-1 text-[#CFDEEA]" aria-hidden="true">·</span>
                  <span className="text-[#6F8796]">{listing.nearbyLandmark}</span>
                </>
              )}
            </span>
          </div>

          {/* Four Essentials — readable wrapping grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 pt-2.5 mt-2 border-t border-[#EAF2F8] text-[11px] leading-snug text-[#4A6B82]">
            <div className="flex items-start gap-1.5 min-w-0" title={essentials.wifi.detail}>
              <Wifi className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${essentials.wifi.isPositive ? 'text-[#4682B4]' : 'text-[#6F8796]'}`} />
              <span className={`break-words ${essentials.wifi.isPositive ? 'text-[#1B365D] font-medium' : ''}`}>
                {essentials.wifi.badgeText}
              </span>
            </div>

            <div className="flex items-start gap-1.5 min-w-0" title={essentials.electricity.detail}>
              <Zap className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#4682B4]" />
              <span className="break-words">
                {essentials.electricity.badgeText.toLowerCase().startsWith('electricity')
                  ? essentials.electricity.badgeText
                  : `Power: ${essentials.electricity.badgeText}`}
              </span>
            </div>

            <div className="flex items-start gap-1.5 min-w-0" title={essentials.water.detail}>
              <Droplets className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#4682B4]" />
              <span className="break-words">Water: {essentials.water.badgeText}</span>
            </div>

            <div className="flex items-start gap-1.5 min-w-0" title={essentials.highwayDistance.detail}>
              <Navigation className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#4682B4]" />
              <span className="break-words">{essentials.highwayDistance.badgeText}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2.5 border-t border-[#EAF2F8] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6F8796]">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
            <span className="flex items-center gap-1 font-medium text-[#1B365D] tabular-nums shrink-0">
              <Users className="w-3 h-3 text-[#4682B4]" />
              Cap {listing.totalCapacity}
            </span>
            <span className="text-[#CFDEEA]" aria-hidden="true">·</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 shrink-0" />
              <span>{timeAgo}</span>
            </span>
          </div>

          <VerificationBadge verifications={listing.verifications} compact />
        </div>
      </div>
    </article>
  );
};
