export type UserRole = 'guest' | 'renter' | 'host' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  isPhoneVerified?: boolean;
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
  privacyPreferences: {
    sharePhoneWithHost: boolean;
    allowLocationTracking: boolean;
  };
}

export type ListingStatus = 
  | 'draft' 
  | 'unverified'
  | 'pending_verification' 
  | 'approved' 
  | 'needs_changes' 
  | 'suspended' 
  | 'archived';

export interface VerificationChecks {
  hostIdentity: boolean;
  hostIdentityType?: string; // e.g. "Philippine National ID", "Driver's License", "Passport"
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
  name: string; // e.g. "2-Person Aircon Room", "Solo Bedspace Room", "4-Bed Fan Dorm"
  genderRule: 'all' | 'female_only' | 'male_only';
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number; // calculated & validated: totalBeds - occupiedBeds >= 0
  monthlyRent: number; // in PHP ₱
  securityDeposit: number; // in PHP ₱
  advanceRentMonths: number;
  utilityDetails: string;
  hasAircon: boolean;
  hasPrivateBathroom: boolean;
}

export interface BoardingHouseListing {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  status: ListingStatus;
  isIllustrativeDemo: boolean;
  hostId: string;
  hostName: string;
  hostPhone: string;
  hostJoinedDate: string;
  hostResponseTime: string;

  // Location
  barangay: string; // e.g., "Pajo"
  city: string; // "Lapu-Lapu City"
  province: string; // "Cebu"
  nearbyLandmark: string; // e.g., "3-min walk to Lapu-Lapu City Hall & Gaisano Mactan"
  latitude: number;
  longitude: number;

  // Private data for verification only (not shown to public guests)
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
  photos: string[];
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
  };

  // Verification & Trust
  verifications: VerificationChecks;
  adminChangeRequestNote?: string;
  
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
  renterNotified?: boolean;
  renterNotificationMessage?: string;
  hostNotified?: boolean;
  hostNotificationMessage?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  listingTitle: string;
  hostId: string;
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
  adminDecisionNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetId: string;
  targetType: 'listing' | 'verification' | 'report' | 'user';
  details: string;
}

export interface FilterOptions {
  searchQuery: string;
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
