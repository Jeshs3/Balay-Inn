import React from 'react';
import { Heart, MapPin, Users, Bed, Clock } from 'lucide-react';
import { BoardingHouseListing } from '../types';
import { VerificationBadge } from './VerificationBadge';
import { formatDistance } from '../utils/distance';

interface Props {
  listing: BoardingHouseListing;
  isSaved: boolean;
  distanceKm?: number;
  onToggleSave: (listingId: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
}

export const ListingCard: React.FC<Props> = ({
  listing,
  isSaved,
  distanceKm,
  onToggleSave,
  onSelectListing,
}) => {
  const hasAvailableBeds = listing.totalAvailableBeds > 0;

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
    <div
      onClick={() => onSelectListing(listing)}
      className="group bg-white rounded-3xl overflow-hidden border border-[#D2E3D8] hover:border-[#15803D]/40 transition-all duration-200 shadow-xs hover:shadow-md cursor-pointer flex flex-col"
    >
      {/* Photo Container */}
      <div className="relative aspect-4/3 sm:aspect-16/10 w-full overflow-hidden bg-gray-100">
        <img
          src={listing.photos[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80'}
          alt={listing.title}
          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
          loading="lazy"
        />

        {/* Illustrative Demo Badge */}
        {listing.isIllustrativeDemo && (
          <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-xs text-white text-[10px] font-medium px-2 py-0.5 rounded-full border border-white/20">
            Illustrative Demo
          </div>
        )}

        {/* Save Heart Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(listing.id);
          }}
          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all active:scale-90 ${
            isSaved
              ? 'bg-[#EF4444] text-white shadow-md'
              : 'bg-white/80 text-[#143823] hover:bg-white hover:text-[#EF4444]'
          }`}
          aria-label={isSaved ? 'Remove from saved' : 'Save property'}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {/* Bed Availability Pill on Image */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold shadow-md flex items-center gap-1.5 backdrop-blur-md ${
              hasAvailableBeds
                ? 'bg-[#143823]/90 text-[#FAF9F5] border border-[#22C55E]/40'
                : 'bg-red-900/90 text-white border border-red-400/40'
            }`}
          >
            <Bed className="w-3.5 h-3.5 text-[#22C55E]" />
            {hasAvailableBeds ? `${listing.totalAvailableBeds} beds available` : 'Fully Occupied'}
          </span>
        </div>
      </div>

      {/* Content Container */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Price Header */}
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-extrabold text-[#143823] tracking-tight">
                ₱{listing.minMonthlyRent.toLocaleString()}
              </span>
              {listing.maxMonthlyRent > listing.minMonthlyRent && (
                <span className="text-xs font-semibold text-[#4D6655]">
                  - ₱{listing.maxMonthlyRent.toLocaleString()}
                </span>
              )}
              <span className="text-xs text-[#4D6655] font-medium">/mo</span>
            </div>
            
            {/* Distance badge if calculable */}
            {distanceKm !== undefined && (
              <span className="text-xs font-semibold text-[#15803D] bg-[#E8F0EC] px-2 py-0.5 rounded-full shrink-0">
                {formatDistance(distanceKm)}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="font-bold text-base text-[#143823] line-clamp-1 mb-1 group-hover:text-[#15803D] transition-colors">
            {listing.title}
          </h3>

          {/* Location & Landmark */}
          <div className="flex items-center gap-1 text-xs text-[#4D6655] mb-2">
            <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
            <span className="truncate">{listing.barangay}, {listing.city} · {listing.nearbyLandmark}</span>
          </div>

          {/* Short Description */}
          <p className="text-xs text-[#2A4736] line-clamp-2 leading-relaxed mb-3">
            {listing.shortDescription}
          </p>
        </div>

        {/* Footer Info & Verification mini badges */}
        <div className="pt-2.5 border-t border-[#E8F0EC] flex items-center justify-between gap-2 text-[11px] text-[#4D6655]">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-medium">
              <Users className="w-3 h-3 text-[#15803D]" />
              Cap: {listing.totalCapacity}
            </span>
            <span className="text-gray-300">•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#8C9E92]" />
              {timeAgo}
            </span>
          </div>

          <VerificationBadge verifications={listing.verifications} compact />
        </div>
      </div>
    </div>
  );
};
