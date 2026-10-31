import { supabase } from '../lib/supabaseClient';
import { BoardingHouseListing, FilterOptions, ListingStatus, RoomType, PrivateVerificationData } from '../types';
import { 
  mapListingFromSupabase, 
  mapListingToSupabase, 
  mapRoomFromSupabase, 
  mapRoomToSupabase, 
  mapPrivateVerificationFromSupabase 
} from './mappers';
import { calculateDistanceKm } from '../utils/distance';

export interface ListingFetchOptions {
  filters?: Partial<FilterOptions>;
  userCoords?: { lat: number; lng: number };
}

/**
 * Fetch approved public listings.
 * Enforces rule: status = 'approved' AND is_illustrative_demo = false.
 */
export async function getApprovedListings(options?: ListingFetchOptions): Promise<BoardingHouseListing[]> {
  const filters = options?.filters;
  const userCoords = options?.userCoords;

  try {
    // Try joined query first
    let query = supabase
      .from('boarding_house_listings')
      .select('*, room_types(*), listing_photos(*)')
      .eq('status', 'approved')
      .eq('is_illustrative_demo', false);

    if (filters?.barangay && filters.barangay !== 'All' && filters.barangay.trim()) {
      query = query.ilike('barangay', `%${filters.barangay.trim()}%`);
    }

    if (filters?.maxPrice && filters.maxPrice > 0) {
      query = query.lte('min_monthly_rent', filters.maxPrice);
    }

    if (filters?.minAvailableBeds && filters.minAvailableBeds > 0) {
      query = query.gte('total_available_beds', filters.minAvailableBeds);
    }

    const { data, error } = await query;

    if (error) {
      console.warn('Primary joined listing query error, trying standard select:', error.message);
      // Fallback query without relations if foreign keys are not yet established
      const fallbackQuery = supabase
        .from('boarding_house_listings')
        .select('*')
        .eq('status', 'approved')
        .eq('is_illustrative_demo', false);

      const { data: fallbackData, error: fallbackError } = await fallbackQuery;
      if (fallbackError) {
        console.error('Error fetching approved listings:', fallbackError);
        return [];
      }
      return processRawListings(fallbackData || [], filters, userCoords);
    }

    return processRawListings(data || [], filters, userCoords);
  } catch (err) {
    console.error('Failed to get approved listings:', err);
    return [];
  }
}

/**
 * Helper to map and apply client-side text and distance sorting/filtering
 */
function processRawListings(
  rows: any[], 
  filters?: Partial<FilterOptions>, 
  userCoords?: { lat: number; lng: number }
): BoardingHouseListing[] {
  let listings = rows.map(row => {
    const rawRooms = Array.isArray(row.room_types) ? row.room_types : (Array.isArray(row.rooms) ? row.rooms : []);
    const rooms = rawRooms.map(mapRoomFromSupabase);

    const rawPhotos = Array.isArray(row.listing_photos) 
      ? row.listing_photos.map((p: any) => p.photo_url || p.url)
      : (Array.isArray(row.photos) ? row.photos : []);

    return mapListingFromSupabase(row, rooms, rawPhotos);
  });

  // Client-side text search if provided
  if (filters?.searchQuery && filters.searchQuery.trim()) {
    const q = filters.searchQuery.toLowerCase().trim();
    listings = listings.filter(l => 
      l.title.toLowerCase().includes(q) ||
      l.barangay.toLowerCase().includes(q) ||
      l.nearbyLandmark.toLowerCase().includes(q) ||
      l.shortDescription.toLowerCase().includes(q) ||
      l.fullDescription.toLowerCase().includes(q)
    );
  }

  // Gender rule filter
  if (filters?.genderRule && filters.genderRule !== 'all') {
    listings = listings.filter(l => 
      l.rooms.some(r => r.genderRule === filters.genderRule || r.genderRule === 'all')
    );
  }

  // Amenities filter
  if (filters?.amenities && filters.amenities.length > 0) {
    listings = listings.filter(l => 
      filters.amenities!.every(req => 
        l.amenities.some(a => a.toLowerCase().includes(req.toLowerCase()))
      )
    );
  }

  // Distance filter
  if (userCoords && filters?.maxDistanceKm && filters.maxDistanceKm > 0) {
    listings = listings.filter(l => {
      const dist = calculateDistanceKm(userCoords, { lat: l.latitude, lng: l.longitude });
      return dist <= filters.maxDistanceKm!;
    });
  }

  // Sorting
  const sortBy = filters?.sortBy || 'nearest';
  listings.sort((a, b) => {
    if (sortBy === 'lowest_price') {
      return a.minMonthlyRent - b.minMonthlyRent;
    }
    if (sortBy === 'recently_updated') {
      return new Date(b.lastAvailabilityUpdate).getTime() - new Date(a.lastAvailabilityUpdate).getTime();
    }
    if (sortBy === 'highest_available') {
      return b.totalAvailableBeds - a.totalAvailableBeds;
    }
    if (sortBy === 'nearest' && userCoords) {
      const distA = calculateDistanceKm(userCoords, { lat: a.latitude, lng: a.longitude });
      const distB = calculateDistanceKm(userCoords, { lat: b.latitude, lng: b.longitude });
      return distA - distB;
    }
    return 0;
  });

  return listings;
}

/**
 * Fetch one single listing by its ID with full rooms, photos, and private verification if authorized.
 */
export async function getListingById(id: string, viewerRole?: string, viewerId?: string): Promise<BoardingHouseListing | null> {
  try {
    const { data, error } = await supabase
      .from('boarding_house_listings')
      .select('*, room_types(*), listing_photos(*)')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      // Fallback single query
      const { data: fbData, error: fbError } = await supabase
        .from('boarding_house_listings')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (fbError || !fbData) return null;

      // Query rooms and photos separately
      const { data: roomsData } = await supabase.from('room_types').select('*').eq('listing_id', id);
      const { data: photosData } = await supabase.from('listing_photos').select('*').eq('listing_id', id);

      const rooms = (roomsData || []).map(mapRoomFromSupabase);
      const photos = (photosData || []).map((p: any) => p.photo_url || p.url);

      let privateVerification: PrivateVerificationData | undefined = undefined;
      if (viewerRole === 'admin' || (viewerRole === 'host' && viewerId === fbData.host_id)) {
        const { data: pv } = await supabase
          .from('private_verification_data')
          .select('*')
          .eq('listing_id', id)
          .maybeSingle();
        if (pv) privateVerification = mapPrivateVerificationFromSupabase(pv);
      }

      return mapListingFromSupabase(fbData, rooms, photos, privateVerification);
    }

    const rooms = Array.isArray(data.room_types) ? data.room_types.map(mapRoomFromSupabase) : [];
    const photos = Array.isArray(data.listing_photos) ? data.listing_photos.map((p: any) => p.photo_url || p.url) : [];

    let privateVerification: PrivateVerificationData | undefined = undefined;
    if (viewerRole === 'admin' || (viewerRole === 'host' && viewerId === data.host_id)) {
      const { data: pv } = await supabase
        .from('private_verification_data')
        .select('*')
        .eq('listing_id', id)
        .maybeSingle();
      if (pv) privateVerification = mapPrivateVerificationFromSupabase(pv);
    }

    return mapListingFromSupabase(data, rooms, photos, privateVerification);
  } catch (err) {
    console.error('getListingById error:', err);
    return null;
  }
}

/**
 * Fetch all listings belonging to a specific host (any status: draft, pending, approved, etc.)
 */
export async function getHostListings(hostId: string): Promise<BoardingHouseListing[]> {
  try {
    const { data, error } = await supabase
      .from('boarding_house_listings')
      .select('*, room_types(*), listing_photos(*)')
      .eq('host_id', hostId)
      .order('created_at', { ascending: false });

    if (error) {
      const { data: fbData, error: fbErr } = await supabase
        .from('boarding_house_listings')
        .select('*')
        .eq('host_id', hostId)
        .order('created_at', { ascending: false });

      if (fbErr || !fbData) return [];
      return fbData.map(r => mapListingFromSupabase(r));
    }

    return (data || []).map(row => {
      const rooms = (row.room_types || []).map(mapRoomFromSupabase);
      const photos = (row.listing_photos || []).map((p: any) => p.photo_url || p.url);
      return mapListingFromSupabase(row, rooms, photos);
    });
  } catch (err) {
    console.error('getHostListings error:', err);
    return [];
  }
}

/**
 * Admin view: Fetch all listings regardless of status
 */
export async function getAdminListings(): Promise<BoardingHouseListing[]> {
  try {
    const { data, error } = await supabase
      .from('boarding_house_listings')
      .select('*, room_types(*), listing_photos(*)')
      .order('created_at', { ascending: false });

    if (error || !data) {
      const { data: fbData } = await supabase.from('boarding_house_listings').select('*').order('created_at', { ascending: false });
      return (fbData || []).map(r => mapListingFromSupabase(r));
    }

    return data.map(row => {
      const rooms = (row.room_types || []).map(mapRoomFromSupabase);
      const photos = (row.listing_photos || []).map((p: any) => p.photo_url || p.url);
      return mapListingFromSupabase(row, rooms, photos);
    });
  } catch (err) {
    console.error('getAdminListings error:', err);
    return [];
  }
}

/**
 * Create a new boarding house listing in Supabase
 */
export async function createListing(payload: {
  listing: Partial<BoardingHouseListing>;
  rooms?: Partial<RoomType>[];
  photos?: string[];
  privateVerification?: Partial<PrivateVerificationData>;
}): Promise<BoardingHouseListing> {
  const listingData = mapListingToSupabase({
    ...payload.listing,
    status: payload.listing.status || 'unverified',
    isIllustrativeDemo: false,
  });

  // Insert listing
  let { data: insertedListing, error: listingError } = await supabase
    .from('boarding_house_listings')
    .insert(listingData)
    .select()
    .single();

  if (listingError && (listingError.message.includes('check constraint') || listingError.message.includes('status'))) {
    listingData.status = 'pending_verification';
    const retry = await supabase.from('boarding_house_listings').insert(listingData).select().single();
    insertedListing = retry.data;
    listingError = retry.error;
  }

  if (listingError || !insertedListing) {
    console.error('Failed to create listing in Supabase:', listingError);
    throw new Error(listingError?.message || 'Failed to create listing');
  }

  const listingId = insertedListing.id;
  const createdRooms: RoomType[] = [];

  // Insert rooms if provided
  if (payload.rooms && payload.rooms.length > 0) {
    const roomsToInsert = payload.rooms.map(r => mapRoomToSupabase(r, listingId));
    const { data: insertedRooms, error: roomsError } = await supabase
      .from('room_types')
      .insert(roomsToInsert)
      .select();

    if (roomsError) {
      console.warn('Failed to insert rooms:', roomsError);
    } else if (insertedRooms) {
      createdRooms.push(...insertedRooms.map(mapRoomFromSupabase));
    }
  }

  // Insert photos if provided
  const createdPhotos: string[] = [];
  if (payload.photos && payload.photos.length > 0) {
    const photosToInsert = payload.photos.map((url, idx) => ({
      listing_id: listingId,
      photo_url: url,
      is_cover: idx === 0,
    }));
    await supabase.from('listing_photos').insert(photosToInsert);
    createdPhotos.push(...payload.photos);
  }

  // Insert private verification data if provided
  if (payload.privateVerification) {
    const pv = payload.privateVerification;
    await supabase.from('private_verification_data').insert({
      listing_id: listingId,
      exact_address: pv.exactAddress,
      host_full_name: pv.hostFullName,
      host_phone: pv.hostPhone,
      id_document_name: pv.idDocumentName,
      id_document_type: pv.idDocumentType,
      authorization_doc_name: pv.authorizationDocName,
      is_owner: pv.isOwner,
      manager_authorization_proof: pv.managerAuthorizationProof,
      recent_property_photo_name: pv.recentPropertyPhotoName,
      notes_to_admin: pv.notesToAdmin,
    });
  }

  return mapListingFromSupabase(insertedListing, createdRooms, createdPhotos);
}

/**
 * Update an existing listing
 */
export async function updateListing(
  id: string, 
  payload: {
    listing: Partial<BoardingHouseListing>;
    rooms?: Partial<RoomType>[];
    photos?: string[];
  }
): Promise<BoardingHouseListing> {
  const listingData = mapListingToSupabase(payload.listing);

  const { data: updatedListing, error } = await supabase
    .from('boarding_house_listings')
    .update(listingData)
    .eq('id', id)
    .select()
    .single();

  if (error || !updatedListing) {
    throw new Error(error?.message || 'Failed to update listing');
  }

  // Update room types if provided
  if (payload.rooms && payload.rooms.length > 0) {
    // Delete existing rooms and insert fresh
    await supabase.from('room_types').delete().eq('listing_id', id);
    const roomsToInsert = payload.rooms.map(r => mapRoomToSupabase(r, id));
    await supabase.from('room_types').insert(roomsToInsert);
  }

  // Update photos if provided
  if (payload.photos) {
    await supabase.from('listing_photos').delete().eq('listing_id', id);
    if (payload.photos.length > 0) {
      const photosToInsert = payload.photos.map((url, idx) => ({
        listing_id: id,
        photo_url: url,
        is_cover: idx === 0,
      }));
      await supabase.from('listing_photos').insert(photosToInsert);
    }
  }

  const refreshed = await getListingById(id);
  if (!refreshed) throw new Error('Failed to retrieve refreshed listing');
  return refreshed;
}

/**
 * Permanently delete a listing and all associated child relations
 */
export async function deleteListing(id: string): Promise<void> {
  // Delete related child rows first
  try {
    await supabase.from('room_types').delete().eq('listing_id', id);
  } catch (e) {
    console.warn('Delete room_types notice:', e);
  }
  try {
    await supabase.from('listing_photos').delete().eq('listing_id', id);
  } catch (e) {
    console.warn('Delete listing_photos notice:', e);
  }
  try {
    await supabase.from('private_verification_data').delete().eq('listing_id', id);
  } catch (e) {
    console.warn('Delete private_verification_data notice:', e);
  }
  try {
    await supabase.from('saved_listings').delete().eq('listing_id', id);
  } catch (e) {
    console.warn('Delete saved_listings notice:', e);
  }
  try {
    await supabase.from('inquiries').delete().eq('listing_id', id);
  } catch (e) {
    console.warn('Delete inquiries notice:', e);
  }
  try {
    await supabase.from('listing_reports').delete().eq('listing_id', id);
  } catch (e) {
    console.warn('Delete listing_reports notice:', e);
  }

  // Delete primary listing row from boarding_house_listings
  const { error } = await supabase.from('boarding_house_listings').delete().eq('id', id);
  if (error) {
    // Try fallback table names in case schema uses alternate naming
    const fallbackTables = ['properties', 'listings', 'boardinghouses'];
    for (const tbl of fallbackTables) {
      const res = await supabase.from(tbl).delete().eq('id', id);
      if (!res.error) return;
    }
    throw new Error(error.message || 'Failed to delete listing from database');
  }
}

/**
 * Submit listing for admin verification
 */
export async function submitListingForVerification(id: string): Promise<void> {
  let { error } = await supabase
    .from('boarding_house_listings')
    .update({ 
      status: 'unverified',
      updated_at: new Date().toISOString()
    })
    .eq('id', id);

  if (error && (error.message.includes('check constraint') || error.message.includes('status'))) {
    const retry = await supabase
      .from('boarding_house_listings')
      .update({ 
        status: 'pending_verification',
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    error = retry.error;
  }

  if (error) {
    throw new Error(`Failed to submit listing for verification: ${error.message}`);
  }
}

/**
 * Admin change status (approve, suspend, archive, needs_changes)
 */
export async function adminUpdateListingStatus(
  id: string, 
  status: ListingStatus, 
  note?: string,
  verifications?: any
): Promise<void> {
  const updatePayload: any = {
    status,
    updated_at: new Date().toISOString()
  };
  if (note !== undefined) updatePayload.admin_change_request_note = note;
  if (verifications !== undefined) updatePayload.verifications = verifications;

  const { error } = await supabase
    .from('boarding_house_listings')
    .update(updatePayload)
    .eq('id', id);

  if (error) {
    throw new Error(`Failed to update listing status: ${error.message}`);
  }
}

/**
 * Get all listings saved by a renter
 */
export async function getSavedListings(renterId: string): Promise<BoardingHouseListing[]> {
  try {
    const { data: savedRows, error: savedError } = await supabase
      .from('saved_listings')
      .select('listing_id')
      .eq('renter_id', renterId);

    if (savedError || !savedRows || savedRows.length === 0) {
      return [];
    }

    const ids = savedRows.map(s => s.listing_id);

    const { data, error } = await supabase
      .from('boarding_house_listings')
      .select('*, room_types(*), listing_photos(*)')
      .in('id', ids);

    if (error || !data) return [];
    return data.map(row => {
      const rooms = (row.room_types || []).map(mapRoomFromSupabase);
      const photos = (row.listing_photos || []).map((p: any) => p.photo_url || p.url);
      return mapListingFromSupabase(row, rooms, photos);
    });
  } catch (err) {
    console.error('getSavedListings error:', err);
    return [];
  }
}
