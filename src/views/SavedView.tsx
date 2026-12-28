import React, { useState, useMemo } from 'react';
import { LayoutGrid, Layers, Scale, Heart, Compass, X, Check } from 'lucide-react';
import { BoardingHouseListing, UserProfile } from '../types';
import { SwipeCardDeck } from '../components/SwipeCardDeck';
import { ListingCard } from '../components/ListingCard';
import { PropertyCompareModal } from '../components/PropertyCompareModal';

interface Props {
  savedListings: BoardingHouseListing[];
  currentUser: UserProfile;
  onRemoveSave: (id: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onOpenLibrary: () => void;
  onTriggerSignIn: () => void;
}

export const SavedView: React.FC<Props> = ({
  savedListings,
  currentUser,
  onRemoveSave,
  onSelectListing,
  onOpenLibrary,
  onTriggerSignIn,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'swipe'>('grid');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const validCompareIds = useMemo(
    () => compareIds.filter((id) => savedListings.some((l) => l.id === id)),
    [compareIds, savedListings]
  );

  const compareListings = useMemo(
    () => savedListings.filter((l) => validCompareIds.includes(l.id)),
    [savedListings, validCompareIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  if (savedListings.length === 0) {
    return (
      <div className="pb-10 pt-2">
        <div className="p-10 bg-white rounded-2xl border border-[#CFDEEA] text-center space-y-3 max-w-lg mx-auto mt-4">
          <Heart className="w-9 h-9 text-[#6F8796] mx-auto" />
          <h2 className="text-lg font-bold text-[#1B365D]">No saved properties yet</h2>
          <p className="text-xs text-[#4A6B82] max-w-sm mx-auto leading-relaxed">
            Tap the heart on any property to keep a shortlist here and compare options side by side.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={onOpenLibrary}
              className="py-2.5 px-4 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Explore properties</span>
            </button>
            {currentUser.role === 'guest' && (
              <button
                type="button"
                onClick={onTriggerSignIn}
                className="py-2.5 px-4 bg-[#EAF2F8] hover:bg-[#DFECF6] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Sign in to sync
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 pt-1">
      {/* Header + View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1B365D] tracking-tight font-poppins">
            Saved Properties
          </h1>
          <p className="text-xs text-[#4A6B82] mt-0.5 tabular-nums">
            {savedListings.length} shortlisted · select 2 to 3 to compare side by side
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 bg-[#EAF2F8] rounded-xl border border-[#CFDEEA] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-white text-[#1B365D] shadow-2xs'
                : 'text-[#4A6B82] hover:text-[#1B365D]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('swipe')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'swipe'
                ? 'bg-white text-[#1B365D] shadow-2xs'
                : 'text-[#4A6B82] hover:text-[#1B365D]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Swipe deck</span>
          </button>
        </div>
      </div>

      {/* Compare Bar when at least 1 selected */}
      {viewMode === 'grid' && validCompareIds.length > 0 && (
        <div className="px-4 py-2.5 bg-[#1B365D] text-white rounded-2xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Scale className="w-4 h-4 text-[#EAF2F8]" />
            <span className="font-semibold tabular-nums">
              {validCompareIds.length} of 3 selected for comparison
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-2.5 py-1.5 text-xs text-[#EAF2F8] hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              disabled={validCompareIds.length < 2}
              onClick={() => setIsCompareOpen(true)}
              className="px-3.5 py-1.5 bg-white text-[#1B365D] disabled:opacity-50 rounded-xl text-xs font-bold hover:bg-[#EAF2F8] transition cursor-pointer"
            >
              Compare ({validCompareIds.length})
            </button>
          </div>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedListings.map((listing) => {
            const isSelectedForCompare = validCompareIds.includes(listing.id);
            const compareDisabled = !isSelectedForCompare && validCompareIds.length >= 3;
            return (
              <div key={listing.id} className="flex flex-col gap-1.5">
                <ListingCard
                  listing={listing}
                  isSaved={true}
                  onToggleSave={onRemoveSave}
                  onSelectListing={onSelectListing}
                />
                <button
                  type="button"
                  disabled={compareDisabled}
                  onClick={() => toggleCompare(listing.id)}
                  className={`w-full py-1.5 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isSelectedForCompare
                      ? 'bg-[#EAF2F8] text-[#1B365D] border-[#4682B4]'
                      : 'bg-white text-[#4A6B82] border-[#CFDEEA] hover:bg-[#F6F9FB] hover:text-[#1B365D]'
                  }`}
                >
                  {isSelectedForCompare ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#4682B4]" />
                      <span>Added to compare</span>
                    </>
                  ) : (
                    <>
                      <Scale className="w-3.5 h-3.5" />
                      <span>Select to compare</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <SwipeCardDeck
          savedListings={savedListings}
          currentUser={currentUser}
          onRemoveSave={onRemoveSave}
          onSelectListing={onSelectListing}
          onOpenLibrary={onOpenLibrary}
          onTriggerSignIn={onTriggerSignIn}
        />
      )}

      <PropertyCompareModal
        isOpen={isCompareOpen}
        listings={compareListings}
        onClose={() => setIsCompareOpen(false)}
        onSelectListing={onSelectListing}
        onRemoveFromCompare={(id) => {
          setCompareIds((prev) => prev.filter((item) => item !== id));
          if (compareListings.length <= 2) {
            setIsCompareOpen(false);
          }
        }}
      />
    </div>
  );
};
