import {
  BoardingHouseListing,
  UserProfile,
  RoomType,
  Inquiry,
  InquiryStatus,
  ListingReport,
  ReportStatusDb,
  AuditLog,
  PrivateVerificationData,
  UserRole,
  ListingStatus,
  ViewingRequest,
  ViewingRequestStatus,
  ChatMessage,
  VerificationDocument,
  AppNotification,
  NotificationCategory,
  AuthProviderLog,
} from '../types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value?: string | null): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

/**
 * Parse a "lat, lng" coordinate string from public.properties.coordinates.
 */
export function parseCoordinates(value?: string | null): { latitude: number; longitude: number } {
  const fallback = { latitude: 10.3157, longitude: 123.8854 };
  if (!value || typeof value !== 'string') return fallback;
  const parts = value.split(',').map((s) => Number(s.trim()));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return { latitude: parts[0], longitude: parts[1] };
  }
  return fallback;
}

export function formatCoordinates(lat?: number, lng?: number): string {
  const safeLat = Number.isFinite(lat) ? Number(lat) : 10.3157;
  const safeLng = Number.isFinite(lng) ? Number(lng) : 123.8854;
  return `${safeLat}, ${safeLng}`;
}

/**
 * Parse a Postgres date string (YYYY-MM-DD) safely from free-form text if possible.
 */
export function toSqlDateOrNull(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

/**
 * Parse a Postgres time string (HH:MM:SS) safely from values like "2:00 PM" or "14:30".
 */
export function toSqlTimeOrNull(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  const hmsMatch = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (hmsMatch) {
    const h = Math.min(23, Math.max(0, Number(hmsMatch[1]))).toString().padStart(2, '0');
    const m = Math.min(59, Math.max(0, Number(hmsMatch[2]))).toString().padStart(2, '0');
    const s = (hmsMatch[3] || '00').padStart(2, '0');
    return `${h}:${m}:${s}`;
  }
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampmMatch) {
    let h = Number(ampmMatch[1]);
    const m = Math.min(59, Math.max(0, Number(ampmMatch[2])));
    const isPm = ampmMatch[3].toUpperCase() === 'PM';
    if (isPm && h < 12) h += 12;
    if (!isPm && h === 12) h = 0;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:00`;
  }
  return null;
}

/**
 * Map a row from public.user_profiles into UserProfile.
 * Schema PK: user_id (text)
 */
export function mapProfileFromSupabase(row: any): UserProfile {
  const role = ((row.role || 'renter').toLowerCase()) as UserRole;
  const phone = row.phone_no || row.phone || row.contact_no || '';
  const logAtRaw = row.log_at;
  const logAt: AuthProviderLog | null =
    logAtRaw === 'manual' || logAtRaw === 'facebook' || logAtRaw === 'google' ? logAtRaw : null;
  const rawPrefs =
    row.privacy_preferences && typeof row.privacy_preferences === 'object'
      ? row.privacy_preferences
      : {};
  const isEmailVerified = Boolean(row.is_email_verified || rawPrefs.email_verified);
  const emailVerifiedAt = row.email_verified_at || rawPrefs.email_verified_at || undefined;
  const rawSaved = Array.isArray(row.saved_listing_ids) ? row.saved_listing_ids : [];
  const savedListingIds: string[] = Array.from(
    new Set(
      rawSaved
        .map((item: any) =>
          typeof item === 'string'
            ? item.trim()
            : item && typeof item === 'object'
            ? String(item.property_id || item.id || '').trim()
            : ''
        )
        .filter(Boolean)
    )
  );

  return {
    id: row.user_id || row.id || '',
    name: row.full_name || row.name || 'Balay-Inn User',
    email: row.email || row.email_ad || '',
    phone: phone || undefined,
    isPhoneVerified: Boolean(row.is_phone_verified),
    isEmailVerified,
    emailVerifiedAt,
    isIdentityVerified: Boolean(row.is_identity_verified),
    identityVerifiedAt: row.identity_verified_at || undefined,
    logAt,
    avatar: row.avatar || undefined,
    role,
    isHost: role === 'host',
    isHostVerified: Boolean(row.is_identity_verified),
    savedListingIds,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
    privacyPreferences: {
      sharePhoneWithHost: false,
      allowLocationTracking: true,
      ...rawPrefs,
    },
  };
}

/**
 * Backwards-compatible alias for legacy imports.
 */
export const mapUserRowToProfile = mapProfileFromSupabase;

export function mapProfileToSupabase(profile: Partial<UserProfile>): Record<string, any> {
  const payload: Record<string, any> = {};
  if (profile.id !== undefined) payload.user_id = profile.id;
  if (profile.name !== undefined) payload.full_name = profile.name.trim();
  if (profile.email !== undefined) payload.email = profile.email.trim().toLowerCase() || null;
  if (profile.phone !== undefined) payload.phone_no = profile.phone.trim() || null;
  if (profile.avatar !== undefined) payload.avatar = profile.avatar || '';
  if (profile.role !== undefined && profile.role !== 'guest') {
    payload.role = profile.role;
  }
  if (profile.savedListingIds !== undefined) {
    payload.saved_listing_ids = Array.isArray(profile.savedListingIds) ? profile.savedListingIds : [];
  }
  if (profile.privacyPreferences !== undefined) {
    payload.privacy_preferences = profile.privacyPreferences;
  }
  if (profile.logAt !== undefined) payload.log_at = profile.logAt;
  if (profile.isEmailVerified !== undefined) payload.is_email_verified = profile.isEmailVerified;
  if (profile.emailVerifiedAt !== undefined) payload.email_verified_at = profile.emailVerifiedAt;
  if (profile.isIdentityVerified !== undefined) payload.is_identity_verified = profile.isIdentityVerified;
  if (profile.identityVerifiedAt !== undefined) payload.identity_verified_at = profile.identityVerifiedAt;
  payload.updated_at = new Date().toISOString();
  return payload;
}

/**
 * Map a room object stored inside properties.category_specs_json / properties.specifications.
 */
export function mapRoomFromSupabase(row: any): RoomType {
  const totalBeds = Number(row.totalBeds ?? row.total_beds) || 0;
  const occupiedBeds = Number(row.occupiedBeds ?? row.occupied_beds) || 0;
  const rawAvail = row.availableBeds ?? row.available_beds;
  const availableBeds =
    rawAvail !== undefined ? Math.max(0, Number(rawAvail)) : Math.max(0, totalBeds - occupiedBeds);

  return {
    id: row.id || `room-${Math.random().toString(36).slice(2, 8)}`,
    name: row.name || 'Room',
    genderRule: (row.genderRule || row.gender_rule || 'all') as 'all' | 'female_only' | 'male_only',
    totalBeds,
    occupiedBeds,
    availableBeds,
    monthlyRent: Number(row.monthlyRent ?? row.monthly_rent) || 0,
    securityDeposit: Number(row.securityDeposit ?? row.security_deposit) || 0,
    advanceRentMonths: Number(row.advanceRentMonths ?? row.advance_rent_months) || 1,
    utilityDetails: row.utilityDetails || row.utility_details || '',
    hasAircon: Boolean(row.hasAircon ?? row.has_aircon),
    hasPrivateBathroom: Boolean(row.hasPrivateBathroom ?? row.has_private_bathroom),
  };
}

export function mapRoomToSupabase(room: Partial<RoomType>, _listingId?: string): Record<string, any> {
  const totalBeds = Number(room.totalBeds) || 0;
  const occupiedBeds = Number(room.occupiedBeds) || 0;
  const availableBeds = Math.max(0, totalBeds - occupiedBeds);

  return {
    id: room.id || `room-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: room.name || 'Room',
    genderRule: room.genderRule || 'all',
    gender_rule: room.genderRule || 'all',
    totalBeds,
    total_beds: totalBeds,
    occupiedBeds,
    occupied_beds: occupiedBeds,
    availableBeds,
    available_beds: availableBeds,
    monthlyRent: Number(room.monthlyRent) || 0,
    monthly_rent: Number(room.monthlyRent) || 0,
    securityDeposit: Number(room.securityDeposit) || 0,
    security_deposit: Number(room.securityDeposit) || 0,
    advanceRentMonths: Number(room.advanceRentMonths) || 1,
    advance_rent_months: Number(room.advanceRentMonths) || 1,
    utilityDetails: room.utilityDetails || '',
    utility_details: room.utilityDetails || '',
    hasAircon: Boolean(room.hasAircon),
    has_aircon: Boolean(room.hasAircon),
    hasPrivateBathroom: Boolean(room.hasPrivateBathroom),
    has_private_bathroom: Boolean(room.hasPrivateBathroom),
  };
}

/**
 * Normalize status values between public.properties enum and UI ListingStatus.
 */
export function normalizePropertyStatus(raw?: string | null): ListingStatus {
  if (!raw) return 'unverified';
  const map: Record<string, ListingStatus> = {
    ACTIVE: 'approved',
    PAUSED: 'suspended',
    RENTED: 'archived',
    UNDER_REVIEW: 'pending_verification',
    approved: 'approved',
    pending_verification: 'pending_verification',
    unverified: 'unverified',
    draft: 'draft',
    needs_changes: 'needs_changes',
    suspended: 'suspended',
    archived: 'archived',
  };
  return map[raw] || (raw as ListingStatus);
}

/**
 * Map a row from public.properties into BoardingHouseListing.
 * Schema PK: property_id (uuid)
 */
export function mapListingFromSupabase(
  row: any,
  rooms: RoomType[] = [],
  photos: string[] = [],
  privateVerification?: PrivateVerificationData
): BoardingHouseListing {
  const parsedSpecs = safeJsonParse<Record<string, any>>(row.specifications, {});
  const specs = parsedSpecs && typeof parsedSpecs === 'object' && !Array.isArray(parsedSpecs) ? parsedSpecs : {};
  const parsedCategorySpecs = safeJsonParse<Record<string, any>>(row.category_specs_json, {});
  const categorySpecs =
    parsedCategorySpecs && typeof parsedCategorySpecs === 'object' && !Array.isArray(parsedCategorySpecs)
      ? parsedCategorySpecs
      : {};

  // Photos live in properties.image_urls jsonb array
  const parsedImages = safeJsonParse<string[]>(row.image_urls, []);
  const rawImageUrls =
    photos.length > 0
      ? photos
      : Array.isArray(parsedImages)
      ? parsedImages
      : [];

  // Rooms are embedded in category_specs_json.rooms or specifications.rooms; if none, synthesize 1 room from property row
  const embeddedRooms =
    rooms.length > 0
      ? rooms
      : Array.isArray(categorySpecs.rooms) && categorySpecs.rooms.length > 0
      ? categorySpecs.rooms.map(mapRoomFromSupabase)
      : Array.isArray(specs.rooms) && specs.rooms.length > 0
      ? specs.rooms.map(mapRoomFromSupabase)
      : [
          {
            id: `${row.property_id || row.id}-default-room`,
            name: row.property_type || 'Standard Room',
            genderRule: (categorySpecs.genderPolicy || specs.genderPolicy || 'all') as 'all' | 'female_only' | 'male_only',
            totalBeds: Number(row.total_capacity) || 1,
            occupiedBeds: Math.max(0, (Number(row.total_capacity) || 1) - (Number(row.total_available_beds) || 0)),
            availableBeds: Math.max(0, Number(row.total_available_beds) ?? 1),
            monthlyRent: Number(row.min_monthly_rent || row.monthly_rent) || 0,
            securityDeposit: Number(row.security_deposit) || 0,
            advanceRentMonths: Number(row.advance_rent_months) || 1,
            utilityDetails: row.utilities_included ? 'Utilities included' : 'Separate meter / shared',
            hasAircon: Boolean(categorySpecs.hasAircon),
            hasPrivateBathroom: Number(row.bathrooms) > 0,
          },
        ];

  const calculatedTotalAvailableBeds =
    rooms.length > 0 || (Array.isArray(categorySpecs.rooms) && categorySpecs.rooms.length > 0)
      ? embeddedRooms.reduce((sum: number, r: RoomType) => sum + r.availableBeds, 0)
      : Number(row.total_available_beds) || 0;

  const calculatedTotalCapacity =
    rooms.length > 0 || (Array.isArray(categorySpecs.rooms) && categorySpecs.rooms.length > 0)
      ? embeddedRooms.reduce((sum: number, r: RoomType) => sum + r.totalBeds, 0)
      : Number(row.total_capacity) || 1;

  const rents = embeddedRooms.map((r: RoomType) => r.monthlyRent).filter((r: number) => r > 0);
  const minRent =
    rents.length > 0 ? Math.min(...rents) : Number(row.min_monthly_rent || row.monthly_rent) || 0;
  const maxRent =
    rents.length > 0 ? Math.max(...rents) : Number(row.max_monthly_rent || row.monthly_rent) || minRent;

  const coords = parseCoordinates(row.coordinates);
  const parsedAmenities = safeJsonParse<string[]>(row.amenities, []);
  const parsedAmenitiesJson = safeJsonParse<string[]>(row.amenities_json, []);
  const amenitiesList: string[] = Array.isArray(parsedAmenities) && parsedAmenities.length > 0
    ? parsedAmenities
    : Array.isArray(parsedAmenitiesJson)
    ? parsedAmenitiesJson
    : [];

  return {
    id: row.property_id || row.id,
    title: row.title || 'Boarding House',
    shortDescription: row.short_description || (row.description ? String(row.description).slice(0, 140) : ''),
    fullDescription: row.full_description || row.description || '',
    propertyType: row.property_type || 'Boarding House',
    status: normalizePropertyStatus(row.status),
    isIllustrativeDemo: Boolean(row.is_illustrative_demo),
    ownerId: row.owner_id || undefined,
    posterId: row.poster_id || undefined,
    posterName: row.poster_name || undefined,
    posterRole: row.poster_role || 'Property owner',
    isPosterAuthorized: Boolean(row.is_poster_authorized),
    hostId: row.host_id || row.owner_id || row.poster_id || '',
    hostName: row.host_name || row.poster_name || 'Balay-Inn Host',
    hostPhone: row.host_phone || '',
    hostJoinedDate: row.created_at || new Date().toISOString(),
    hostResponseTime: categorySpecs.hostResponseTime || 'within a few hours',
    location: row.location || '',
    neighborhood: row.neighborhood || '',
    barangay: row.barangay || row.neighborhood || '',
    city: row.city || 'Cebu City',
    province: row.province || 'Cebu',
    nearbyLandmark: row.nearby_landmark || '',
    locationPrivacy: row.location_privacy || 'APPROXIMATE',
    latitude: coords.latitude,
    longitude: coords.longitude,
    bedrooms: Number(row.bedrooms) || 1,
    bathrooms: Number(row.bathrooms) || 1,
    floorAreaSqm: Number(row.floor_area_sqm) || 20,
    furnishedStatus: row.furnished_status || 'Semi-Furnished',
    parkingAvailable: Boolean(row.parking_available),
    petPolicy: row.pet_policy || 'Strictly No Pets',
    availabilityDate: row.availability_date || 'Immediate',
    leaseDurationMonths: Number(row.lease_duration_months) || 6,
    advanceRentMonths: Number(row.advance_rent_months) || 1,
    securityDepositMonths: Number(row.security_deposit_months) || 1,
    securityDepositAmount: Number(row.security_deposit) || 0,
    associationDues: Number(row.association_dues) || 0,
    utilitiesIncluded: Boolean(row.utilities_included),
    internetIncluded: Boolean(row.internet_included),
    maintenanceFees: Number(row.maintenance_fees) || 0,
    parkingFees: Number(row.parking_fees) || 0,
    otherFees: Number(row.other_fees) || 0,
    contactPreferences: row.contact_preferences || 'In-App Messaging Only',
    minMonthlyRent: minRent,
    maxMonthlyRent: maxRent,
    totalCapacity: calculatedTotalCapacity,
    totalAvailableBeds: calculatedTotalAvailableBeds,
    lastAvailabilityUpdate: row.updated_at || row.created_at || new Date().toISOString(),
    amenities: amenitiesList,
    houseRules: (() => {
      const parsed = safeJsonParse<string[]>(row.house_rules, []);
      return Array.isArray(parsed) ? parsed : [];
    })(),
    photos: rawImageUrls,
    rooms: embeddedRooms,
    genderPolicy: categorySpecs.genderPolicy || specs.genderPolicy,
    genderPolicyDetail: categorySpecs.genderPolicyDetail,
    isSecurityDepositRefundable: categorySpecs.isSecurityDepositRefundable,
    securityDepositTerms: categorySpecs.securityDepositTerms,
    specifications: specs,
    categorySpecs,
    verificationLevel: Number(row.verification_level) || 0,
    phoneVerified: Boolean(row.phone_verified),
    emailVerified: Boolean(row.email_verified),
    identitySubmitted: Boolean(row.identity_submitted),
    professionalVerified: Boolean(row.professional_verified),
    propertyVisited: Boolean(row.property_visited),
    propertyDocsReviewed: Boolean(row.property_docs_reviewed),
    verifications: {
      hostIdentity: Boolean(row.identity_submitted || row.professional_verified || Number(row.verification_level) >= 2),
      authorizationToList: Boolean(row.is_poster_authorized),
      propertyLocation: Boolean(row.property_visited),
      listingDetails: Boolean(row.property_docs_reviewed),
      lastVerifiedAt: row.reviewed_at || undefined,
      verifiedBy: row.reviewed_by || undefined,
    },
    adminChangeRequestNote: row.admin_review_note || row.suspension_reason || undefined,
    reviewedBy: row.reviewed_by || undefined,
    reviewedAt: row.reviewed_at || undefined,
    suspensionReason: row.suspension_reason || undefined,
    viewsCount: Number(row.views_count) || 0,
    savesCount: Number(row.saves_count) || 0,
    privateVerification: privateVerification || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

/**
 * Map a BoardingHouseListing into a row matching public.properties.
 */
export function mapListingToSupabase(listing: Partial<BoardingHouseListing>): Record<string, any> {
  const payload: Record<string, any> = {};

  if (listing.id !== undefined && isValidUuid(listing.id)) {
    payload.property_id = listing.id;
  }
  if (listing.title !== undefined) payload.title = listing.title;
  if (listing.fullDescription !== undefined) {
    payload.description = listing.fullDescription;
    payload.full_description = listing.fullDescription;
  }
  if (listing.shortDescription !== undefined) {
    payload.short_description = listing.shortDescription;
    if (payload.description === undefined && !listing.fullDescription) {
      payload.description = listing.shortDescription;
    }
  }
  if (listing.propertyType !== undefined) payload.property_type = listing.propertyType;
  if (listing.status !== undefined) payload.status = listing.status;
  if (listing.isIllustrativeDemo !== undefined) payload.is_illustrative_demo = listing.isIllustrativeDemo;

  if (listing.hostId !== undefined) {
    payload.host_id = listing.hostId;
    payload.owner_id = listing.ownerId ?? listing.hostId;
    payload.poster_id = listing.posterId ?? listing.hostId;
  }
  if (listing.hostName !== undefined) {
    payload.host_name = listing.hostName;
    payload.poster_name = listing.posterName ?? listing.hostName;
  }
  if (listing.posterRole !== undefined) payload.poster_role = listing.posterRole;
  if (listing.isPosterAuthorized !== undefined) payload.is_poster_authorized = listing.isPosterAuthorized;
  if (listing.hostPhone !== undefined) payload.host_phone = listing.hostPhone;

  if (listing.barangay !== undefined) {
    payload.barangay = listing.barangay;
    payload.neighborhood = listing.neighborhood ?? listing.barangay;
  }
  if (listing.city !== undefined) payload.city = listing.city;
  if (listing.province !== undefined) payload.province = listing.province;
  if (listing.nearbyLandmark !== undefined) payload.nearby_landmark = listing.nearbyLandmark;
  if (listing.locationPrivacy !== undefined) payload.location_privacy = listing.locationPrivacy;

  if (listing.location !== undefined) {
    payload.location = listing.location;
  } else if (listing.barangay || listing.city) {
    payload.location = [listing.barangay, listing.city, listing.province].filter(Boolean).join(', ');
  }

  if (listing.latitude !== undefined || listing.longitude !== undefined) {
    payload.coordinates = formatCoordinates(listing.latitude, listing.longitude);
  }

  if (listing.minMonthlyRent !== undefined) {
    payload.min_monthly_rent = Math.max(0, Number(listing.minMonthlyRent) || 0);
    payload.monthly_rent = Math.max(0, Number(listing.minMonthlyRent) || 0);
  }
  if (listing.maxMonthlyRent !== undefined) {
    payload.max_monthly_rent = Math.max(0, Number(listing.maxMonthlyRent) || 0);
  }
  if (listing.totalCapacity !== undefined) {
    payload.total_capacity = Math.max(0, Math.floor(Number(listing.totalCapacity) || 0));
  }
  if (listing.totalAvailableBeds !== undefined) {
    payload.total_available_beds = Math.max(0, Math.floor(Number(listing.totalAvailableBeds) || 0));
  }

  if (listing.bedrooms !== undefined) payload.bedrooms = Math.max(0, Number(listing.bedrooms) || 0);
  if (listing.bathrooms !== undefined) payload.bathrooms = Math.max(0, Number(listing.bathrooms) || 0);
  if (listing.floorAreaSqm !== undefined) payload.floor_area_sqm = Math.max(0, Number(listing.floorAreaSqm) || 0);
  if (listing.furnishedStatus !== undefined) payload.furnished_status = listing.furnishedStatus;
  if (listing.parkingAvailable !== undefined) payload.parking_available = Boolean(listing.parkingAvailable);
  if (listing.petPolicy !== undefined) payload.pet_policy = listing.petPolicy;
  if (listing.availabilityDate !== undefined) payload.availability_date = listing.availabilityDate;
  if (listing.leaseDurationMonths !== undefined) payload.lease_duration_months = Number(listing.leaseDurationMonths) || 6;
  if (listing.advanceRentMonths !== undefined) payload.advance_rent_months = Number(listing.advanceRentMonths) || 1;
  if (listing.securityDepositMonths !== undefined) payload.security_deposit_months = Number(listing.securityDepositMonths) || 1;
  if (listing.securityDepositAmount !== undefined) payload.security_deposit = Number(listing.securityDepositAmount) || 0;
  if (listing.associationDues !== undefined) payload.association_dues = Number(listing.associationDues) || 0;
  if (listing.utilitiesIncluded !== undefined) payload.utilities_included = Boolean(listing.utilitiesIncluded);
  if (listing.internetIncluded !== undefined) payload.internet_included = Boolean(listing.internetIncluded);
  if (listing.maintenanceFees !== undefined) payload.maintenance_fees = Number(listing.maintenanceFees) || 0;
  if (listing.parkingFees !== undefined) payload.parking_fees = Number(listing.parkingFees) || 0;
  if (listing.otherFees !== undefined) payload.other_fees = Number(listing.otherFees) || 0;
  if (listing.contactPreferences !== undefined) payload.contact_preferences = listing.contactPreferences;

  if (listing.amenities !== undefined) {
    payload.amenities = listing.amenities;
    payload.amenities_json = listing.amenities;
  }
  if (listing.houseRules !== undefined) {
    payload.house_rules = listing.houseRules;
  }
  if (listing.photos !== undefined) {
    payload.image_urls = listing.photos;
  }

  // Embed rooms + policy metadata cleanly inside specifications & category_specs_json
  if (listing.specifications !== undefined || listing.rooms !== undefined || listing.categorySpecs !== undefined) {
    const mergedCategorySpecs: Record<string, any> = {
      ...(listing.categorySpecs || {}),
    };
    if (listing.rooms !== undefined) {
      mergedCategorySpecs.rooms = listing.rooms.map((r) => mapRoomToSupabase(r));
    }
    if (listing.genderPolicy !== undefined) mergedCategorySpecs.genderPolicy = listing.genderPolicy;
    if (listing.genderPolicyDetail !== undefined) mergedCategorySpecs.genderPolicyDetail = listing.genderPolicyDetail;
    if (listing.isSecurityDepositRefundable !== undefined) {
      mergedCategorySpecs.isSecurityDepositRefundable = listing.isSecurityDepositRefundable;
    }
    if (listing.securityDepositTerms !== undefined) {
      mergedCategorySpecs.securityDepositTerms = listing.securityDepositTerms;
    }
    if (listing.hostResponseTime !== undefined) {
      mergedCategorySpecs.hostResponseTime = listing.hostResponseTime;
    }
    payload.category_specs_json = mergedCategorySpecs;
    payload.specifications = {
      ...(listing.specifications || {}),
      ...(listing.rooms !== undefined ? { rooms: mergedCategorySpecs.rooms } : {}),
    };
  }

  if (listing.verifications) {
    payload.identity_submitted = Boolean(listing.verifications.hostIdentity);
    payload.is_poster_authorized = Boolean(listing.verifications.authorizationToList);
    payload.property_visited = Boolean(listing.verifications.propertyLocation);
    payload.property_docs_reviewed = Boolean(listing.verifications.listingDetails);
    const level = [
      listing.verifications.hostIdentity,
      listing.verifications.authorizationToList,
      listing.verifications.propertyLocation,
      listing.verifications.listingDetails,
    ].filter(Boolean).length;
    payload.verification_level = listing.verificationLevel ?? level;
  }

  if (listing.adminChangeRequestNote !== undefined) payload.admin_review_note = listing.adminChangeRequestNote;
  if (listing.suspensionReason !== undefined) payload.suspension_reason = listing.suspensionReason;
  if (listing.reviewedBy !== undefined && isValidUuid(listing.reviewedBy)) payload.reviewed_by = listing.reviewedBy;
  if (listing.reviewedAt !== undefined) payload.reviewed_at = listing.reviewedAt;

  payload.updated_at = new Date().toISOString();
  return payload;
}

/**
 * Map a row from public.verification_documents into VerificationDocument.
 */
export function mapVerificationDocumentFromSupabase(row: any): VerificationDocument {
  return {
    id: row.id,
    userId: row.user_id || undefined,
    propertyId: row.property_id || undefined,
    documentType: row.document_type || 'id_document',
    documentUrl: row.document_url || '',
    status: String(row.status || 'pending').trim().toLowerCase(),
    adminNotes: row.admin_notes || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
  };
}

export function mapPrivateVerificationFromSupabase(row: any): PrivateVerificationData {
  return {
    exactAddress: row.exact_address || '',
    hostFullName: row.host_full_name || '',
    hostPhone: row.host_phone || '',
    idDocumentName: row.document_url || row.id_document_name || '',
    idDocumentType: row.document_type || row.id_document_type || '',
    authorizationDocName: row.authorization_doc_name || '',
    isOwner: Boolean(row.is_owner ?? true),
    managerAuthorizationProof: row.manager_authorization_proof || undefined,
    recentPropertyPhotoName: row.recent_property_photo_name || '',
    notesToAdmin: row.admin_notes || row.notes_to_admin || undefined,
  };
}

/**
 * Map between ViewingRequestStatus (public.viewing_requests) and UI InquiryStatus.
 */
export function mapViewingStatusToInquiryStatus(status?: string | null): InquiryStatus {
  const s = (status || 'pending').toLowerCase();
  if (s === 'confirmed' || s === 'accepted' || s === 'completed') return 'stay_confirmed';
  if (s === 'cancelled') return 'cancelled_by_renter';
  if (s === 'declined') return 'declined';
  if (s === 'rescheduled' || s === 'requested') return 'viewing_scheduled';
  return 'pending';
}

export function mapInquiryStatusToViewingStatus(status?: InquiryStatus | string): ViewingRequestStatus {
  switch (status) {
    case 'stay_confirmed':
      return 'confirmed';
    case 'cancelled_by_renter':
      return 'cancelled';
    case 'declined':
      return 'declined';
    case 'viewing_scheduled':
      return 'requested';
    case 'replied':
      return 'accepted';
    default:
      return 'pending';
  }
}

export function mapViewingRequestFromSupabase(row: any): ViewingRequest {
  return {
    id: row.id,
    propertyId: row.property_id || '',
    userId: row.user_id || undefined,
    recipientEmail: row.recipient_email || undefined,
    scheduledDate: row.scheduled_date || undefined,
    scheduledTime: row.scheduled_time || undefined,
    status: (row.status || 'pending').toLowerCase() as ViewingRequestStatus,
    notes: row.notes || undefined,
    cancelledAt: row.cancelled_at || undefined,
    cancelledBy: row.cancelled_by || undefined,
    cancellationReason: row.cancellation_reason || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
  };
}

export function mapInquiryFromSupabase(row: any, listingMeta?: { title?: string; address?: string; hostId?: string }): Inquiry {
  const isViewingRow = 'scheduled_date' in row || 'cancellation_reason' in row || 'property_id' in row;
  if (isViewingRow) {
    return {
      id: row.id,
      listingId: row.property_id || '',
      listingTitle: listingMeta?.title || row.listing_title || 'Boarding House',
      listingAddress: listingMeta?.address || row.listing_address || '',
      renterId: row.user_id || '',
      renterName: row.recipient_email ? String(row.recipient_email).split('@')[0] : 'Renter',
      renterEmail: row.recipient_email || '',
      renterPhone: '',
      hostId: listingMeta?.hostId || '',
      type: 'schedule_viewing',
      preferredViewingDate: row.scheduled_date || undefined,
      preferredViewingTime: row.scheduled_time || undefined,
      message: row.notes || '',
      status: mapViewingStatusToInquiryStatus(row.status),
      stayCancelledAt: row.cancelled_at || undefined,
      cancellationReason: row.cancellation_reason || undefined,
      cancelledBy: row.cancelled_by || undefined,
      renterStatusNote: row.cancellation_reason || undefined,
      createdAt: row.created_at || new Date().toISOString(),
      updatedAt: row.updated_at || undefined,
    };
  }

  return {
    id: row.id,
    listingId: row.listing_id || '',
    listingTitle: row.listing_title || 'Boarding House',
    listingAddress: row.listing_address || '',
    renterId: row.renter_id || '',
    renterName: row.renter_name || 'Renter',
    renterEmail: row.renter_email || '',
    renterPhone: row.renter_phone || '',
    hostId: row.host_id || '',
    type: row.type || 'inquiry',
    targetMoveInDate: row.target_move_in_date || undefined,
    preferredViewingDate: row.preferred_viewing_date || undefined,
    preferredViewingTime: row.preferred_viewing_time || undefined,
    message: row.message || '',
    status: row.status || 'pending',
    hostReply: row.host_reply || undefined,
    roomId: row.room_id || undefined,
    roomName: row.room_name || undefined,
    bedDeducted: Boolean(row.bed_deducted),
    stayConfirmedAt: row.stay_confirmed_at || undefined,
    stayCancelledAt: row.stay_cancelled_at || undefined,
    renterStatusNote: row.renter_status_note || undefined,
    renterNotified: Boolean(row.renter_notified),
    renterNotificationMessage: row.renter_notification_message || undefined,
    hostNotified: Boolean(row.host_notified),
    hostNotificationMessage: row.host_notification_message || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
  };
}

/**
 * Map an Inquiry into a public.viewing_requests row.
 */
export function mapInquiryToSupabase(inquiry: Partial<Inquiry>): Record<string, any> {
  const payload: Record<string, any> = {
    property_id: isValidUuid(inquiry.listingId) ? inquiry.listingId : null,
    scheduled_date: toSqlDateOrNull(inquiry.preferredViewingDate || inquiry.targetMoveInDate),
    scheduled_time: toSqlTimeOrNull(inquiry.preferredViewingTime),
    status: mapInquiryStatusToViewingStatus(inquiry.status),
    notes: inquiry.message || inquiry.renterStatusNote || null,
    recipient_email: inquiry.renterEmail || null,
    user_id: isValidUuid(inquiry.renterId) ? inquiry.renterId : null,
    updated_at: new Date().toISOString(),
  };

  if (inquiry.stayCancelledAt) payload.cancelled_at = inquiry.stayCancelledAt;
  if (inquiry.cancelledBy && isValidUuid(inquiry.cancelledBy)) payload.cancelled_by = inquiry.cancelledBy;
  if (inquiry.cancellationReason || inquiry.renterStatusNote) {
    payload.cancellation_reason = inquiry.cancellationReason || inquiry.renterStatusNote;
  }

  return payload;
}

/**
 * Map a row from public.messages into ChatMessage.
 */
export function mapMessageFromSupabase(row: any): ChatMessage {
  return {
    id: row.id,
    senderId: row.sender_id || undefined,
    receiverId: row.receiver_id || undefined,
    propertyId: row.property_id || undefined,
    content: row.content || '',
    isRead: Boolean(row.is_read),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function mapMessageToSupabase(msg: Partial<ChatMessage>): Record<string, any> {
  return {
    sender_id: isValidUuid(msg.senderId) ? msg.senderId : null,
    receiver_id: isValidUuid(msg.receiverId) ? msg.receiverId : null,
    property_id: isValidUuid(msg.propertyId) ? msg.propertyId : null,
    content: (msg.content || '').trim(),
    is_read: Boolean(msg.isRead),
  };
}

/**
 * Map a row from public.notifications into AppNotification.
 * Schema PK: notif_id (uuid)
 */
export function mapNotificationFromSupabase(row: any): AppNotification {
  return {
    id: row.notif_id || row.id,
    userId: row.user_id || undefined,
    propertyId: row.property_id || undefined,
    viewingRequestId: row.viewing_request_id || undefined,
    senderId: row.sender_id || undefined,
    recipientRole: row.recipient_role || 'all',
    title: row.title || 'Notification',
    message: row.message || '',
    category: (row.category || 'SYSTEM') as NotificationCategory,
    isRead: Boolean(row.is_read),
    metadata: row.metadata && typeof row.metadata === 'object' ? row.metadata : {},
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
  };
}

export function mapNotificationToSupabase(notif: Partial<AppNotification>): Record<string, any> {
  return {
    user_id: isValidUuid(notif.userId) ? notif.userId : null,
    property_id: isValidUuid(notif.propertyId) ? notif.propertyId : null,
    viewing_request_id: isValidUuid(notif.viewingRequestId) ? notif.viewingRequestId : null,
    sender_id: notif.senderId || null,
    recipient_role: notif.recipientRole || 'all',
    title: notif.title || 'Notification',
    message: notif.message || '',
    category: notif.category || 'SYSTEM',
    is_read: Boolean(notif.isRead),
    metadata: notif.metadata || {},
    updated_at: new Date().toISOString(),
  };
}

/**
 * Map between public.reports status enum and UI ListingReport status.
 */
export function mapReportStatusToUi(status?: string | null): ListingReport['status'] {
  const s = (status || 'PENDING').trim().toUpperCase();
  if (s === 'ACTIONED' || s === 'ACTION_TAKEN' || s === 'RESOLVED') return 'action_taken';
  if (s === 'DISMISSED' || s === 'REJECTED') return 'dismissed';
  return 'pending_review';
}

export function mapReportStatusToDb(status?: string | null): ReportStatusDb {
  const s = (status || 'pending_review').trim().toLowerCase();
  if (s === 'action_taken' || s === 'actioned' || s === 'resolved') return 'ACTIONED';
  if (s === 'dismissed' || s === 'rejected') return 'DISMISSED';
  if (s === 'reviewed') return 'REVIEWED';
  return 'PENDING';
}

/**
 * Map a row from public.reports into ListingReport.
 */
export function mapReportFromSupabase(row: any): ListingReport {
  const targetId = row.target_id || row.listing_id || row.property_id || '';
  return {
    id: row.id,
    listingId: String(targetId),
    listingTitle: row.listing_title || row.title || (targetId ? `Property ${targetId}` : 'Reported Item'),
    hostId: row.host_id || '',
    targetType: row.target_type || 'PROPERTY',
    reporterId: row.reporter_id || '',
    reporterName: row.reporter_name || undefined,
    reason: (row.reason || row.category || 'other') as ListingReport['reason'],
    details: row.details || row.description || row.message || '',
    status: mapReportStatusToUi(row.status),
    rawStatus: mapReportStatusToDb(row.status),
    adminDecisionNote: row.admin_decision_note || row.admin_notes || undefined,
    reviewedBy: row.reviewed_by || undefined,
    evidenceUrls: Array.isArray(row.evidence_urls) ? row.evidence_urls : [],
    createdAt: row.created_at || new Date().toISOString(),
    resolvedAt: row.reviewed_at || row.resolved_at || undefined,
    updatedAt: row.updated_at || undefined,
  };
}

export function mapReportToSupabase(report: Partial<ListingReport>): Record<string, any> {
  const payload: Record<string, any> = {
    reporter_id: isValidUuid(report.reporterId) ? report.reporterId : null,
    target_type: report.targetType || 'PROPERTY',
    target_id: report.listingId || '',
    reason: report.reason || 'other',
    details: report.details || '',
    status: report.rawStatus || mapReportStatusToDb(report.status),
    admin_decision_note: report.adminDecisionNote || null,
    reporter_name: report.reporterName || null,
    evidence_urls: Array.isArray(report.evidenceUrls) ? report.evidenceUrls : [],
    updated_at: new Date().toISOString(),
  };
  if (report.reviewedBy && isValidUuid(report.reviewedBy)) {
    payload.reviewed_by = report.reviewedBy;
  }
  if (report.resolvedAt) {
    payload.reviewed_at = report.resolvedAt;
  }
  return payload;
}

/**
 * Map a row from public.audit_logs into AuditLog.
 * Schema columns: id, admin_user_id, actor_name, actor_role, action_type, entity_type, entity_id, notes, created_at
 */
export function mapAuditLogFromSupabase(row: any): AuditLog {
  return {
    id: row.id,
    timestamp: row.created_at || row.timestamp || new Date().toISOString(),
    actorId: row.admin_user_id || row.actor_id || '',
    actorName: row.actor_name || 'System',
    actorRole: (row.actor_role || 'renter') as UserRole,
    action: row.action_type || row.action || 'ACTION',
    targetId: row.entity_id || row.target_id || '',
    targetType: row.entity_type || row.target_type || 'property',
    details: row.notes || row.details || '',
  };
}

export function mapAuditLogToSupabase(log: Partial<AuditLog>): Record<string, any> {
  return {
    admin_user_id: log.actorId || null,
    actor_name: log.actorName || 'System',
    actor_role: log.actorRole || 'renter',
    action_type: log.action || 'ACTION',
    entity_type: log.targetType || 'property',
    entity_id: log.targetId || null,
    notes: log.details || null,
  };
}
