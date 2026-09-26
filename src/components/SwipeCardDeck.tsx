import React, { useState } from 'react';
import { 
  Heart, X, ArrowRight, ArrowLeft, LayoutList, 
  Layers, MapPin, Bed, Info, ExternalLink, Sparkles 
} from 'lucide-react';
import { BoardingHouseListing, UserProfile } from '../types';
import { ListingCard } from './ListingCard';
import { VerificationBadge } from './VerificationBadge';

interface Props {
  savedListings: BoardingHouseListing[];
  currentUser: UserProfile;
  onRemoveSave: (id: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onOpenLibrary: () => void;
  onTriggerSignIn: () => void;
}

export const SwipeCardDeck: React.FC<Props> = ({
  savedListings,
  currentUser,
  onRemoveSave,
  onSelectListing,
  onOpenLibrary,
  onTriggerSignIn,
}) => {
  const [viewMode, setViewMode] = useState<'deck' | 'list'>('deck');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [swipeFeedback, setSwipeFeedback] = useState<'kept' | 'skipped' | null>(null);

  // If index out of bounds, reset
  const activeListing = savedListings[currentIndex] || savedListings[0];

  const handleNext = () => {
    setSwipeFeedback('kept');
    setTimeout(() => {
      setSwipeFeedback(null);
      setCurrentIndex((prev) => (prev + 1 < savedListings.length ? prev + 1 : 0));
    }, 200);
  };

  const handleRemoveCurrent = () => {
    if (!activeListing) return;
    setSwipeFeedback('skipped');
    setTimeout(() => {
      setSwipeFeedback(null);
      onRemoveSave(activeListing.id);
      if (currentIndex >= savedListings.length - 1) {
        setCurrentIndex(Math.max(0, savedListings.length - 2));
      }
    }, 200);
  };

  if (savedListings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center min-h-[50vh] space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-[#E8F0EC] text-[#15803D] flex items-center justify-center">
          <Heart className="w-8 h-8" />
        </div>
        <div className="space-y-1 max-w-sm">
          <h3 className="font-bold text-lg text-[#143823]">No Saved Boarding Houses Yet</h3>
          <p className="text-xs text-[#4D6655] leading-relaxed">
            Tap the heart icon on any boarding house in Pajo or Lapu-Lapu City to save it here for quick viewing comparison.
          </p>
        </div>
        <button
          onClick={onOpenLibrary}
          className="px-6 py-3 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs shadow-md transition-colors"
        >
          Explore Boarding Houses
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header controls & Guest Sync Notification */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-extrabold text-xl text-[#143823] tracking-tight">Saved Places</h2>
          <p className="text-xs text-[#4D6655]">
            {savedListings.length} {savedListings.length === 1 ? 'place' : 'places'} bookmarked
          </p>
        </div>

        {/* View Switcher: Card Deck vs List View for accessibility */}
        <div className="flex items-center p-1 bg-white border border-[#D2E3D8] rounded-2xl shadow-2xs">
          <button
            onClick={() => setViewMode('deck')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              viewMode === 'deck'
                ? 'bg-[#143823] text-white shadow-xs'
                : 'text-[#4D6655] hover:text-[#143823]'
            }`}
            title="Card Deck View"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Card Deck</span>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              viewMode === 'list'
                ? 'bg-[#143823] text-white shadow-xs'
                : 'text-[#4D6655] hover:text-[#143823]'
            }`}
            title="Accessible List View"
          >
            <LayoutList className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">List View</span>
          </button>
        </div>
      </div>

      {/* Guest sync prompt banner */}
      {currentUser.role === 'guest' && (
        <div className="p-3 bg-[#FAF9F5] rounded-2xl border border-[#D2E3D8] flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#15803D] shrink-0" />
            <p className="text-xs text-[#2A4736] truncate">
              <strong>Guest mode:</strong> Saved locally on this device.
            </p>
          </div>
          <button
            onClick={onTriggerSignIn}
            className="text-xs font-bold text-[#15803D] bg-[#E8F0EC] hover:bg-[#D6E5DC] px-3 py-1.5 rounded-xl shrink-0 transition-colors"
          >
            Sign in to sync
          </button>
        </div>
      )}

      {/* Mode 1: Swipe Card Deck */}
      {viewMode === 'deck' && activeListing && (
        <div className="flex flex-col items-center">
          {/* Deck Counter */}
          <div className="text-xs font-semibold text-[#8C9E92] mb-2">
            Card {currentIndex + 1} of {savedListings.length}
          </div>

          {/* Swipe Card Canvas */}
          <div className="relative w-full max-w-sm">
            {/* Visual background card stack illusion */}
            {savedListings.length > 1 && (
              <div className="absolute inset-0 bg-[#E8F0EC] rounded-3xl transform rotate-2 translate-y-2 opacity-60 pointer-events-none border border-[#D2E3D8]"></div>
            )}
            {savedListings.length > 2 && (
              <div className="absolute inset-0 bg-[#D6E5DC] rounded-3xl transform -rotate-2 translate-y-4 opacity-40 pointer-events-none border border-[#CBD5E1]"></div>
            )}

            {/* Active Card */}
            <div
              onClick={() => onSelectListing(activeListing)}
              className={`relative bg-white rounded-3xl overflow-hidden border-2 border-[#D2E3D8] shadow-lg cursor-pointer transition-all duration-200 transform ${
                swipeFeedback === 'kept'
                  ? 'translate-x-8 opacity-70 rotate-3'
                  : swipeFeedback === 'skipped'
                  ? '-translate-x-8 opacity-50 -rotate-3'
                  : 'hover:scale-[1.01]'
              }`}
            >
              {/* Photo */}
              <div className="relative aspect-4/3 w-full overflow-hidden bg-gray-100">
                <img
                  src={activeListing.photos[0]}
                  alt={activeListing.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-xs text-white text-xs px-2.5 py-1 rounded-full flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 fill-[#EF4444] text-[#EF4444]" />
                  Saved
                </div>
                <div className="absolute bottom-3 left-3 bg-[#143823]/90 backdrop-blur-xs text-white text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5 border border-[#22C55E]/40">
                  <Bed className="w-3.5 h-3.5 text-[#22C55E]" />
                  {activeListing.totalAvailableBeds} beds available
                </div>
              </div>

              {/* Info */}
              <div className="p-4 space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-[#143823]">
                    ₱{activeListing.minMonthlyRent.toLocaleString()}
                    <span className="text-xs font-normal text-[#4D6655]">/mo</span>
                  </span>
                  <span className="text-xs font-medium text-[#15803D] bg-[#E8F0EC] px-2 py-0.5 rounded-full">
                    {activeListing.barangay}, {activeListing.city}
                  </span>
                </div>

                <h3 className="font-bold text-base text-[#143823] line-clamp-1">
                  {activeListing.title}
                </h3>

                <p className="text-xs text-[#2A4736] line-clamp-2 leading-relaxed">
                  {activeListing.shortDescription}
                </p>

                <VerificationBadge verifications={activeListing.verifications} compact />

                <div className="pt-2 text-center text-xs font-bold text-[#15803D] flex items-center justify-center gap-1">
                  <span>Tap anywhere on card to view full details</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>

          {/* Swipe / Action Buttons */}
          <div className="flex items-center justify-center gap-4 mt-5">
            <button
              onClick={handleRemoveCurrent}
              className="w-13 h-13 rounded-full bg-white hover:bg-red-50 text-red-600 border border-red-200 shadow-md flex items-center justify-center transition-transform active:scale-90"
              title="Remove from saved"
              aria-label="Remove from saved"
            >
              <X className="w-6 h-6" />
            </button>

            <button
              onClick={() => onSelectListing(activeListing)}
              className="px-5 py-3 rounded-2xl bg-[#143823] hover:bg-[#0D2417] text-white font-bold text-xs shadow-md transition-transform active:scale-95 flex items-center gap-2"
            >
              <span>View Details</span>
              <Info className="w-4 h-4 text-[#22C55E]" />
            </button>

            <button
              onClick={handleNext}
              className="w-13 h-13 rounded-full bg-white hover:bg-[#E8F0EC] text-[#15803D] border border-[#D2E3D8] shadow-md flex items-center justify-center transition-transform active:scale-90"
              title="Next card in deck"
              aria-label="Next card"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Accessible Grid/List View */}
      {viewMode === 'list' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              isSaved={true}
              onToggleSave={onRemoveSave}
              onSelectListing={onSelectListing}
            />
          ))}
        </div>
      )}
    </div>
  );
};
