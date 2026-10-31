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
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/90 backdrop-blur-xl border-t border-slate-200/80 shadow-[0_-4px_24px_-4px_rgba(15,23,42,0.08)]">
      <div className="max-w-md mx-auto px-4 py-2 flex items-center justify-around">
        
        {/* Home Tab */}
        <button
          onClick={() => onTabChange('home')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all cursor-pointer ${
            activeTab === 'home'
              ? 'text-slate-900 font-bold'
              : 'text-slate-400 hover:text-slate-600 font-medium'
          }`}
          title={isHost ? 'Host Page' : 'Search Home'}
        >
          <div className={`p-1.5 rounded-xl transition-all ${
            activeTab === 'home'
              ? (isHost ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-900 text-white shadow-xs')
              : 'hover:bg-slate-100'
          }`}>
            <Home className="w-4 h-4" />
          </div>
          <span className="text-[11px] leading-none tracking-tight font-poppins">Home</span>
        </button>

        {/* Library Tab: For Host it's added listings, for Renter/Guest it's directory */}
        <button
          onClick={() => onTabChange('library')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all cursor-pointer ${
            activeTab === 'library'
              ? 'text-slate-900 font-bold'
              : 'text-slate-400 hover:text-slate-600 font-medium'
          }`}
          title={isHost ? 'Added by Host' : 'Explore Library'}
        >
          <div className={`p-1.5 rounded-xl transition-all ${
            activeTab === 'library'
              ? (isHost ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-900 text-white shadow-xs')
              : 'hover:bg-slate-100'
          }`}>
            {isHost ? <Building className="w-4 h-4" /> : <Compass className="w-4 h-4" />}
          </div>
          <span className="text-[11px] leading-none tracking-tight font-poppins">Library</span>
        </button>

        {/* Saved Tab: ONLY for Renters & Guests */}
        {!isHost && (
          <button
            onClick={() => onTabChange('saved')}
            className={`relative flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'saved'
                ? 'text-rose-600 font-bold'
                : 'text-slate-400 hover:text-slate-600 font-medium'
            }`}
          >
            <div className={`p-1.5 rounded-xl transition-all ${
              activeTab === 'saved' ? 'bg-rose-50 text-rose-600' : 'hover:bg-slate-100'
            }`}>
              <Heart className={`w-4 h-4 ${activeTab === 'saved' ? 'fill-current' : ''}`} />
            </div>
            <span className="text-[11px] leading-none tracking-tight font-poppins">Saved</span>
            {savedCount > 0 && (
              <span className="absolute top-0 right-2 min-w-4 h-4 px-1 bg-rose-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-xs">
                {savedCount}
              </span>
            )}
          </button>
        )}

        {/* Profile Tab */}
        {userRole !== 'guest' && (
          <button
            onClick={() => onTabChange('profile')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'profile'
                ? 'text-slate-900 font-bold'
                : 'text-slate-400 hover:text-slate-600 font-medium'
            }`}
            title={isHost ? 'Host Profile' : 'Profile'}
          >
            <div className={`p-1.5 rounded-xl transition-all ${
              activeTab === 'profile'
                ? (isHost ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-900 text-white shadow-xs')
                : 'hover:bg-slate-100'
            }`}>
              <User className="w-4 h-4" />
            </div>
            <span className="text-[11px] leading-none tracking-tight font-poppins">Profile</span>
          </button>
        )}
      </div>
    </nav>
  );
};
