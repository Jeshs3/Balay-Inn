import { 
  BoardingHouseListing, 
  UserProfile, 
  RoomType, 
  Inquiry, 
  ListingReport, 
  AuditLog, 
  PrivateVerificationData, 
  UserRole,
  ListingStatus
} from '../types';

export interface SupabaseUserRow {
  name: string;
  contact_no: string;
  email_ad: string;
  role: UserRole;
}

export function mapUserRowToProfile(row: any): UserProfile {
  const role = (row.role || 'renter') as UserRole;
  return {
    id: row.id || row.email_ad,
    name: row.name || 'Anonymous User',
    email: row.email_ad || '',
    phone: row.contact_no || '',
    isPhoneVerified: Boolean(row.contact_no && row.contact_no.trim().length >= 7),
    role,
    isHost: role === 'host',
    savedListingIds: [],
    createdAt: row.created_at || new Date().toISOString(),
    privacyPreferences: {
      sharePhoneWithHost: true,
      allowLocationTracking: true,
    },
  };
}

export function mapProfileToUserRow(data: {
  name: string;
  contact_no?: string;
  phone?: string;
  email_ad?: string;
  email?: string;
  role: UserRole;
}): SupabaseUserRow {
  return {
    name: data.name.trim(),
    contact_no: (data.contact_no || data.phone || '').trim(),
    email_ad: (data.email_ad || data.email || '').trim().toLowerCase(),
    role: data.role,
  };
}

export function mapProfileFromSupabase(row: any): UserProfile {
  return {
    id: row.id,
    name: row.name || 'Anonymous User',
    email: row.email || '',
    phone: row.phone || undefined,
    isPhoneVerified: Boolean(row.is_phone_verified),
    avatar: row.avatar || undefined,
    characterId: row.character_id || undefined,
    role: (row.role || 'guest') as UserRole,
    isHost: Boolean(row.is_host),
    savedListingIds: Array.isArray(row.saved_listing_ids) ? row.saved_listing_ids : [],
    createdAt: row.created_at || new Date().toISOString(),
    privacyPreferences: row.privacy_preferences || {
      sharePhoneWithHost: false,
      allowLocationTracking: true,
    },
  };
}

export function mapProfileToSupabase(profile: Partial<UserProfile>): any {
  const payload: any = {};
  if (profile.id !== undefined) payload.id = profile.id;
  if (profile.name !== undefined) payload.name = profile.name;
  if (profile.email !== undefined) payload.email = profile.email;
  if (profile.phone !== undefined) payload.phone = profile.phone;
  if (profile.isPhoneVerified !== undefined) payload.is_phone_verified = profile.isPhoneVerified;
  if (profile.avatar !== undefined) payload.avatar = profile.avatar;
  if (profile.characterId !== undefined) payload.character_id = profile.characterId;
  if (profile.role !== undefined) payload.role = profile.role;
  if (profile.isHost !== undefined) payload.is_host = profile.isHost;
  if (profile.savedListingIds !== undefined) payload.saved_listing_ids = profile.savedListingIds;
  if (profile.privacyPreferences !== undefined) payload.privacy_preferences = profile.privacyPreferences;
  return payload;
}

export function mapRoomFromSupabase(row: any): RoomType {
  const totalBeds = Number(row.total_beds) || 0;
  const occupiedBeds = Number(row.occupied_beds) || 0;
  const availableBeds = row.available_beds !== undefined 
    ? Math.max(0, Number(row.available_beds))
    : Math.max(0, totalBeds - occupiedBeds);

  return {
    id: row.id,
    name: row.name || 'Room',
    genderRule: (row.gender_rule || 'all') as 'all' | 'female_only' | 'male_only',
    totalBeds,
    occupiedBeds,
    availableBeds,
    monthlyRent: Number(row.monthly_rent) || 0,
    securityDeposit: Number(row.security_deposit) || 0,
    advanceRentMonths: Number(row.advance_rent_months) || 1,
    utilityDetails: row.utility_details || '',
    hasAircon: Boolean(row.has_aircon),
    hasPrivateBathroom: Boolean(row.has_private_bathroom),
  };
}

export function mapRoomToSupabase(room: Partial<RoomType>, listingId: string): any {
  const totalBeds = Number(room.totalBeds) || 0;
  const occupiedBeds = Number(room.occupiedBeds) || 0;
  const availableBeds = Math.max(0, totalBeds - occupiedBeds);

  const payload: any = {
    listing_id: listingId,
    name: room.name,
    gender_rule: room.genderRule || 'all',
    total_beds: totalBeds,
    occupied_beds: occupiedBeds,
    available_beds: availableBeds,
    monthly_rent: Number(room.monthlyRent) || 0,
    security_deposit: Number(room.securityDeposit) || 0,
    advance_rent_months: Number(room.advanceRentMonths) || 1,
    utility_details: room.utilityDetails || '',
    has_aircon: Boolean(room.hasAircon),
    has_private_bathroom: Boolean(room.hasPrivateBathroom),
  };
  if (room.id) payload.id = room.id;
  return payload;
}

export function mapPrivateVerificationFromSupabase(row: any): PrivateVerificationData {
  return {
    exactAddress: row.exact_address || '',
    hostFullName: row.host_full_name || '',
    hostPhone: row.host_phone || '',
    idDocumentName: row.id_document_name || '',
    idDocumentType: row.id_document_type || '',
    authorizationDocName: row.authorization_doc_name || '',
    isOwner: Boolean(row.is_owner),
    managerAuthorizationProof: row.manager_authorization_proof || undefined,
    recentPropertyPhotoName: row.recent_property_photo_name || '',
    notesToAdmin: row.notes_to_admin || undefined,
  };
}

export function mapListingFromSupabase(
  row: any, 
  rooms: RoomType[] = [], 
  photos: string[] = [],
  privateVerification?: PrivateVerificationData
): BoardingHouseListing {
  // Compute photos from related listing_photos or row.photos array
  const finalPhotos = photos.length > 0 
    ? photos 
    : (Array.isArray(row.photos) ? row.photos : []);

  // Compute rooms from related room_types or row.rooms array
  const finalRooms: RoomType[] = rooms.length > 0
    ? rooms
    : (Array.isArray(row.rooms) ? row.rooms.map(mapRoomFromSupabase) : []);

  // Compute capacities and rent if not precalculated
  const calculatedTotalAvailableBeds = finalRooms.length > 0
    ? finalRooms.reduce((sum: number, r: RoomType) => sum + r.availableBeds, 0)
    : Number(row.total_available_beds) || 0;

  const calculatedTotalCapacity = finalRooms.length > 0
    ? finalRooms.reduce((sum: number, r: RoomType) => sum + r.totalBeds, 0)
    : Number(row.total_capacity) || 0;

  const rents = finalRooms.map((r: RoomType) => r.monthlyRent).filter((r: number) => r > 0);
  const minRent = rents.length > 0 ? Math.min(...rents) : (Number(row.min_monthly_rent) || 0);
  const maxRent = rents.length > 0 ? Math.max(...rents) : (Number(row.max_monthly_rent) || minRent);

  return {
    id: row.id,
    title: row.title || 'Boarding House',
    shortDescription: row.short_description || '',
    fullDescription: row.full_description || '',
    status: (row.status || 'unverified') as ListingStatus,
    isIllustrativeDemo: Boolean(row.is_illustrative_demo),
    hostId: row.host_id || '',
    hostName: row.host_name || 'Host',
    hostPhone: row.host_phone || '',
    hostJoinedDate: row.host_joined_date || row.created_at || new Date().toISOString(),
    hostResponseTime: row.host_response_time || 'within a few hours',
    barangay: row.barangay || '',
    city: row.city || 'Lapu-Lapu City',
    province: row.province || 'Cebu',
    nearbyLandmark: row.nearby_landmark || '',
    latitude: Number(row.latitude) || 10.3157,
    longitude: Number(row.longitude) || 123.8854,
    minMonthlyRent: minRent,
    maxMonthlyRent: maxRent,
    totalCapacity: calculatedTotalCapacity,
    totalAvailableBeds: calculatedTotalAvailableBeds,
    lastAvailabilityUpdate: row.last_availability_update || row.updated_at || new Date().toISOString(),
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    houseRules: Array.isArray(row.house_rules) ? row.house_rules : [],
    photos: finalPhotos,
    rooms: finalRooms,
    specifications: row.specifications || undefined,
    verifications: row.verifications || {
      hostIdentity: false,
      authorizationToList: false,
      propertyLocation: false,
      listingDetails: false,
    },
    adminChangeRequestNote: row.admin_change_request_note || undefined,
    flags: row.flags || undefined,
    privateVerification: privateVerification || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

export function mapListingToSupabase(listing: Partial<BoardingHouseListing>): any {
  const payload: any = {};
  if (listing.id !== undefined) payload.id = listing.id;
  if (listing.title !== undefined) payload.title = listing.title;
  if (listing.shortDescription !== undefined) payload.short_description = listing.shortDescription;
  if (listing.fullDescription !== undefined) payload.full_description = listing.fullDescription;
  if (listing.status !== undefined) payload.status = listing.status;
  if (listing.isIllustrativeDemo !== undefined) payload.is_illustrative_demo = listing.isIllustrativeDemo;
  if (listing.hostId !== undefined) payload.host_id = listing.hostId;
  if (listing.hostName !== undefined) payload.host_name = listing.hostName;
  if (listing.hostPhone !== undefined) payload.host_phone = listing.hostPhone;
  if (listing.hostJoinedDate !== undefined) {
    let d = new Date(listing.hostJoinedDate);
    payload.host_joined_date = isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  }
  if (listing.hostResponseTime !== undefined) payload.host_response_time = listing.hostResponseTime;
  if (listing.barangay !== undefined) payload.barangay = listing.barangay;
  if (listing.city !== undefined) payload.city = listing.city;
  if (listing.province !== undefined) payload.province = listing.province;
  if (listing.nearbyLandmark !== undefined) payload.nearby_landmark = listing.nearbyLandmark;
  if (listing.latitude !== undefined) payload.latitude = Number(listing.latitude);
  if (listing.longitude !== undefined) payload.longitude = Number(listing.longitude);
  if (listing.minMonthlyRent !== undefined) payload.min_monthly_rent = Number(listing.minMonthlyRent);
  if (listing.maxMonthlyRent !== undefined) payload.max_monthly_rent = Number(listing.maxMonthlyRent);
  if (listing.totalCapacity !== undefined) payload.total_capacity = Number(listing.totalCapacity);
  if (listing.totalAvailableBeds !== undefined) payload.total_available_beds = Number(listing.totalAvailableBeds);
  if (listing.lastAvailabilityUpdate !== undefined) {
    let d = new Date(listing.lastAvailabilityUpdate);
    payload.last_availability_update = isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  }
  if (listing.amenities !== undefined) payload.amenities = listing.amenities;
  if (listing.houseRules !== undefined) payload.house_rules = listing.houseRules;
  if (listing.specifications !== undefined) payload.specifications = listing.specifications;
  if (listing.verifications !== undefined) payload.verifications = listing.verifications;
  if (listing.adminChangeRequestNote !== undefined) payload.admin_change_request_note = listing.adminChangeRequestNote;
  if (listing.flags !== undefined) payload.flags = listing.flags;
  payload.updated_at = new Date().toISOString();
  return payload;
}

export function mapInquiryFromSupabase(row: any): Inquiry {
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title || 'Boarding House',
    listingAddress: row.listing_address || '',
    renterId: row.renter_id,
    renterName: row.renter_name || 'Renter',
    renterEmail: row.renter_email || '',
    renterPhone: row.renter_phone || '',
    hostId: row.host_id,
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

export function mapInquiryToSupabase(inquiry: Partial<Inquiry>): any {
  return {
    listing_id: inquiry.listingId,
    listing_title: inquiry.listingTitle,
    listing_address: inquiry.listingAddress,
    renter_id: inquiry.renterId,
    renter_name: inquiry.renterName,
    renter_email: inquiry.renterEmail,
    renter_phone: inquiry.renterPhone,
    host_id: inquiry.hostId,
    type: inquiry.type || 'inquiry',
    target_move_in_date: inquiry.targetMoveInDate,
    preferred_viewing_date: inquiry.preferredViewingDate,
    preferred_viewing_time: inquiry.preferredViewingTime,
    message: inquiry.message,
    status: inquiry.status || 'pending',
    host_reply: inquiry.hostReply,
    room_id: inquiry.roomId,
    room_name: inquiry.roomName,
    bed_deducted: inquiry.bedDeducted,
    stay_confirmed_at: inquiry.stayConfirmedAt,
    stay_cancelled_at: inquiry.stayCancelledAt,
    renter_status_note: inquiry.renterStatusNote,
    renter_notified: inquiry.renterNotified,
    renter_notification_message: inquiry.renterNotificationMessage,
    host_notified: inquiry.hostNotified,
    host_notification_message: inquiry.hostNotificationMessage,
  };
}

export function mapReportFromSupabase(row: any): ListingReport {
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title || 'Boarding House',
    hostId: row.host_id,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name || undefined,
    reason: row.reason || 'other',
    details: row.details || '',
    status: row.status || 'pending_review',
    adminDecisionNote: row.admin_decision_note || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    resolvedAt: row.resolved_at || undefined,
  };
}

export function mapReportToSupabase(report: Partial<ListingReport>): any {
  return {
    listing_id: report.listingId,
    listing_title: report.listingTitle,
    host_id: report.hostId,
    reporter_id: report.reporterId,
    reporter_name: report.reporterName,
    reason: report.reason,
    details: report.details,
    status: report.status || 'pending_review',
    admin_decision_note: report.adminDecisionNote,
  };
}

export function mapAuditLogFromSupabase(row: any): AuditLog {
  return {
    id: row.id,
    timestamp: row.timestamp || row.created_at || new Date().toISOString(),
    actorId: row.actor_id,
    actorName: row.actor_name,
    actorRole: (row.actor_role || 'renter') as UserRole,
    action: row.action,
    targetId: row.target_id,
    targetType: row.target_type || 'listing',
    details: row.details || '',
  };
}

export function mapAuditLogToSupabase(log: Partial<AuditLog>): any {
  return {
    timestamp: log.timestamp || new Date().toISOString(),
    actor_id: log.actorId,
    actor_name: log.actorName,
    actor_role: log.actorRole,
    action: log.action,
    target_id: log.targetId,
    target_type: log.targetType,
    details: log.details,
  };
}
