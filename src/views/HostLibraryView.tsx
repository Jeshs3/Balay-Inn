import React, { useState } from 'react';
import { 
  Building, Plus, Bed, ShieldCheck, Clock, CheckCircle2, 
  AlertCircle, Eye, Edit3, MapPin, Search, ChevronRight,
  Trash2, Loader2 
} from 'lucide-react';
import { BoardingHouseListing, UserProfile } from '../types';
import { storageService } from '../services/storage';
import { PROPERTY_TYPES, normalizePropertyType, matchesPropertyTypeFilter } from '../utils/propertyTypes';

interface Props {
  currentUser: UserProfile;
  hostListings: BoardingHouseListing[];
  onRefresh: () => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
  onOpenCreateWizard: () => void;
  onEditListing?: (listing: BoardingHouseListing) => void;
}

export const HostLibraryView: React.FC<Props> = ({
  currentUser,
  hostListings,
  onRefresh,
  onSelectListing,
  onOpenCreateWizard,
  onEditListing,
}) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedPropertyType, setSelectedPropertyType] = useState<string>('all');
  const [editingRoom, setEditingRoom] = useState<{
    listingId: string;
    roomId: string;
    roomName: string;
    currentAvailable: number;
    totalBeds: number;
  } | null>(null);
  const [newBedCount, setNewBedCount] = useState<number>(0);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

  // Delete Property State
  const [listingToDelete, setListingToDelete] = useState<BoardingHouseListing | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Compute live aggregates across host listings
  const totalProperties = hostListings.length;
  const totalRooms = hostListings.reduce((acc, l) => acc + (l.rooms?.length || 0), 0);
  const totalAvailableBeds = hostListings.reduce((acc, l) => acc + (l.totalAvailableBeds || 0), 0);

  const filteredListings = hostListings.filter(l => {
    if (!matchesPropertyTypeFilter(l.propertyType, selectedPropertyType)) return false;
    const q = searchFilter.toLowerCase();
    return (
      l.title.toLowerCase().includes(q) ||
      l.barangay.toLowerCase().includes(q) ||
      l.city.toLowerCase().includes(q) ||
      (l.propertyType || '').toLowerCase().includes(q)
    );
  });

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
      setErrorFeedback(err.message || 'Failed to update bed count');
      setTimeout(() => setErrorFeedback(null), 4500);
    }
  };

  const handleConfirmDelete = async () => {
    if (!listingToDelete) return;
    setIsDeleting(true);
    try {
      await storageService.deleteListing(listingToDelete.id, currentUser);
      setStatusFeedback(`Successfully deleted "${listingToDelete.title}". All room and bed data removed.`);
      setListingToDelete(null);
      setTimeout(() => setStatusFeedback(null), 3500);
      onRefresh();
    } catch (err: any) {
      setErrorFeedback(err.message || 'Failed to delete property');
      setTimeout(() => setErrorFeedback(null), 4500);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5 pb-12 pt-1">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-3xl border border-[#CFDEEA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-50 text-blue-700 rounded-xl">
              <Building className="w-5 h-5" />
            </span>
            <h1 className="font-extrabold text-xl text-[#1B365D]">Host Library</h1>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
              Added by Host
            </span>
          </div>
          <p className="text-xs text-[#4A6B82] mt-1">
            Boarding houses, apartments, condominiums, studios, and townhouses under your host account.
          </p>
        </div>

        <button
          onClick={onOpenCreateWizard}
          className="py-2.5 px-4 bg-[#1B365D] hover:bg-[#132846] text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-colors shrink-0 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#5B9BD5]" />
          <span>Add New Property</span>
        </button>
      </div>

      {statusFeedback && (
        <div className="p-3 bg-[#EAF2F8] border border-[#4682B4] rounded-2xl text-xs text-[#1B365D] font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#4682B4] shrink-0" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {errorFeedback && (
        <div className="p-3 bg-rose-50 border border-rose-300 rounded-2xl text-xs text-rose-800 font-semibold flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorFeedback}</span>
        </div>
      )}

      {/* Aggregate Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 bg-white rounded-2xl border border-[#CFDEEA] shadow-2xs text-center">
          <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Properties Added</span>
          <span className="text-2xl font-black text-[#1B365D]">{totalProperties}</span>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#CFDEEA] shadow-2xs text-center">
          <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Total Rooms</span>
          <span className="text-2xl font-black text-blue-700">{totalRooms}</span>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-[#CFDEEA] shadow-2xs text-center">
          <span className="text-[10px] uppercase font-bold text-[#8C9E92] block">Available Beds</span>
          <span className="text-2xl font-black text-[#4682B4]">{totalAvailableBeds}</span>
        </div>
      </div>

      {/* Property Type Filter & Search if multiple properties */}
      {hostListings.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedPropertyType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedPropertyType === 'all' ? 'bg-white text-[#1B365D] shadow-sm' : 'text-[#4A6B82] hover:text-[#1B365D]'
              }`}
            >
              All Types
            </button>
            {PROPERTY_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedPropertyType(selectedPropertyType === type ? 'all' : type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedPropertyType === type ? 'bg-white text-[#1B365D] shadow-sm' : 'text-[#4A6B82] hover:text-[#1B365D]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#8C9E92] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search your properties by name, type, or barangay..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#CFDEEA] rounded-2xl text-xs focus:outline-none focus:border-[#4682B4]"
            />
          </div>
        </div>
      )}

      {/* Listings List */}
      {filteredListings.length === 0 ? (
        <div className="bg-white p-8 rounded-3xl border border-[#CFDEEA] text-center space-y-3">
          <div className="w-14 h-14 bg-blue-50 text-blue-700 rounded-2xl mx-auto flex items-center justify-center">
            <Building className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-base text-[#1B365D]">
            {hostListings.length === 0 ? 'No Boarding Houses Added Yet' : 'No properties match your filter'}
          </h3>
          <p className="text-xs text-[#4A6B82] max-w-md mx-auto">
            {hostListings.length === 0
              ? 'Add your boarding house to manage room vacancies, update live available beds, and receive tenant inquiries.'
              : 'Try searching with a different term.'}
          </p>
          {hostListings.length === 0 && (
            <button
              onClick={onOpenCreateWizard}
              className="py-2.5 px-5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-2xl font-bold text-xs inline-flex items-center gap-2 shadow-md transition-colors"
            >
              <Plus className="w-4 h-4 text-[#5B9BD5]" />
              Add Your First Boarding House
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredListings.map((listing) => (
            <div
              key={listing.id}
              className="bg-white rounded-3xl border border-[#CFDEEA] p-4 sm:p-5 shadow-xs space-y-4 hover:border-blue-400 transition-all"
            >
              {/* Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <img
                    src={listing.photos[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=300&q=80'}
                    alt={listing.title}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[#CFDEEA] shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base text-[#1B365D]">{listing.title}</h3>
                      <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                        listing.status === 'approved'
                          ? 'bg-[#EAF2F8] text-[#4682B4] border border-[#4682B4]'
                          : (listing.status === 'unverified' || listing.status === 'pending_verification')
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : listing.status === 'draft'
                          ? 'bg-gray-100 text-gray-700 border border-gray-300'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {listing.status === 'approved' 
                          ? '✓ Verified & Live' 
                          : (listing.status === 'unverified' || listing.status === 'pending_verification')
                          ? 'Unverified (Pending Approval)'
                          : listing.status.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-[11px] font-medium text-[#4A6B82] mt-0.5">
                      {normalizePropertyType(listing.propertyType)}
                    </p>

                    <p className="text-xs text-[#4A6B82] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
                      <span>{listing.barangay}, {listing.city} ({listing.nearbyLandmark})</span>
                    </p>

                    <p className="text-xs font-semibold text-[#1B365D] mt-1 tabular-nums">
                      ₱{listing.minMonthlyRent.toLocaleString()} - ₱{listing.maxMonthlyRent.toLocaleString()} / mo
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-start flex-wrap">
                  {onEditListing && (
                    <button
                      onClick={() => onEditListing(listing)}
                      className="py-1.5 px-3 bg-[#EAF2F8] hover:bg-[#D5E5F2] text-[#1B365D] border border-[#4682B4] rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      title="Update property details, room configurations, pricing, utilities, and rules"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#4682B4]" />
                      <span>Update Details</span>
                    </button>
                  )}

                  <button
                    onClick={() => onSelectListing(listing)}
                    className="py-1.5 px-3 bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#4682B4]" />
                    <span>Preview</span>
                  </button>

                  <button
                    onClick={() => setListingToDelete(listing)}
                    className="py-1.5 px-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                    title="Permanently delete this property"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Rooms & Bed Capacity Breakdown */}
              <div className="pt-3 border-t border-[#EAF2F8] space-y-2">
                <span className="text-[11px] font-bold text-[#8C9E92] uppercase block">
                  Rooms &amp; Live Bed Vacancies ({listing.rooms.length} Room Types)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {listing.rooms.map((room) => (
                    <div
                      key={room.id}
                      className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#EAF2F8] flex items-center justify-between gap-2"
                    >
                      <div>
                        <h4 className="font-bold text-xs text-[#1B365D]">{room.name}</h4>
                        <div className="flex items-center gap-2 text-[11px] text-[#4A6B82] mt-0.5">
                          <span>₱{room.monthlyRent.toLocaleString()}/mo</span>
                          <span>•</span>
                          <span className={room.availableBeds > 0 ? 'text-[#4682B4] font-bold' : 'text-red-600 font-bold'}>
                            {room.availableBeds} of {room.totalBeds} beds available
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenBedEditor(listing, room.id)}
                        className="py-1 px-2.5 bg-white hover:bg-blue-50 border border-[#CFDEEA] text-blue-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1 shrink-0"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 shadow-2xl border border-[#CFDEEA] space-y-4 my-auto">
            <div>
              <h3 className="font-extrabold text-base text-[#1B365D]">Update Available Beds</h3>
              <p className="text-xs text-[#4A6B82] mt-0.5">{editingRoom.roomName}</p>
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
              <span className="text-3xl font-black text-[#1B365D] w-12 text-center">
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

            <div className="flex items-center gap-2 pt-2 border-t border-[#EAF2F8]">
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
                className="flex-1 py-2 px-3 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              >
                Save Beds
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Property Confirmation Modal */}
      {listingToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl border border-red-200 space-y-4 my-auto">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-lg text-[#1B365D]">Delete Property?</h3>
              <p className="text-xs text-[#4A6B82]">
                Are you sure you want to permanently delete <strong className="text-[#1B365D]">"{listingToDelete.title}"</strong>?
              </p>
            </div>

            <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] text-xs space-y-1.5 text-[#4A6B82]">
              <div className="flex justify-between">
                <span>Location:</span>
                <span className="font-semibold text-[#1B365D]">{listingToDelete.barangay}, {listingToDelete.city}</span>
              </div>
              <div className="flex justify-between">
                <span>Room Types:</span>
                <span className="font-semibold text-[#1B365D]">{listingToDelete.rooms.length} rooms</span>
              </div>
              <div className="flex justify-between">
                <span>Live Vacant Beds:</span>
                <span className="font-semibold text-[#4682B4]">{listingToDelete.totalAvailableBeds} of {listingToDelete.totalCapacity} beds</span>
              </div>
              <p className="text-[11px] text-red-600 font-medium pt-1 border-t border-[#EAF2F8]">
                ⚠️ Warning: This will permanently remove this boarding house, room types, and photos from the system.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setListingToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
