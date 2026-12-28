import React from 'react';
import { Home, Compass, Heart, User, Building, MessageSquare } from 'lucide-react';
import { UserRole } from '../types';

export type TabKey = 'home' | 'library' | 'saved' | 'messages' | 'profile' | 'host' | 'admin';

interface Props {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  savedCount: number;
  unreadMessagesCount?: number;
  userRole: UserRole;
  isHost: boolean;
}

export const BottomNav: React.FC<Props> = ({
  activeTab,
  onTabChange,
  savedCount,
  unreadMessagesCount = 0,
  userRole,
}) => {
  const isHost = userRole === 'host';
  const isRenter = userRole === 'renter';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#CFDEEA]">
      <div className="max-w-md mx-auto px-2 py-1.5 flex items-center justify-around">
        {/* Primary Tab: Dashboard for Host, Home for Renter/Guest */}
        <button
          type="button"
          onClick={() => onTabChange('home')}
          className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl transition-colors cursor-pointer min-w-[60px] ${
            activeTab === 'home'
              ? 'text-[#1B365D] font-bold'
              : 'text-[#6F8796] hover:text-[#1B365D] font-medium'
          }`}
          title={isHost ? 'Host Dashboard' : 'Home'}
        >
          <div className={`p-1.5 rounded-lg transition-colors ${
            activeTab === 'home' ? 'bg-[#1B365D] text-white' : 'hover:bg-[#EAF2F8]'
          }`}>
            <Home className="w-4 h-4" />
          </div>
          <span className="text-[11px] leading-none whitespace-nowrap">
            {isHost ? 'Dashboard' : 'Home'}
          </span>
        </button>

        {/* Secondary Tab: My Listings for Host, Explore for Renter/Guest */}
        <button
          type="button"
          onClick={() => onTabChange('library')}
          className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl transition-colors cursor-pointer min-w-[60px] ${
            activeTab === 'library'
              ? 'text-[#1B365D] font-bold'
              : 'text-[#6F8796] hover:text-[#1B365D] font-medium'
          }`}
          title={isHost ? 'My Listings' : 'Explore Listings'}
        >
          <div className={`p-1.5 rounded-lg transition-colors ${
            activeTab === 'library' ? 'bg-[#1B365D] text-white' : 'hover:bg-[#EAF2F8]'
          }`}>
            {isHost ? <Building className="w-4 h-4" /> : <Compass className="w-4 h-4" />}
          </div>
          <span className="text-[11px] leading-none whitespace-nowrap">
            {isHost ? 'My Listings' : 'Explore'}
          </span>
        </button>

        {/* Saved Tab: Renters & Guests only */}
        {!isHost && (
          <button
            type="button"
            onClick={() => onTabChange('saved')}
            className={`relative flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl transition-colors cursor-pointer min-w-[60px] ${
              activeTab === 'saved'
                ? 'text-rose-700 font-bold'
                : 'text-[#6F8796] hover:text-[#1B365D] font-medium'
            }`}
          >
            <div className={`p-1.5 rounded-lg transition-colors ${
              activeTab === 'saved' ? 'bg-rose-50 text-rose-700' : 'hover:bg-[#EAF2F8]'
            }`}>
              <Heart className={`w-4 h-4 ${activeTab === 'saved' ? 'fill-current' : ''}`} />
            </div>
            <span className="text-[11px] leading-none whitespace-nowrap">Saved</span>
            {savedCount > 0 && (
              <span className="absolute top-0.5 right-2 min-w-[16px] h-4 px-1 bg-rose-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center tabular-nums">
                {savedCount}
              </span>
            )}
          </button>
        )}

        {/* Messages Tab: Signed-in Renters only */}
        {isRenter && (
          <button
            type="button"
            onClick={() => onTabChange('messages')}
            className={`relative flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl transition-colors cursor-pointer min-w-[60px] ${
              activeTab === 'messages'
                ? 'text-[#1B365D] font-bold'
                : 'text-[#6F8796] hover:text-[#1B365D] font-medium'
            }`}
            title="Messages"
          >
            <div className={`p-1.5 rounded-lg transition-colors ${
              activeTab === 'messages' ? 'bg-[#1B365D] text-white' : 'hover:bg-[#EAF2F8]'
            }`}>
              <MessageSquare className="w-4 h-4" />
            </div>
            <span className="text-[11px] leading-none whitespace-nowrap">Messages</span>
            {unreadMessagesCount > 0 && (
              <span className="absolute top-0.5 right-2 min-w-[16px] h-4 px-1 bg-[#4682B4] text-white text-[9px] font-bold rounded-full flex items-center justify-center tabular-nums">
                {unreadMessagesCount}
              </span>
            )}
          </button>
        )}

        {/* Profile Tab */}
        {userRole !== 'guest' && (
          <button
            type="button"
            onClick={() => onTabChange('profile')}
            className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl transition-colors cursor-pointer min-w-[60px] ${
              activeTab === 'profile'
                ? 'text-[#1B365D] font-bold'
                : 'text-[#6F8796] hover:text-[#1B365D] font-medium'
            }`}
            title={isHost ? 'Host Profile' : 'Profile'}
          >
            <div className={`p-1.5 rounded-lg transition-colors ${
              activeTab === 'profile' ? 'bg-[#1B365D] text-white' : 'hover:bg-[#EAF2F8]'
            }`}>
              <User className="w-4 h-4" />
            </div>
            <span className="text-[11px] leading-none whitespace-nowrap">Profile</span>
          </button>
        )}
      </div>
    </nav>
  );
};
