import { 
  BoardingHouseListing, 
  UserProfile, 
  UserRole, 
  Inquiry, 
  ListingReport, 
  AuditLog, 
  VerificationChecks 
} from '../types';
import { INITIAL_LISTINGS } from '../data/seedListings';

const STORAGE_KEYS = {
  LISTINGS: 'bh_listings_v1',
  CURRENT_USER: 'bh_current_user_v1',
  GUEST_SAVES: 'bh_guest_saves_v1',
  INQUIRIES: 'bh_inquiries_v1',
  REPORTS: 'bh_reports_v1',
  AUDIT_LOGS: 'bh_audit_logs_v1',
  USER_PROFILES: 'bh_user_profiles_v1',
};

// Preset demo users for switching roles easily during testing:
export const DEMO_USERS: Record<UserRole, UserProfile> = {
  guest: {
    id: 'guest-temp',
    name: 'Guest Searcher',
    email: '',
    role: 'guest',
    isHost: false,
    savedListingIds: [],
    createdAt: new Date().toISOString(),
    privacyPreferences: {
      sharePhoneWithHost: false,
      allowLocationTracking: true,
    },
  },
  renter: {
    id: 'renter-maria',
    name: 'Maria Santos',
    email: 'maria.santos@cebudemo.ph',
    phone: '+63 917 234 5678',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    role: 'renter',
    isHost: false,
    savedListingIds: ['bh-pajo-01'],
    createdAt: '2026-09-01T08:00:00Z',
    privacyPreferences: {
      sharePhoneWithHost: true,
      allowLocationTracking: true,
    },
  },
  host: {
    id: 'host-demo-carlos',
    name: 'Carlos Mendoza',
    email: 'carlos.mendoza@pajomactan.ph',
    phone: '+63 919 720 8831',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    role: 'host',
    isHost: true,
    savedListingIds: ['bh-pajo-02'],
    createdAt: '2026-08-15T08:00:00Z',
    privacyPreferences: {
      sharePhoneWithHost: true,
      allowLocationTracking: true,
    },
  },
  admin: {
    id: 'admin-lapulapu',
    name: 'Lapu-Lapu Verification Team (Admin)',
    email: 'admin.verify@lapulapucity.gov.ph',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    role: 'admin',
    isHost: false,
    savedListingIds: [],
    createdAt: '2026-01-01T00:00:00Z',
    privacyPreferences: {
      sharePhoneWithHost: false,
      allowLocationTracking: true,
    },
  },
};

// Initial inquiries
const INITIAL_INQUIRIES: Inquiry[] = [
  {
    id: 'inq-01',
    listingId: 'bh-pajo-01',
    listingTitle: 'Pajo Green Haven Boarding House',
    listingAddress: 'Pajo, Lapu-Lapu City',
    renterId: 'renter-maria',
    renterName: 'Maria Santos',
    renterEmail: 'maria.santos@cebudemo.ph',
    renterPhone: '+63 917 234 5678',
    hostId: 'host-01',
    type: 'schedule_viewing',
    targetMoveInDate: '2026-10-01',
    preferredViewingDate: '2026-09-26',
    preferredViewingTime: '2:00 PM',
    message: 'Hello! I am a call center agent at MEPZ 1. Can I inspect the lower bunk bedspace this Saturday afternoon? Thanks!',
    status: 'viewing_scheduled',
    hostReply: 'Hello Maria! Yes, our caretaker Ate Nena will assist you at 2:00 PM this Saturday. See you at Pajo Green Haven!',
    createdAt: '2026-09-23T10:15:00Z',
  },
];

// Initial audit logs
const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'audit-001',
    timestamp: '2026-09-10T10:00:00Z',
    actorId: 'admin-lapulapu',
    actorName: 'Lapu-Lapu Verification Admin',
    actorRole: 'admin',
    action: 'VERIFY_APPROVE_LISTING',
    targetId: 'bh-pajo-01',
    targetType: 'listing',
    details: 'Approved Pajo Green Haven: Verified Philippine National ID & Title Deed ownership. Cross-referenced GPS coordinates with exterior photo.',
  },
  {
    id: 'audit-002',
    timestamp: '2026-09-12T15:00:00Z',
    actorId: 'admin-lapulapu',
    actorName: 'Lapu-Lapu Verification Admin',
    actorRole: 'admin',
    action: 'VERIFY_APPROVE_LISTING',
    targetId: 'bh-pajo-02',
    targetType: 'listing',
    details: 'Approved Dela Serna Ladies Haven: Verified PRC ID & Tax Declaration with on-site caretaker.',
  },
  {
    id: 'audit-003',
    timestamp: '2026-09-24T01:00:00Z',
    actorId: 'host-demo-carlos',
    actorName: 'Carlos Mendoza',
    actorRole: 'host',
    action: 'SUBMIT_FOR_VERIFICATION',
    targetId: 'bh-pending-01',
    targetType: 'listing',
    details: 'Submitted Mactan Tropics Executive Bedspaces with UMID & TCT deed for admin review.',
  },
];

class StorageService {
  private get<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  private set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('Storage write error:', e);
    }
  }

  // Initialize storage with seeds if empty
  public init(): void {
    if (!localStorage.getItem(STORAGE_KEYS.LISTINGS)) {
      this.set(STORAGE_KEYS.LISTINGS, []);
    }
    if (!localStorage.getItem(STORAGE_KEYS.INQUIRIES)) {
      this.set(STORAGE_KEYS.INQUIRIES, INITIAL_INQUIRIES);
    }
    if (!localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS)) {
      this.set(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.REPORTS)) {
      this.set(STORAGE_KEYS.REPORTS, []);
    }
    if (!localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) {
      // Default to guest state initially per specs
      this.set(STORAGE_KEYS.CURRENT_USER, DEMO_USERS.guest);
    }
  }

  // Update live scraped listings for active search location
  public setLiveScrapedListings(scrapedListings: BoardingHouseListing[]): void {
    const existing = this.get<BoardingHouseListing[]>(STORAGE_KEYS.LISTINGS, []);
    const hostCreated = existing.filter(l => l.hostId && l.hostId.startsWith('host-demo'));
    const combined = [...hostCreated, ...scrapedListings];
    this.set(STORAGE_KEYS.LISTINGS, combined);
  }

  // User & Authentication
  public getCurrentUser(): UserProfile {
    return this.get<UserProfile>(STORAGE_KEYS.CURRENT_USER, DEMO_USERS.guest);
  }

  public setCurrentUser(user: UserProfile): void {
    this.set(STORAGE_KEYS.CURRENT_USER, user);
  }

  public switchDemoRole(role: UserRole): UserProfile {
    const user = DEMO_USERS[role];
    this.setCurrentUser(user);
    this.recordAudit({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'SWITCH_DEMO_ROLE',
      targetId: user.id,
      targetType: 'user',
      details: `Switched session role to ${role}`,
    });
    return user;
  }

  public signInAsRenter(name: string, email: string, phone?: string): UserProfile {
    const guestSaves = this.getGuestSavedIds();
    const newUser: UserProfile = {
      id: 'renter-' + Date.now().toString(36),
      name: name.trim() || 'Verified Renter',
      email: email.trim() || 'renter@example.ph',
      phone: phone?.trim() || '+63 917 000 0000',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      role: 'renter',
      isHost: false,
      savedListingIds: Array.from(new Set(guestSaves)), // Merge guest saves without duplicates!
      createdAt: new Date().toISOString(),
      privacyPreferences: {
        sharePhoneWithHost: true,
        allowLocationTracking: true,
      },
    };
    this.setCurrentUser(newUser);
    return newUser;
  }

  public upgradeToHost(propertyIntro?: string): UserProfile {
    const current = this.getCurrentUser();
    const updated: UserProfile = {
      ...current,
      role: 'host',
      isHost: true,
    };
    this.setCurrentUser(updated);
    this.recordAudit({
      actorId: updated.id,
      actorName: updated.name,
      actorRole: updated.role,
      action: 'UPGRADE_TO_HOST',
      targetId: updated.id,
      targetType: 'user',
      details: `Renter ${updated.name} upgraded account to Host capability. ${propertyIntro || ''}`,
    });
    return updated;
  }

  // Saved Listings (Guest & Synced)
  public getGuestSavedIds(): string[] {
    return this.get<string[]>(STORAGE_KEYS.GUEST_SAVES, []);
  }

  public toggleSaveListing(listingId: string): { isSaved: boolean; allSavedIds: string[] } {
    const user = this.getCurrentUser();
    if (user.role === 'guest') {
      const currentSaves = this.getGuestSavedIds();
      const exists = currentSaves.includes(listingId);
      const updated = exists ? currentSaves.filter(id => id !== listingId) : [...currentSaves, listingId];
      this.set(STORAGE_KEYS.GUEST_SAVES, updated);
      return { isSaved: !exists, allSavedIds: updated };
    } else {
      const exists = user.savedListingIds.includes(listingId);
      const updated = exists ? user.savedListingIds.filter(id => id !== listingId) : [...user.savedListingIds, listingId];
      const updatedUser = { ...user, savedListingIds: updated };
      this.setCurrentUser(updatedUser);
      return { isSaved: !exists, allSavedIds: updated };
    }
  }

  public getSavedListingIds(): string[] {
    const user = this.getCurrentUser();
    if (user.role === 'guest') {
      return this.getGuestSavedIds();
    }
    return user.savedListingIds || [];
  }

  // Listings (with role-based access control)
  public getListings(userRole: UserRole, currentUserId?: string): BoardingHouseListing[] {
    const all = this.get<BoardingHouseListing[]>(STORAGE_KEYS.LISTINGS, []);

    if (userRole === 'admin') {
      // Admins see everything, including private verification data
      return all;
    }

    if (userRole === 'host') {
      // Hosts see all approved listings PLUS their own listings in any state (draft, pending, needs_changes, suspended)
      return all.filter(item => item.status === 'approved' || item.hostId === currentUserId).map(item => {
        // Redact other hosts' private verification data
        if (item.hostId !== currentUserId) {
          return this.sanitizeListingForPublic(item);
        }
        return item;
      });
    }

    // Guest and regular renters see ONLY approved listings, with sensitive private verification docs redacted
    return all.filter(item => item.status === 'approved').map(item => this.sanitizeListingForPublic(item));
  }

  public getListingById(id: string, userRole: UserRole, currentUserId?: string): BoardingHouseListing | null {
    const all = this.get<BoardingHouseListing[]>(STORAGE_KEYS.LISTINGS, []);
    const found = all.find(item => item.id === id);
    if (!found) return null;

    if (userRole === 'admin' || (userRole === 'host' && found.hostId === currentUserId)) {
      return found;
    }

    if (found.status === 'approved') {
      return this.sanitizeListingForPublic(found);
    }

    return null; // Non-approved listings are completely invisible to searchers
  }

  private sanitizeListingForPublic(listing: BoardingHouseListing): BoardingHouseListing {
    const sanitized = { ...listing };
    // Redact exact private street address and documents
    if (sanitized.privateVerification) {
      delete sanitized.privateVerification;
    }
    return sanitized;
  }

  // Create Listing Draft
  public createListingDraft(
    draftData: Omit<BoardingHouseListing, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'totalCapacity' | 'totalAvailableBeds' | 'lastAvailabilityUpdate'>,
    host: UserProfile
  ): BoardingHouseListing {
    const all = this.get<BoardingHouseListing[]>(STORAGE_KEYS.LISTINGS, INITIAL_LISTINGS);
    
    // Strict bed count validation: available cannot be negative, cannot exceed total beds
    const validatedRooms = draftData.rooms.map(room => {
      const occupied = Math.max(0, room.occupiedBeds);
      const total = Math.max(1, room.totalBeds);
      const available = Math.max(0, Math.min(total, total - occupied));
      return {
        ...room,
        totalBeds: total,
        occupiedBeds: occupied,
        availableBeds: available,
      };
    });

    const totalCapacity = validatedRooms.reduce((acc, r) => acc + r.totalBeds, 0);
    const totalAvailable = validatedRooms.reduce((acc, r) => acc + r.availableBeds, 0);
    const minRent = validatedRooms.length > 0 ? Math.min(...validatedRooms.map(r => r.monthlyRent)) : 0;
    const maxRent = validatedRooms.length > 0 ? Math.max(...validatedRooms.map(r => r.monthlyRent)) : 0;

    // Check anti-scam heuristic flags
    const flags: BoardingHouseListing['flags'] = {};
    if (minRent > 0 && minRent < 1200) {
      flags.unusuallyLowPrice = true;
      flags.needsHumanReview = true;
      flags.flagReason = 'Unusually low rental price (< ₱1,200/mo) detected. Requires manual admin cross-verification.';
    }

    const newListing: BoardingHouseListing = {
      ...draftData,
      id: 'bh-' + Date.now().toString(36),
      status: 'draft', // MUST START AS DRAFT
      rooms: validatedRooms,
      totalCapacity,
      totalAvailableBeds: totalAvailable,
      minMonthlyRent: minRent,
      maxMonthlyRent: maxRent,
      lastAvailabilityUpdate: new Date().toISOString(),
      flags,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    all.unshift(newListing);
    this.set(STORAGE_KEYS.LISTINGS, all);

    this.recordAudit({
      actorId: host.id,
      actorName: host.name,
      actorRole: host.role,
      action: 'CREATE_LISTING_DRAFT',
      targetId: newListing.id,
      targetType: 'listing',
      details: `Host created new draft '${newListing.title}' in ${newListing.barangay}, ${newListing.city}`,
    });

    return newListing;
  }

  // Submit Listing for Verification
  public submitForVerification(listingId: string, host: UserProfile): BoardingHouseListing {
    const all = this.get<BoardingHouseListing[]>(STORAGE_KEYS.LISTINGS, INITIAL_LISTINGS);
    const index = all.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const listing = all[index];
    if (listing.hostId !== host.id && host.role !== 'admin') {
      throw new Error('Unauthorized');
    }

    listing.status = 'pending_verification';
    listing.updatedAt = new Date().toISOString();
    all[index] = listing;
    this.set(STORAGE_KEYS.LISTINGS, all);

    this.recordAudit({
      actorId: host.id,
      actorName: host.name,
      actorRole: host.role,
      action: 'SUBMIT_FOR_VERIFICATION',
      targetId: listing.id,
      targetType: 'listing',
      details: `Submitted listing '${listing.title}' for admin document & location verification.`,
    });

    return listing;
  }

  // Update Available Beds (inline from Host Dashboard)
  public updateAvailableBeds(
    listingId: string, 
    roomId: string, 
    newAvailable: number, 
    host: UserProfile
  ): BoardingHouseListing {
    const all = this.get<BoardingHouseListing[]>(STORAGE_KEYS.LISTINGS, INITIAL_LISTINGS);
    const index = all.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const listing = all[index];
    if (listing.hostId !== host.id && host.role !== 'admin') {
      throw new Error('Unauthorized: only the host or admin can update room availability');
    }

    const roomIndex = listing.rooms.findIndex(r => r.id === roomId);
    if (roomIndex === -1) throw new Error('Room not found');

    const room = listing.rooms[roomIndex];
    // Strict non-negative and non-overflow validation
    const clampedAvailable = Math.max(0, Math.min(room.totalBeds, Math.floor(newAvailable)));
    const updatedOccupied = room.totalBeds - clampedAvailable;

    listing.rooms[roomIndex] = {
      ...room,
      availableBeds: clampedAvailable,
      occupiedBeds: updatedOccupied,
    };

    listing.totalAvailableBeds = listing.rooms.reduce((acc, r) => acc + r.availableBeds, 0);
    listing.lastAvailabilityUpdate = new Date().toISOString();
    listing.updatedAt = new Date().toISOString();

    all[index] = listing;
    this.set(STORAGE_KEYS.LISTINGS, all);

    this.recordAudit({
      actorId: host.id,
      actorName: host.name,
      actorRole: host.role,
      action: 'UPDATE_BED_AVAILABILITY',
      targetId: listing.id,
      targetType: 'listing',
      details: `Host updated room '${room.name}' availability to ${clampedAvailable} beds (Occupied: ${updatedOccupied}/${room.totalBeds}).`,
    });

    return listing;
  }

  // Admin Verification Decision
  public adminDecideVerification(
    listingId: string,
    checks: VerificationChecks,
    decision: 'approve' | 'needs_changes' | 'suspend',
    decisionNote: string,
    admin: UserProfile
  ): BoardingHouseListing {
    if (admin.role !== 'admin') {
      throw new Error('Unauthorized: only admin/moderators can review verification');
    }

    const all = this.get<BoardingHouseListing[]>(STORAGE_KEYS.LISTINGS, INITIAL_LISTINGS);
    const index = all.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const listing = all[index];
    listing.verifications = {
      ...checks,
      lastVerifiedAt: new Date().toISOString(),
      verifiedBy: admin.name,
    };

    if (decision === 'approve') {
      // Must have checked required criteria
      listing.status = 'approved';
      listing.adminChangeRequestNote = undefined;
    } else if (decision === 'needs_changes') {
      listing.status = 'needs_changes';
      listing.adminChangeRequestNote = decisionNote;
    } else if (decision === 'suspend') {
      listing.status = 'suspended';
      listing.adminChangeRequestNote = decisionNote;
    }

    listing.updatedAt = new Date().toISOString();
    all[index] = listing;
    this.set(STORAGE_KEYS.LISTINGS, all);

    this.recordAudit({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'admin',
      action: `ADMIN_DECISION_${decision.toUpperCase()}`,
      targetId: listing.id,
      targetType: 'verification',
      details: `Decision: ${decision}. Checks: Identity=${checks.hostIdentity}, Auth=${checks.authorizationToList}, Location=${checks.propertyLocation}, Details=${checks.listingDetails}. Note: ${decisionNote || 'None'}`,
    });

    return listing;
  }

  // Admin toggle suspension
  public adminToggleSuspension(listingId: string, suspend: boolean, reason: string, admin: UserProfile): BoardingHouseListing {
    if (admin.role !== 'admin') throw new Error('Unauthorized');
    const all = this.get<BoardingHouseListing[]>(STORAGE_KEYS.LISTINGS, INITIAL_LISTINGS);
    const index = all.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const listing = all[index];
    listing.status = suspend ? 'suspended' : 'approved';
    listing.adminChangeRequestNote = suspend ? reason : undefined;
    listing.updatedAt = new Date().toISOString();
    all[index] = listing;
    this.set(STORAGE_KEYS.LISTINGS, all);

    this.recordAudit({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'admin',
      action: suspend ? 'SUSPEND_LISTING' : 'UNSUSPEND_LISTING',
      targetId: listing.id,
      targetType: 'listing',
      details: `Reason: ${reason}`,
    });

    return listing;
  }

  // Inquiries
  public submitInquiry(data: Omit<Inquiry, 'id' | 'createdAt' | 'status'>): Inquiry {
    const all = this.get<Inquiry[]>(STORAGE_KEYS.INQUIRIES, INITIAL_INQUIRIES);
    const newInq: Inquiry = {
      ...data,
      id: 'inq-' + Date.now().toString(36),
      status: data.type === 'schedule_viewing' ? 'viewing_scheduled' : 'pending',
      createdAt: new Date().toISOString(),
    };
    all.unshift(newInq);
    this.set(STORAGE_KEYS.INQUIRIES, all);
    return newInq;
  }

  public getInquiriesForUser(userId: string, role: UserRole): Inquiry[] {
    const all = this.get<Inquiry[]>(STORAGE_KEYS.INQUIRIES, INITIAL_INQUIRIES);
    if (role === 'admin') return all;
    if (role === 'host') {
      return all.filter(inq => inq.hostId === userId);
    }
    return all.filter(inq => inq.renterId === userId);
  }

  public replyToInquiry(inquiryId: string, replyText: string, host: UserProfile): Inquiry {
    const all = this.get<Inquiry[]>(STORAGE_KEYS.INQUIRIES, INITIAL_INQUIRIES);
    const index = all.findIndex(i => i.id === inquiryId);
    if (index === -1) throw new Error('Inquiry not found');

    all[index].hostReply = replyText;
    all[index].status = 'replied';
    this.set(STORAGE_KEYS.INQUIRIES, all);
    return all[index];
  }

  // Reports
  public submitReport(data: Omit<ListingReport, 'id' | 'createdAt' | 'status'>): ListingReport {
    const all = this.get<ListingReport[]>(STORAGE_KEYS.REPORTS, []);
    const newReport: ListingReport = {
      ...data,
      id: 'rep-' + Date.now().toString(36),
      status: 'pending_review',
      createdAt: new Date().toISOString(),
    };
    all.unshift(newReport);
    this.set(STORAGE_KEYS.REPORTS, all);

    this.recordAudit({
      actorId: data.reporterId,
      actorName: data.reporterName || 'Renter',
      actorRole: 'renter',
      action: 'SUBMIT_LISTING_REPORT',
      targetId: data.listingId,
      targetType: 'report',
      details: `Reported listing '${data.listingTitle}' for '${data.reason}'. Details: ${data.details}`,
    });

    return newReport;
  }

  public getReports(userRole: UserRole): ListingReport[] {
    if (userRole !== 'admin') return [];
    return this.get<ListingReport[]>(STORAGE_KEYS.REPORTS, []);
  }

  public resolveReport(
    reportId: string, 
    action: 'suspend_listing' | 'dismiss', 
    note: string, 
    admin: UserProfile
  ): void {
    if (admin.role !== 'admin') throw new Error('Unauthorized');
    const all = this.get<ListingReport[]>(STORAGE_KEYS.REPORTS, []);
    const index = all.findIndex(r => r.id === reportId);
    if (index === -1) return;

    all[index].status = action === 'suspend_listing' ? 'action_taken' : 'dismissed';
    all[index].adminDecisionNote = note;
    all[index].resolvedAt = new Date().toISOString();
    this.set(STORAGE_KEYS.REPORTS, all);

    if (action === 'suspend_listing') {
      this.adminToggleSuspension(all[index].listingId, true, `Suspended following report (${all[index].reason}): ${note}`, admin);
    }

    this.recordAudit({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'admin',
      action: 'RESOLVE_REPORT',
      targetId: reportId,
      targetType: 'report',
      details: `Action: ${action}. Note: ${note}`,
    });
  }

  // Audit Logs
  public getAuditLogs(userRole: UserRole): AuditLog[] {
    if (userRole !== 'admin') return [];
    return this.get<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
  }

  public recordAudit(log: Omit<AuditLog, 'id' | 'timestamp'>): void {
    const all = this.get<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
    const newEntry: AuditLog = {
      ...log,
      id: 'audit-' + Date.now().toString(36),
      timestamp: new Date().toISOString(),
    };
    all.unshift(newEntry);
    this.set(STORAGE_KEYS.AUDIT_LOGS, all);
  }

  // Reset demo data
  public resetToDefaultSeeds(): void {
    this.set(STORAGE_KEYS.LISTINGS, []);
    this.set(STORAGE_KEYS.INQUIRIES, INITIAL_INQUIRIES);
    this.set(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
    this.set(STORAGE_KEYS.REPORTS, []);
    this.set(STORAGE_KEYS.GUEST_SAVES, []);
    this.setCurrentUser(DEMO_USERS.guest);
  }
}

export const storageService = new StorageService();
// Run init
storageService.init();
