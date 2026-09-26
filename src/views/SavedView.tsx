import React from 'react';
import { BoardingHouseListing, UserProfile } from '../types';
import { SwipeCardDeck } from '../components/SwipeCardDeck';

interface Props {
  savedListings: BoardingHouseListing[];
  currentUser: UserProfile;
  onRemoveSave: (id: string) => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onOpenLibrary: () => void;
  onTriggerSignIn: () => void;
}

export const SavedView: React.FC<Props> = (props) => {
  return (
    <div className="pb-8 pt-1">
      <SwipeCardDeck {...props} />
    </div>
  );
};
