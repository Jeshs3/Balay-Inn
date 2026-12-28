export type UserRole = 'guest' | 'renter' | 'host' | 'admin';

export type AuthProviderLog = 'manual' | 'facebook' | 'google';

export interface UserProfile {
  id: string; // maps to user_profiles.user_id
  name: string; // maps to user_profiles.full_name
  email: string; // maps to user_profiles.email
  phone?: string; // maps to user_profiles.phone_no
  isPhoneVerified?: boolean;
  isEmailVerified?: boolean;
  emailVerifiedAt?: string;
  isIdentityVerified?: boolean;
  identityVerifiedAt?: string;
  logAt?: AuthProviderLog | null;
  avatar?: string;
  characterId?: string;
  role: UserRole;
  isHost: boolean;
  isHostVerified?: boolean;
  hostIdDocumentType?: string;
  hostIdDocumentUrl?: string;
  hostIdNameMatch?: boolean;
  savedListingIds: string[];
  createdAt: string;
  updatedAt?: string;
  privacyPreferences: {
    sharePhoneWithHost: boolean;
    allowLocationTracking: boolean;
    email_verified?: boolean;
    email_verified_at?: string;
    email_notifications?: boolean;
    push_notification?: boolean;
    [key: string]: any;
  };
}

export type ListingStatus =
  | 'ACTIVE'
  | 'PAUSED'
  | 'RENTED'
  | 'UNDER_REVIEW'
  | 'draft'
  | 'unverified'
  | 'pending_verification'
  | 'approved'
  | 'needs_changes'
  | 'suspended'
  | 'archived';

export type PropertyType =
  | 'Boarding House'
  | 'Apartment'
  | 'Condominium'
  | 'Studio'
  | 'Townhouse'
  | 'boarding_house'
  | 'apartment'
  | 'condominium'
  | 'studio'
  | 'townhouse';

export type LocationPrivacy = 'EXACT' | 'APPROXIMATE' | 'HIDDEN';
export type FurnishedStatus = 'Unfurnished' | 'Semi-Furnished' | 'Fully-Furnished';

export interface VerificationChecks {
  hostIdentity: boolean;
  hostIdentityType?: string;
  authorizationToList: boolean;
  authorizationRole?: 'owner' | 'authorized_manager';
  propertyLocation: boolean;
  listingDetails: boolean;
  lastVerifiedAt?: string;
  verifiedBy?: string;
}

export interface PrivateVerificationData {
  exactAddress: string;
  hostFullName: string;
  hostPhone: string;
  idDocumentName: string;
  idDocumentType: string;
  authorizationDocName: string;
  isOwner: boolean;
  managerAuthorizationProof?: string;
  recentPropertyPhotoName: string;
  notesToAdmin?: string;
}

export interface RoomType {
  id: string;
  name: string;
  genderRule: 'all' | 'female_only' | 'male_only';
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  monthlyRent: number;
  securityDeposit: number;
  advanceRentMonths: number;
  utilityDetails: string;
  hasAircon: boolean;
  hasPrivateBathroom: boolean;
}

export interface BoardingHouseListing {
  id: string; // maps to properties.property_id
  title: string;
  shortDescription: string;
  fullDescription: string;
  propertyType?: PropertyType;
  status: ListingStatus;
  isIllustrativeDemo: boolean;
  ownerId?: string;
  posterId?: string;
  posterName?: string;
  posterRole?: string;
  isPosterAuthorized?: boolean;
  hostId: string;
  hostName: string;
  hostPhone: string;
  hostJoinedDate: string;
  hostResponseTime: string;

  // Location
  location?: string;
  neighborhood?: string;
  barangay: string;
  city: string;
  province: string;
  nearbyLandmark: string;
  locationPrivacy?: LocationPrivacy;
  latitude: number;
  longitude: number;

  // Unit & Fee specs (public.properties)
  bedrooms?: number;
  bathrooms?: number;
  floorAreaSqm?: number;
  furnishedStatus?: FurnishedStatus;
  parkingAvailable?: boolean;
  petPolicy?: string;
  availabilityDate?: string;
  leaseDurationMonths?: number;
  securityDepositMonths?: number;
  associationDues?: number;
  utilitiesIncluded?: boolean;
  internetIncluded?: boolean;
  maintenanceFees?: number;
  parkingFees?: number;
  otherFees?: number;
  contactPreferences?: string;

  // Private data / verification documents metadata
  privateVerification?: PrivateVerificationData;

  // Pricing & Capacities
  minMonthlyRent: number;
  maxMonthlyRent: number;
  totalCapacity: number;
  totalAvailableBeds: number;
  lastAvailabilityUpdate: string;

  // Features
  amenities: string[];
  houseRules: string[];
  photos: string[]; // maps to properties.image_urls
  rooms: RoomType[];

  // Gender Policy & Advance/Deposit Terms
  genderPolicy?: 'all' | 'female_only' | 'male_only' | 'coed_separate_rooms' | string;
  genderPolicyDetail?: string;
  advanceRentMonths?: number;
  securityDepositAmount?: number;
  isSecurityDepositRefundable?: boolean;
  securityDepositTerms?: string;

  // Detailed Specifications & Living Rules
  specifications?: {
    roomDescription?: string;
    wifiDetails?: string;
    waterDetails?: string;
    electricityDetails?: string;
    roadProximity?: string;
    curfewRule?: string;
    visitorsRule?: string;
    cookingRule?: string;
    laundryRule?: string;
    smokingRule?: string;
    petsRule?: string;
    quietHoursRule?: string;
    rooms?: RoomType[];
    [key: string]: any;
  };
  categorySpecs?: Record<string, any>;

  // Verification & Trust
  verificationLevel?: number;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  identitySubmitted?: boolean;
  professionalVerified?: boolean;
  propertyVisited?: boolean;
  propertyDocsReviewed?: boolean;
  verifications: VerificationChecks;
  adminChangeRequestNote?: string; // maps to properties.admin_review_note
  reviewedBy?: string;
  reviewedAt?: string;
  suspensionReason?: string;
  viewsCount?: number;
  savesCount?: number;

  // Scrutiny / Flags
  flags?: {
    repeatedAddress?: boolean;
    unusuallyLowPrice?: boolean;
    frequentChanges?: boolean;
    needsHumanReview?: boolean;
    flagReason?: string;
  };

  createdAt: string;
  updatedAt: string;
}

export type InquiryStatus =
  | 'pending'
  | 'viewing_scheduled'
  | 'replied'
  | 'stay_confirmed'
  | 'cancelled_by_renter'
  | 'declined';

export type ViewingRequestStatus =
  | 'pending'
  | 'requested'
  | 'confirmed'
  | 'accepted'
  | 'declined'
  | 'rescheduled'
  | 'cancelled'
  | 'completed';

export interface ViewingRequest {
  id: string;
  propertyId: string;
  userId?: string;
  recipientEmail?: string;
  scheduledDate?: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:MM:SS
  status: ViewingRequestStatus;
  notes?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  senderId?: string;
  receiverId?: string;
  propertyId?: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export type VerificationDocumentStatus = 'pending' | 'approved' | 'rejected' | 'needs_changes';

export interface VerificationDocument {
  id: string;
  userId?: string;
  propertyId?: string;
  documentType: string;
  documentUrl: string;
  status: VerificationDocumentStatus | string;
  adminNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type NotificationCategory =
  | 'VIEWING_REQUEST'
  | 'VIEWING_CANCELLED'
  | 'VIEWING_RESPONSE'
  | 'MESSAGE'
  | 'PROPERTY_FULL'
  | 'PROPERTY_UNAVAILABLE'
  | 'VERIFICATION'
  | 'APP_UPDATE'
  | 'SYSTEM';

export interface AppNotification {
  id: string; // maps to notifications.notif_id
  userId?: string;
  propertyId?: string;
  viewingRequestId?: string;
  senderId?: string;
  recipientRole?: 'host' | 'renter' | 'admin' | 'all';
  title: string;
  message: string;
  category: NotificationCategory;
  isRead: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminUserRecord {
  userId: string;
  createdAt: string;
}

export interface Inquiry {
  id: string;
  listingId: string;
  listingTitle: string;
  listingAddress: string;
  renterId: string;
  renterName: string;
  renterEmail: string;
  renterPhone: string;
  hostId: string;
  type: 'inquiry' | 'schedule_viewing' | 'apply';
  targetMoveInDate?: string;
  preferredViewingDate?: string;
  preferredViewingTime?: string;
  message: string;
  status: InquiryStatus;
  hostReply?: string;
  roomId?: string;
  roomName?: string;
  bedDeducted?: boolean;
  stayConfirmedAt?: string;
  stayCancelledAt?: string;
  renterStatusNote?: string;
  cancellationReason?: string;
  cancelledBy?: string;
  renterNotified?: boolean;
  renterNotificationMessage?: string;
  hostNotified?: boolean;
  hostNotificationMessage?: string;
  createdAt: string;
  updatedAt?: string;
}

export type ReportStatusDb = 'PENDING' | 'ACTIONED' | 'DISMISSED' | 'REVIEWED';

export interface ListingReport {
  id: string;
  listingId: string; // maps to reports.target_id
  listingTitle: string;
  hostId: string;
  targetType?: string; // maps to reports.target_type (default 'PROPERTY')
  reporterId: string;
  reporterName?: string;
  reason:
    | 'fake_property'
    | 'misleading_price'
    | 'unavailable_room'
    | 'impersonation'
    | 'payment_pressure'
    | 'host_misconduct'
    | 'other';
  details: string;
  status: 'pending_review' | 'action_taken' | 'dismissed';
  rawStatus?: ReportStatusDb;
  adminDecisionNote?: string;
  reviewedBy?: string;
  evidenceUrls?: string[];
  createdAt: string;
  resolvedAt?: string; // maps to reports.reviewed_at
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string; // maps to audit_logs.created_at
  actorId: string; // maps to audit_logs.admin_user_id
  actorName: string;
  actorRole: UserRole;
  action: string; // maps to audit_logs.action_type
  targetId: string; // maps to audit_logs.entity_id
  targetType: 'listing' | 'verification' | 'report' | 'user' | 'property' | 'viewing_request' | string;
  details: string; // maps to audit_logs.notes
}

export interface FilterOptions {
  searchQuery: string;
  propertyType?: string;
  barangay: string;
  maxPrice: number;
  minAvailableBeds: number;
  roomCapacity: number;
  genderRule: 'all' | 'female_only' | 'male_only';
  amenities: string[];
  maxDistanceKm: number;
  sortBy: 'nearest' | 'lowest_price' | 'recently_updated' | 'highest_available';
}

export interface Coordinates {
  lat: number;
  lng: number;
}
