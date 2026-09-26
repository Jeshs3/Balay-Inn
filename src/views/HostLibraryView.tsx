import React, { useState } from 'react';
import { 
  Building, Plus, Bed, ShieldCheck, Clock, CheckCircle2, 
  AlertCircle, Eye, Edit3, MapPin, Search, ChevronRight 
} from 'lucide-react';
import { BoardingHouseListing, UserProfile } from '../types';
import { storageService } from '../services/storage';

interface Props {
  currentUser: UserProfile;
  hostListings: BoardingHouseListing[];
  onRefresh: () => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onOpenCreateWizard: () => void;
}

export const HostLibraryView: React.FC<Props> = ({
  currentUser,
  hostListings,
  onRefresh,
  onSelectListing,
  onOpenCreateWizard,
}) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [editingRoom, setEditingRoom] = useState<{
    listingId: string;
    roomId: string;
    roomName: string;
    currentAvailable: number;
    totalBeds: number;
  } | null>(null);
  const [newBedCount, setNewBedCount] = useState<number>(0);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Compute live aggregates across host listings
  const totalProperties = hostListings.length;
  const totalRooms = hostListings.reduce((acc, l) => acc + (l.rooms?.length || 0), 0);
  const totalAvailableBeds = hostListings.reduce((acc, l) => acc + (l.totalAvailableBeds || 0), 0);

  const filteredListings = hostListings.filter(l => 
    l.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
    l.barangay.toLowerCase().includes(searchFilter.toLowerCase()) ||
    l.city.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const handleOpenBedEditor = (listing: BoardingHouseListing, roomId: string) => {
    const room = listing.rooms.find(r => r.id === roomId);
    if (!room) return;
    setEditingRoom({
      listingId: listing.id,
      roomId: room.id,
      roomName: room.name,
      currentAvailable: room.availableBeds,
      totalBeds: room.totalBeds,
    });
    setNewBedCount(room.availableBeds);
  };

  const handleSaveBedCount = () => {
    if (!editingRoom) return;
    try {
      storageService.updateAvailableBeds(
        editingRoom.listingId,
        editingRoom.roomId,
        newBedCount,
        currentUser
      );
      setStatusFeedback(`Updated bed vacancy for ${editingRoom.roomName}`);
      setEditingRoom(null);
      setTimeout(() => setStatusFeedback(null), 3000);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to update bed count');
    }
  };

  return (
    <div className="space-y-5 pb-12 pt-1">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-3xl border border-[#D2E3D8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-50 text-blue-700 rounded-xl">
              <Building className="w-5 h-5" />
            </span>
            <h1 className="font-extrabold text-xl text-[#143823]">Host Library</h1>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
              Added by Host
            </span>
          </div>
          <p className="text-xs text-[#4D6655] mt-1">
            Boarding houses and rooms registered under your host account.
          </p>
        </div>

        <button
          onClick={onOpenCreateWizard}
          className="py-2.5 px-4 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 text-[#22C55E]" />
          <span>Add New Boarding House</span>
        </button>
      </div>

      {statusFeedback && (
        <div className="p-3 bg-[#E8F0EC] border border-[#15803D] rounded-2xl text-xs text-[#143823] font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {/* Aggregate Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 bg-white rounded-2xl border border-[#D2E3D8] shadow-2xs text-center">
          <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Properties Added</span>
          <span className="text-2xl font-black text-[#143823]">{totalProperties}</span>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#D2E3D8] shadow-2xs text-center">
          <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Total Rooms</span>
          <span className="text-2xl font-black text-blue-700">{totalRooms}</span>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#D2E3D8] shadow-2xs text-center">
          <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Available Beds</span>
          <span className="text-2xl font-black text-[#15803D]">{totalAvailableBeds}</span>
        </div>
      </div>

      {/* Filter / Search if multiple properties */}
      {hostListings.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#8C9E92] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search your added boarding houses by name or barangay..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#D2E3D8] rounded-2xl text-xs focus:outline-none focus:border-[#15803D]"
          />
        </div>
      )}

      {/* Listings List */}
      {filteredListings.length === 0 ? (
        <div className="bg-white p-8 rounded-3xl border border-[#D2E3D8] text-center space-y-3">
          <div className="w-14 h-14 bg-blue-50 text-blue-700 rounded-2xl mx-auto flex items-center justify-center">
            <Building className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-base text-[#143823]">
            {hostListings.length === 0 ? 'No Boarding Houses Added Yet' : 'No properties match your filter'}
          </h3>
          <p className="text-xs text-[#4D6655] max-w-md mx-auto">
            {hostListings.length === 0
              ? 'Add your boarding house to manage room vacancies, update live available beds, and receive tenant inquiries.'
              : 'Try searching with a different term.'}
          </p>
          {hostListings.length === 0 && (
            <button
              onClick={onOpenCreateWizard}
              className="py-2.5 px-5 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs inline-flex items-center gap-2 shadow-md transition-colors"
            >
              <Plus className="w-4 h-4 text-[#22C55E]" />
              Add Your First Boarding House
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredListings.map((listing) => (
            <div
              key={listing.id}
              className="bg-white rounded-3xl border border-[#D2E3D8] p-4 sm:p-5 shadow-xs space-y-4 hover:border-blue-400 transition-all"
            >
              {/* Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <img
                    src={listing.photos[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=300&q=80'}
                    alt={listing.title}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[#D2E3D8] shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base text-[#143823]">{listing.title}</h3>
                      <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                        listing.status === 'approved'
                          ? 'bg-[#E8F0EC] text-[#15803D] border border-[#15803D]'
                          : listing.status === 'pending_verification'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : listing.status === 'draft'
                          ? 'bg-gray-100 text-gray-700 border border-gray-300'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {listing.status === 'approved' ? '✓ Verified & Live' : listing.status.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-[#4D6655] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      <span>{listing.barangay}, {listing.city} ({listing.nearbyLandmark})</span>
                    </p>

                    <p className="text-xs font-semibold text-[#143823] mt-1">
                      ₱{listing.minMonthlyRent.toLocaleString()} - ₱{listing.maxMonthlyRent.toLocaleString()} / mo
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-start">
                  <button
                    onClick={() => onSelectListing(listing)}
                    className="py-1.5 px-3 bg-[#FAF9F5] hover:bg-[#E8F0EC] text-[#143823] border border-[#D2E3D8] rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Preview</span>
                  </button>
                </div>
              </div>

              {/* Rooms & Bed Capacity Breakdown */}
              <div className="pt-3 border-t border-[#E8F0EC] space-y-2">
                <span className="text-[11px] font-bold text-[#8C9E92] uppercase block">
                  Rooms &amp; Live Bed Vacancies ({listing.rooms.length} Room Types)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {listing.rooms.map((room) => (
                    <div
                      key={room.id}
                      className="p-3 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC] flex items-center justify-between gap-2"
                    >
                      <div>
                        <h4 className="font-bold text-xs text-[#143823]">{room.name}</h4>
                        <div className="flex items-center gap-2 text-[11px] text-[#4D6655] mt-0.5">
                          <span>₱{room.monthlyRent.toLocaleString()}/mo</span>
                          <span>•</span>
                          <span className={room.availableBeds > 0 ? 'text-[#15803D] font-bold' : 'text-red-600 font-bold'}>
                            {room.availableBeds} of {room.totalBeds} beds available
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenBedEditor(listing, room.id)}
                        className="py-1 px-2.5 bg-white hover:bg-blue-50 border border-[#D2E3D8] text-blue-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1 shrink-0"
                        title="Quickly change available beds"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit Beds</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bed Count Quick Editor Modal */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-[#D2E3D8] space-y-4">
            <div>
              <h3 className="font-extrabold text-base text-[#143823]">Update Available Beds</h3>
              <p className="text-xs text-[#4D6655] mt-0.5">{editingRoom.roomName}</p>
              <p className="text-[11px] text-[#8C9E92]">Total room capacity: {editingRoom.totalBeds} beds</p>
            </div>

            <div className="flex items-center justify-center gap-4 py-2">
              <button
                type="button"
                onClick={() => setNewBedCount(Math.max(0, newBedCount - 1))}
                className="w-10 h-10 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-black text-lg flex items-center justify-center"
              >
                -
              </button>
              <span className="text-3xl font-black text-[#143823] w-12 text-center">
                {newBedCount}
              </span>
              <button
                type="button"
                onClick={() => setNewBedCount(Math.min(editingRoom.totalBeds, newBedCount + 1))}
                className="w-10 h-10 rounded-2xl bg-blue-100 hover:bg-blue-200 text-blue-900 font-black text-lg flex items-center justify-center"
              >
                +
              </button>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#E8F0EC]">
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="flex-1 py-2 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBedCount}
                className="flex-1 py-2 px-3 bg-[#143823] hover:bg-[#0D2417] text-white rounded-xl text-xs font-bold shadow-xs"
              >
                Save Beds
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
