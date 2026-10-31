import React, { useState } from 'react';
import { 
  Heart, X, ArrowRight, LayoutList, 
  Layers, Bed, Info, ExternalLink, Sparkles 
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
      <div className="flex flex-col items-center justify-center p-12 text-center min-h-[50vh] space-y-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs max-w-xl mx-auto my-6">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-500 flex items-center justify-center shadow-xs">
          <Heart className="w-8 h-8" />
        </div>
        <div className="space-y-1 max-w-sm">
          <h3 className="font-extrabold text-xl text-slate-900 font-poppins">No Saved Places Yet</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Tap the heart icon on any boarding house listing to save it here for quick comparison and easy viewing appointments.
          </p>
        </div>
        <button
          onClick={onOpenLibrary}
          className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs shadow-sm transition-all cursor-pointer font-poppins"
        >
          Explore Boarding Houses
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header controls & Guest Sync Notification */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-extrabold text-2xl text-slate-900 tracking-tight font-poppins">Saved Places</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {savedListings.length} {savedListings.length === 1 ? 'place' : 'places'} bookmarked
          </p>
        </div>

        {/* View Switcher: Card Deck vs List View */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setViewMode('deck')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'deck'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
            title="Card Deck View"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Deck</span>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'list'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
            title="Grid List View"
          >
            <LayoutList className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
        </div>
      </div>

      {/* Guest sync prompt banner */}
      {currentUser.role === 'guest' && (
        <div className="p-3.5 bg-sky-50/70 rounded-2xl border border-sky-100 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
            <p className="text-xs text-slate-700 truncate">
              <strong>Guest mode:</strong> Saved on this device. Sign in to access your list anywhere.
            </p>
          </div>
          <button
            onClick={onTriggerSignIn}
            className="text-xs font-bold text-sky-700 bg-white hover:bg-sky-50 px-3.5 py-1.5 rounded-xl shrink-0 transition-colors border border-sky-200 cursor-pointer"
          >
            Sign In to Sync
          </button>
        </div>
      )}

      {/* Mode 1: Swipe Card Deck */}
      {viewMode === 'deck' && activeListing && (
        <div className="flex flex-col items-center pt-2">
          {/* Deck Counter */}
          <div className="text-xs font-medium text-slate-400 mb-3">
            Card {currentIndex + 1} of {savedListings.length}
          </div>

          {/* Swipe Card Canvas */}
          <div className="relative w-full max-w-sm">
            {/* Background card stack illusion */}
            {savedListings.length > 1 && (
              <div className="absolute inset-0 bg-slate-200/60 rounded-3xl transform rotate-2 translate-y-2 opacity-60 pointer-events-none border border-slate-200" />
            )}
            {savedListings.length > 2 && (
              <div className="absolute inset-0 bg-slate-100 rounded-3xl transform -rotate-2 translate-y-4 opacity-40 pointer-events-none border border-slate-200" />
            )}

            {/* Active Card */}
            <div
              onClick={() => onSelectListing(activeListing)}
              className={`relative bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-xl shadow-slate-900/5 cursor-pointer transition-all duration-300 transform ${
                swipeFeedback === 'kept'
                  ? 'translate-x-8 opacity-70 rotate-3'
                  : swipeFeedback === 'skipped'
                  ? '-translate-x-8 opacity-50 -rotate-3'
                  : 'hover:scale-[1.01]'
              }`}
            >
              {/* Photo */}
              <div className="relative aspect-4/3 w-full overflow-hidden bg-slate-100">
                <img
                  src={activeListing.photos[0]}
                  alt={activeListing.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md text-white text-xs px-2.5 py-1 rounded-full flex items-center gap-1 font-medium">
                  <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                  <span>Saved</span>
                </div>
                <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur-md text-white text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5 border border-emerald-400/30">
                  <Bed className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{activeListing.totalAvailableBeds} beds available</span>
                </div>
              </div>

              {/* Info */}
              <div className="p-5 space-y-3">
                <div className="flex items-baseline justify-between font-poppins">
                  <span className="text-2xl font-extrabold text-slate-900">
                    ₱{activeListing.minMonthlyRent.toLocaleString()}
                    <span className="text-xs font-normal text-slate-500">/mo</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-lg">
                    {activeListing.barangay}, {activeListing.city}
                  </span>
                </div>

                <h3 className="font-bold text-base text-slate-900 line-clamp-1 font-poppins">
                  {activeListing.title}
                </h3>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {activeListing.shortDescription}
                </p>

                <VerificationBadge verifications={activeListing.verifications} compact />

                <div className="pt-2 text-center text-xs font-bold text-sky-700 flex items-center justify-center gap-1.5">
                  <span>View Full Details &amp; Schedule Visit</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>

          {/* Swipe / Action Buttons */}
          <div className="flex items-center justify-center gap-5 mt-6">
            <button
              onClick={handleRemoveCurrent}
              className="w-12 h-12 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 shadow-sm flex items-center justify-center transition-all active:scale-90 cursor-pointer"
              title="Remove from saved"
              aria-label="Remove from saved"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              onClick={() => onSelectListing(activeListing)}
              className="px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer font-poppins"
            >
              <span>View Details</span>
              <Info className="w-4 h-4 text-sky-400" />
            </button>

            <button
              onClick={handleNext}
              className="w-12 h-12 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm flex items-center justify-center transition-all active:scale-90 cursor-pointer"
              title="Next card in deck"
              aria-label="Next card"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Grid View */}
      {viewMode === 'list' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
