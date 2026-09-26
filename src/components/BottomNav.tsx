import React from 'react';
import { Home, Compass, Heart, User, Building } from 'lucide-react';
import { UserRole } from '../types';

export type TabKey = 'home' | 'library' | 'saved' | 'profile' | 'host' | 'admin';

interface Props {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  savedCount: number;
  userRole: UserRole;
  isHost: boolean;
}

export const BottomNav: React.FC<Props> = ({
  activeTab,
  onTabChange,
  savedCount,
  userRole,
}) => {
  const isHost = userRole === 'host';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#D2E3D8] shadow-lg">
      <div className="max-w-xl mx-auto px-4 py-2 flex items-center justify-around">
        
        {/* Home Tab */}
        <button
          onClick={() => onTabChange('home')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all ${
            activeTab === 'home'
              ? 'text-[#143823] font-bold'
              : 'text-[#8C9E92] hover:text-[#4D6655] font-medium'
          }`}
          title={isHost ? 'Host Page' : 'Search Home'}
        >
          <div className={`p-1 rounded-xl transition-colors ${
            activeTab === 'home' ? (isHost ? 'bg-blue-100 text-blue-800' : 'bg-[#E8F0EC] text-[#15803D]') : ''
          }`}>
            <Home className="w-5 h-5" />
          </div>
          <span className="text-[11px] leading-none">Home</span>
        </button>

        {/* Library Tab: For Host it's added listings, for Renter/Guest it's directory */}
        <button
          onClick={() => onTabChange('library')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all ${
            activeTab === 'library'
              ? 'text-[#143823] font-bold'
              : 'text-[#8C9E92] hover:text-[#4D6655] font-medium'
          }`}
          title={isHost ? 'Added by Host' : 'Explore Library'}
        >
          <div className={`p-1 rounded-xl transition-colors ${
            activeTab === 'library' ? (isHost ? 'bg-blue-100 text-blue-800' : 'bg-[#E8F0EC] text-[#15803D]') : ''
          }`}>
            {isHost ? <Building className="w-5 h-5" /> : <Compass className="w-5 h-5" />}
          </div>
          <span className="text-[11px] leading-none">Library</span>
        </button>

        {/* Saved Tab: ONLY for Renters & Guests (Removed for Host per instruction) */}
        {!isHost && (
          <button
            onClick={() => onTabChange('saved')}
            className={`relative flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all ${
              activeTab === 'saved'
                ? 'text-[#143823] font-bold'
                : 'text-[#8C9E92] hover:text-[#4D6655] font-medium'
            }`}
          >
            <div className={`p-1 rounded-xl transition-colors ${
              activeTab === 'saved' ? 'bg-[#E8F0EC] text-[#EF4444]' : ''
            }`}>
              <Heart className={`w-5 h-5 ${activeTab === 'saved' ? 'fill-current' : ''}`} />
            </div>
            <span className="text-[11px] leading-none">Saved</span>
            {savedCount > 0 && (
              <span className="absolute top-0 right-2 w-4 h-4 bg-[#EF4444] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                {savedCount}
              </span>
            )}
          </button>
        )}

        {/* Profile Tab */}
        <button
          onClick={() => onTabChange('profile')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all ${
            activeTab === 'profile'
              ? 'text-[#143823] font-bold'
              : 'text-[#8C9E92] hover:text-[#4D6655] font-medium'
          }`}
          title={isHost ? 'Simple Host Profile' : 'Profile'}
        >
          <div className={`p-1 rounded-xl transition-colors ${
            activeTab === 'profile' ? (isHost ? 'bg-blue-100 text-blue-800' : 'bg-[#E8F0EC] text-[#15803D]') : ''
          }`}>
            <User className="w-5 h-5" />
          </div>
          <span className="text-[11px] leading-none">Profile</span>
        </button>
      </div>
    </nav>
  );
};
