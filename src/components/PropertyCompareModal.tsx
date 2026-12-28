import React from 'react';
import { X, Wifi, Zap, Droplets, Navigation, Bed, MapPin, ShieldCheck, Clock } from 'lucide-react';
import { BoardingHouseListing } from '../types';
import { getPropertyFourEssentials } from '../utils/propertyDetails';
import { estimateMoveInCost } from '../utils/savedSearches';
import { normalizePropertyType } from '../utils/propertyTypes';

interface Props {
  isOpen: boolean;
  listings: BoardingHouseListing[];
  onClose: () => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onRemoveFromCompare: (id: string) => void;
}

export const PropertyCompareModal: React.FC<Props> = ({
  isOpen,
  listings,
  onClose,
  onSelectListing,
  onRemoveFromCompare,
}) => {
  if (!isOpen || listings.length === 0) return null;

  const colCount = listings.length;
  const gridColsClass = colCount === 3 ? 'grid-cols-3' : colCount === 2 ? 'grid-cols-2' : 'grid-cols-1';

  const enriched = listings.map((listing) => {
    const essentials = getPropertyFourEssentials(listing);
    const moveIn = estimateMoveInCost(listing);
    const genderSet = new Set(listing.rooms.map((r) => r.genderRule));
    const genderLabel =
      listing.genderPolicy === 'female_only' || (genderSet.size === 1 && genderSet.has('female_only'))
        ? 'Female only'
        : listing.genderPolicy === 'male_only' || (genderSet.size === 1 && genderSet.has('male_only'))
        ? 'Male only'
        : 'All genders';
    const curfewText =
      listing.houseRules?.find((r) => /curfew|gate/i.test(r)) || 'Flexible / Ask host';

    return { listing, essentials, moveIn, genderLabel, curfewText };
  });

  const lowestMonthly = Math.min(...enriched.map((e) => e.listing.minMonthlyRent));
  const lowestMoveIn = Math.min(...enriched.map((e) => e.moveIn.totalMoveIn));

  const renderRow = (
    label: string,
    icon: React.ReactNode | null,
    renderValue: (entry: (typeof enriched)[number]) => React.ReactNode
  ) => (
    <div className="border-t border-[#EAF2F8] py-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6F8796] mb-2 px-1">
        {icon}
        <span>{label}</span>
      </div>
      <div className={`grid ${gridColsClass} gap-3`}>
        {enriched.map((entry) => (
          <div key={entry.listing.id} className="px-1 text-xs text-[#1B365D] break-words">
            {renderValue(entry)}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1B365D]/45 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-[#CFDEEA] shadow-xl max-w-4xl w-full max-h-[90dvh] flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAF2F8] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold text-[#1B365D]">
              Compare Saved Properties
            </h2>
            <p className="text-xs text-[#4A6B82] mt-0.5">
              Side-by-side breakdown of rent, move-in cost, utilities, and availability.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#4A6B82] hover:bg-[#EAF2F8] hover:text-[#1B365D] transition cursor-pointer"
            aria-label="Close comparison"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Comparison Body */}
        <div className="overflow-y-auto px-4 sm:px-5 pb-5 flex-1">
          <div className="min-w-[540px]">
            {/* Sticky property headers */}
            <div className={`grid ${gridColsClass} gap-3 pt-4 pb-3 sticky top-0 bg-white z-10`}>
              {enriched.map(({ listing }) => (
                <div key={listing.id} className="space-y-2">
                  <div className="relative aspect-16/10 rounded-xl overflow-hidden bg-[#EAF2F8] border border-[#CFDEEA]">
                    {listing.photos[0] ? (
                      <img
                        src={listing.photos[0]}
                        alt={listing.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#6F8796]">
                        <MapPin className="w-5 h-5" />
                      </div>
                    )}
                    {listings.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveFromCompare(listing.id)}
                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-white/95 text-[#4A6B82] hover:text-rose-600 shadow-xs cursor-pointer"
                        aria-label={`Remove ${listing.title} from compare`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6F8796]">{normalizePropertyType(listing.propertyType)}</p>
                    <h3 className="text-xs sm:text-sm font-bold text-[#1B365D] line-clamp-1">
                      {listing.title}
                    </h3>
                    <p className="text-[11px] text-[#4A6B82] truncate">
                      {listing.barangay}, {listing.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectListing(listing);
                    }}
                    className="w-full h-8 rounded-lg bg-[#EAF2F8] hover:bg-[#1B365D] text-[#1B365D] hover:text-white text-[11px] font-semibold transition cursor-pointer"
                  >
                    View details
                  </button>
                </div>
              ))}
            </div>

            {renderRow('Monthly rent', null, ({ listing }) => (
              <div className="tabular-nums">
                <span className={`text-sm font-bold ${listing.minMonthlyRent === lowestMonthly ? 'text-[#4682B4]' : 'text-[#1B365D]'}`}>
                  ₱{listing.minMonthlyRent.toLocaleString()}
                </span>
                {listing.maxMonthlyRent > listing.minMonthlyRent && (
                  <span className="text-[11px] text-[#6F8796]"> – ₱{listing.maxMonthlyRent.toLocaleString()}</span>
                )}
                <span className="text-[11px] text-[#6F8796]"> /mo</span>
                {listing.minMonthlyRent === lowestMonthly && enriched.length > 1 && (
                  <span className="block text-[10px] font-semibold text-[#4682B4]">Lowest rent</span>
                )}
              </div>
            ))}

            {renderRow('Est. move-in total', null, ({ moveIn }) => (
              <div className="tabular-nums">
                <span className={`text-sm font-bold ${moveIn.totalMoveIn === lowestMoveIn ? 'text-[#4682B4]' : 'text-[#1B365D]'}`}>
                  ₱{moveIn.totalMoveIn.toLocaleString()}
                </span>
                <span className="block text-[11px] text-[#6F8796]">
                  {moveIn.advanceMonths > 0 ? `${moveIn.advanceMonths} mo advance` : '1st mo rent'} + ₱{moveIn.depositAmount.toLocaleString()} deposit
                </span>
              </div>
            ))}

            {renderRow('Availability', <Bed className="w-3.5 h-3.5 text-[#4682B4]" />, ({ listing }) => (
              <span className={`font-semibold tabular-nums ${listing.totalAvailableBeds > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {listing.totalAvailableBeds > 0 ? `${listing.totalAvailableBeds} beds open` : 'Already filled'}
              </span>
            ))}

            {renderRow('WiFi', <Wifi className="w-3.5 h-3.5 text-[#4682B4]" />, ({ essentials }) => (
              <span className={essentials.wifi.isPositive ? 'font-semibold text-[#1B365D]' : 'text-[#4A6B82]'}>
                {essentials.wifi.label}
              </span>
            ))}

            {renderRow('Electricity', <Zap className="w-3.5 h-3.5 text-[#4682B4]" />, ({ essentials }) => (
              <span>{essentials.electricity.label}</span>
            ))}

            {renderRow('Water', <Droplets className="w-3.5 h-3.5 text-[#4682B4]" />, ({ essentials }) => (
              <span>{essentials.water.label}</span>
            ))}

            {renderRow('Highway access', <Navigation className="w-3.5 h-3.5 text-[#4682B4]" />, ({ essentials }) => (
              <span>{essentials.highwayDistance.label}</span>
            ))}

            {renderRow('Room policy & curfew', <Clock className="w-3.5 h-3.5 text-[#4682B4]" />, ({ genderLabel, curfewText, listing }) => (
              <div className="space-y-0.5">
                <span className="block font-medium text-[#1B365D]">{genderLabel}</span>
                {listing.furnishedStatus && (
                  <span className="block text-[11px] text-[#4A6B82]">{listing.furnishedStatus}</span>
                )}
                <span className="block text-[11px] text-[#6F8796]">{curfewText}</span>
              </div>
            ))}

            {renderRow('Deposit & status', <ShieldCheck className="w-3.5 h-3.5 text-[#4682B4]" />, ({ moveIn, listing }) => (
              <div className="space-y-0.5">
                <span className="block text-[11px] text-[#1B365D]">
                  {moveIn.depositAmount === 0
                    ? 'No deposit'
                    : moveIn.isDepositRefundable
                    ? 'Refundable deposit'
                    : 'Non-refundable deposit'}
                </span>
                <span className="block text-[11px] text-[#4A6B82]">
                  {listing.isIllustrativeDemo
                    ? 'Demo listing'
                    : listing.status === 'approved'
                    ? 'Verified'
                    : 'Under review'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
