import { supabase } from '../lib/supabaseClient';
import {
  BoardingHouseListing,
  FilterOptions,
  ListingStatus,
  RoomType,
  PrivateVerificationData,
} from '../types';
import {
  mapListingFromSupabase,
  mapListingToSupabase,
  mapPrivateVerificationFromSupabase,
  mapRoomToSupabase,
  isValidUuid,
} from './mappers';
import { calculateDistanceKm } from '../utils/distance';
import { matchesPropertyTypeFilter } from '../utils/propertyTypes';

export interface ListingFetchOptions {
  filters?: Partial<FilterOptions>;
  userCoords?: { lat: number; lng: number };
}

/**
 * Fetch approved / active public listings from public.properties.
 * Supports both new uppercase statuses ('ACTIVE') and legacy ('approved').
 */
export async function getApprovedListings(options?: ListingFetchOptions): Promise<BoardingHouseListing[]> {
  const filters = options?.filters;
  const userCoords = options?.userCoords;

  try {
    let query = supabase
      .from('properties')
      .select('*')
      .in('status', ['approved', 'ACTIVE'])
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
      console.error('Error fetching approved properties:', error.message);
      return [];
    }

    return processRawListings(data || [], filters, userCoords);
  } catch (err) {
    console.error('Failed to get approved properties:', err);
    return [];
  }
}

/**
 * Helper to map and apply client-side text, amenity, gender, and distance filtering/sorting.
 */
function processRawListings(
  rows: any[],
  filters?: Partial<FilterOptions>,
  userCoords?: { lat: number; lng: number }
): BoardingHouseListing[] {
  let listings = rows.map((row) => mapListingFromSupabase(row));

  if (filters?.searchQuery && filters.searchQuery.trim()) {
    const q = filters.searchQuery.toLowerCase().trim();
    listings = listings.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.barangay.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.nearbyLandmark.toLowerCase().includes(q) ||
        l.shortDescription.toLowerCase().includes(q) ||
        l.fullDescription.toLowerCase().includes(q)
    );
  }

  if (filters?.propertyType && filters.propertyType !== 'all' && filters.propertyType !== 'All') {
    listings = listings.filter((l) => matchesPropertyTypeFilter(l.propertyType, filters.propertyType));
  }

  if (filters?.genderRule && filters.genderRule !== 'all') {
    listings = listings.filter((l) =>
      l.rooms.some((r) => r.genderRule === filters.genderRule || r.genderRule === 'all')
    );
  }

  if (filters?.amenities && filters.amenities.length > 0) {
    listings = listings.filter((l) =>
      filters.amenities!.every((req) =>
        l.amenities.some((a) => a.toLowerCase().includes(req.toLowerCase()))
      )
    );
  }

  if (userCoords && filters?.maxDistanceKm && filters.maxDistanceKm > 0) {
    listings = listings.filter((l) => {
      const dist = calculateDistanceKm(userCoords, { lat: l.latitude, lng: l.longitude });
      return dist <= filters.maxDistanceKm!;
    });
  }

  const sortBy = filters?.sortBy || 'nearest';
  listings.sort((a, b) => {
    if (sortBy === 'lowest_price') return a.minMonthlyRent - b.minMonthlyRent;
    if (sortBy === 'recently_updated') {
      return new Date(b.lastAvailabilityUpdate).getTime() - new Date(a.lastAvailabilityUpdate).getTime();
    }
    if (sortBy === 'highest_available') return b.totalAvailableBeds - a.totalAvailableBeds;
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
 * Fetch one single property by property_id, including verification_documents when authorized.
 */
export async function getListingById(
  id: string,
  viewerRole?: string,
  viewerId?: string
): Promise<BoardingHouseListing | null> {
  if (!isValidUuid(id)) return null;
  try {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('property_id', id)
      .maybeSingle();

    if (error || !data) return null;

    let privateVerification: PrivateVerificationData | undefined;
    if (
      viewerRole === 'admin' ||
      (viewerRole === 'host' && viewerId && (viewerId === data.host_id || viewerId === data.owner_id))
    ) {
      const { data: docs } = await supabase
        .from('verification_documents')
        .select('*')
        .eq('property_id', id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (docs && docs.length > 0) {
        privateVerification = mapPrivateVerificationFromSupabase(docs[0]);
      }
    }

    return mapListingFromSupabase(data, [], [], privateVerification);
  } catch (err) {
    console.error('getListingById error:', err);
    return null;
  }
}

/**
 * Fetch all properties belonging to a specific host/owner.
 */
export async function getHostListings(hostId: string): Promise<BoardingHouseListing[]> {
  if (!hostId) return [];
  try {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .or(`host_id.eq.${hostId},owner_id.eq.${hostId},poster_id.eq.${hostId}`)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => mapListingFromSupabase(row));
  } catch (err) {
    console.error('getHostListings error:', err);
    return [];
  }
}

/**
 * Admin view: Fetch all properties regardless of status.
 */
export async function getAdminListings(): Promise<BoardingHouseListing[]> {
  try {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => mapListingFromSupabase(row));
  } catch (err) {
    console.error('getAdminListings error:', err);
    return [];
  }
}

/**
 * Create a new property in public.properties and optionally record verification document metadata.
 */
export async function createListing(payload: {
  listing: Partial<BoardingHouseListing>;
  rooms?: Partial<RoomType>[];
  photos?: string[];
  privateVerification?: Partial<PrivateVerificationData>;
}): Promise<BoardingHouseListing> {
  const rooms = (payload.rooms || payload.listing.rooms || []).map((r) => mapRoomToSupabase(r)) as RoomType[];
  const photos = payload.photos || payload.listing.photos || [];

  const dbPayload = mapListingToSupabase({
    ...payload.listing,
    rooms,
    photos,
    status: payload.listing.status || 'pending_verification',
    isIllustrativeDemo: false,
  });

  let { data: inserted, error } = await supabase
    .from('properties')
    .insert(dbPayload)
    .select()
    .single();

  if (error && (error.message.includes('check constraint') || error.message.includes('status'))) {
    dbPayload.status = 'UNDER_REVIEW';
    const retry = await supabase.from('properties').insert(dbPayload).select().single();
    inserted = retry.data;
    error = retry.error;
  }

  if (error || !inserted) {
    throw new Error(error?.message || 'Failed to create property');
  }

  const propertyId = inserted.property_id;

  if (payload.privateVerification && (payload.privateVerification.idDocumentName || payload.privateVerification.authorizationDocName)) {
    const pv = payload.privateVerification;
    const ownerUserId = isValidUuid(payload.listing.hostId) ? payload.listing.hostId : null;
    const { error: docErr } = await supabase
      .from('verification_documents')
      .insert({
        user_id: ownerUserId,
        property_id: propertyId,
        document_type: pv.idDocumentType || 'government_id',
        document_url: pv.idDocumentName || pv.authorizationDocName || '',
        status: 'pending',
        admin_notes: pv.notesToAdmin || null,
      });
    if (docErr) {
      console.warn('verification_documents insert notice:', docErr.message);
    }
  }

  return mapListingFromSupabase(inserted);
}

/**
 * Update an existing property row in public.properties.
 */
export async function updateListing(
  id: string,
  payload: {
    listing: Partial<BoardingHouseListing>;
    rooms?: Partial<RoomType>[];
    photos?: string[];
  }
): Promise<BoardingHouseListing> {
  if (!isValidUuid(id)) {
    throw new Error('Property ID must be a valid UUID to update in Supabase.');
  }

  const mergedListing: Partial<BoardingHouseListing> = {
    ...payload.listing,
    ...(payload.rooms !== undefined ? { rooms: payload.rooms as RoomType[] } : {}),
    ...(payload.photos !== undefined ? { photos: payload.photos } : {}),
  };

  const dbPayload = mapListingToSupabase(mergedListing);
  delete dbPayload.property_id;

  const { data: updated, error } = await supabase
    .from('properties')
    .update(dbPayload)
    .eq('property_id', id)
    .select()
    .single();

  if (error || !updated) {
    throw new Error(error?.message || 'Failed to update property');
  }

  return mapListingFromSupabase(updated);
}

/**
 * Permanently delete a property and associated child rows referencing property_id.
 */
export async function deleteListing(id: string): Promise<void> {
  if (!isValidUuid(id)) return;

  // Prefer atomic server-side cascade RPC when available
  try {
    const { data: rpcDeleted, error: rpcErr } = await supabase.rpc('delete_property_cascade', {
      target_property_id: id,
    });
    if (!rpcErr && rpcDeleted !== undefined) {
      return;
    }
    if (rpcErr && !rpcErr.message.toLowerCase().includes('function') && !rpcErr.message.toLowerCase().includes('could not find')) {
      throw new Error(rpcErr.message || 'Failed to delete property from database');
    }
  } catch (rpcException: any) {
    if (rpcException?.message?.includes('Not authorized')) {
      throw rpcException;
    }
  }

  const childDeletes: Array<{ table: string; column: string }> = [
    { table: 'notifications', column: 'property_id' },
    { table: 'verification_documents', column: 'property_id' },
    { table: 'messages', column: 'property_id' },
    { table: 'viewing_requests', column: 'property_id' },
    { table: 'reports', column: 'target_id' },
  ];

  for (const { table, column } of childDeletes) {
    const { error: childErr } = await supabase.from(table).delete().eq(column, id);
    if (childErr) {
      console.warn(`Delete ${table} notice:`, childErr.message);
    }
  }

  const { error } = await supabase.from('properties').delete().eq('property_id', id);
  if (error) {
    throw new Error(error.message || 'Failed to delete property from database');
  }
}

/**
 * Submit property for admin verification.
 */
export async function submitListingForVerification(id: string): Promise<void> {
  if (!isValidUuid(id)) return;
  let { error } = await supabase
    .from('properties')
    .update({
      status: 'pending_verification',
      updated_at: new Date().toISOString(),
    })
    .eq('property_id', id);

  if (error && (error.message.includes('check constraint') || error.message.includes('status'))) {
    const retry = await supabase
      .from('properties')
      .update({
        status: 'UNDER_REVIEW',
        updated_at: new Date().toISOString(),
      })
      .eq('property_id', id);
    error = retry.error;
  }

  if (error) {
    throw new Error(`Failed to submit property for verification: ${error.message}`);
  }
}

/**
 * Admin update property status, verification flags, and review note.
 */
export async function adminUpdateListingStatus(
  id: string,
  status: ListingStatus,
  note?: string,
  verifications?: {
    hostIdentity?: boolean;
    authorizationToList?: boolean;
    propertyLocation?: boolean;
    listingDetails?: boolean;
  },
  reviewedBy?: string
): Promise<void> {
  if (!isValidUuid(id)) return;
  const updatePayload: Record<string, any> = {
    status,
    updated_at: new Date().toISOString(),
    reviewed_at: new Date().toISOString(),
  };
  if (note !== undefined) {
    updatePayload.admin_review_note = note;
    if (status === 'suspended' || status === 'PAUSED') {
      updatePayload.suspension_reason = note;
    }
  }
  if (reviewedBy && isValidUuid(reviewedBy)) {
    updatePayload.reviewed_by = reviewedBy;
  }
  if (verifications) {
    updatePayload.identity_submitted = Boolean(verifications.hostIdentity);
    updatePayload.is_poster_authorized = Boolean(verifications.authorizationToList);
    updatePayload.property_visited = Boolean(verifications.propertyLocation);
    updatePayload.property_docs_reviewed = Boolean(verifications.listingDetails);
    updatePayload.verification_level = [
      verifications.hostIdentity,
      verifications.authorizationToList,
      verifications.propertyLocation,
      verifications.listingDetails,
    ].filter(Boolean).length;
  }

  const { error } = await supabase
    .from('properties')
    .update(updatePayload)
    .eq('property_id', id);

  if (error) {
    throw new Error(`Failed to update property status: ${error.message}`);
  }
}

/**
 * Get all properties saved in user_profiles.saved_listing_ids jsonb array.
 */
export async function getSavedListings(renterId: string): Promise<BoardingHouseListing[]> {
  if (!renterId || renterId === 'guest') return [];
  try {
    const { data: profileRow, error: profileErr } = await supabase
      .from('user_profiles')
      .select('saved_listing_ids')
      .eq('user_id', renterId)
      .maybeSingle();

    if (profileErr || !profileRow) return [];

    const ids: string[] = Array.isArray(profileRow.saved_listing_ids)
      ? Array.from(
          new Set(
            profileRow.saved_listing_ids
              .map((x: any) =>
                typeof x === 'string'
                  ? x.trim()
                  : x && typeof x === 'object'
                  ? String(x.property_id || x.id || '').trim()
                  : ''
              )
              .filter((id: string) => isValidUuid(id))
          )
        )
      : [];

    if (ids.length === 0) return [];

    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .in('property_id', ids);

    if (error || !data) return [];
    return data.map((row) => mapListingFromSupabase(row));
  } catch (err) {
    console.error('getSavedListings error:', err);
    return [];
  }
}
