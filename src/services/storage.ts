import { 
  BoardingHouseListing, 
  UserProfile, 
  UserRole, 
  Inquiry, 
  ListingReport, 
  AuditLog, 
  VerificationChecks,
  ListingStatus,
  RoomType
} from '../types';
import { supabase, supabaseUrl } from '../lib/supabaseClient';
import {
  mapListingFromSupabase,
  mapListingToSupabase,
  mapInquiryFromSupabase,
  mapInquiryToSupabase,
  mapReportFromSupabase,
  mapReportToSupabase,
  mapReportStatusToDb,
  mapAuditLogFromSupabase,
  mapAuditLogToSupabase,
  mapProfileFromSupabase,
  mapProfileToSupabase,
  isValidUuid,
} from './mappers';
import { saveUserToSupabase, checkAdminMembership } from './userService';
import { uploadDataUrlToStorage } from './storageService';
import { updateListing, deleteListing } from './listingService';
import { createNotification } from './notificationService';
import { sendMessage } from './messageService';
import { CHARACTER_AVATARS } from '../utils/characterAvatars';
import { formatCapitalizedName } from '../utils/nameFormatter';

// Re-export specific services
export * from './profileService';
export * from './userService';
export * from './listingService';
export * from './inquiryService';
export * from './messageService';
export * from './notificationService';
export * from './verificationDocumentService';
export * from './reportService';
export * from './auditService';
export * from './storageService';
export * from './phoneVerificationService';

const SUPABASE_PROJECT_MARKER_KEY = 'balayinn_supabase_project_url';

// Purge browser-cached records from any previous Supabase project so old database rows never leak through
if (typeof window !== 'undefined') {
  try {
    const storedUrl = localStorage.getItem(SUPABASE_PROJECT_MARKER_KEY);
    if (storedUrl !== supabaseUrl) {
      localStorage.removeItem('balayinn_custom_listings');
      localStorage.removeItem('balayinn_inquiries');
      localStorage.removeItem('balayinn_reports');
      localStorage.removeItem('balayinn_current_user');
      localStorage.setItem(SUPABASE_PROJECT_MARKER_KEY, supabaseUrl);
    }
  } catch {}
}

export const GUEST_USER_PROFILE: UserProfile = {
  id: 'guest',
  name: 'Guest Explorer',
  email: '',
  role: 'guest',
  isHost: false,
  avatar: CHARACTER_AVATARS[0].svgDataUri,
  characterId: 'student-maria',
  isPhoneVerified: false,
  savedListingIds: [],
  createdAt: new Date().toISOString(),
  privacyPreferences: {
    sharePhoneWithHost: false,
    allowLocationTracking: true,
  },
};

export const DEMO_USERS: Record<UserRole, UserProfile> = {
  guest: GUEST_USER_PROFILE,
  renter: {
    id: 'renter-maria',
    name: 'Maria Santos',
    email: 'maria.santos@cebudemo.ph',
    phone: '+63 917 234 5678',
    isPhoneVerified: true,
    avatar: CHARACTER_AVATARS[0].svgDataUri,
    characterId: 'student-maria',
    role: 'renter',
    isHost: false,
    savedListingIds: [],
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
    isPhoneVerified: true,
    avatar: CHARACTER_AVATARS[1].svgDataUri,
    characterId: 'host-carlos',
    role: 'host',
    isHost: true,
    savedListingIds: [],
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
    avatar: CHARACTER_AVATARS[6].svgDataUri,
    characterId: 'admin-desk',
    isPhoneVerified: true,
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

const generateUuid = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const logSupabaseWriteError = (context: string, result: { error?: any } | null | undefined) => {
  if (result?.error) {
    console.warn(`[Supabase ${context}]`, result.error.message || result.error);
  }
};

class SupabaseStorageAdapter {
  private currentUser: UserProfile = (() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('balayinn_current_user');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.role && parsed.role !== 'guest') {
            return parsed;
          }
        }
      } catch {}
    }
    return GUEST_USER_PROFILE;
  })();
  private listingsCache: BoardingHouseListing[] = (() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('balayinn_custom_listings');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {}
    }
    return [];
  })();
  private inquiriesCache: Inquiry[] = (() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('balayinn_inquiries');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            return parsed;
          }
        }
      } catch {}
    }
    return [];
  })();
  private reportsCache: ListingReport[] = (() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('balayinn_reports');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            return parsed;
          }
        }
      } catch {}
    }
    return [];
  })();
  private auditLogsCache: AuditLog[] = [];
  private guestSavedIds: string[] = [];
  private isInitialized = false;

  public saveListingsLocally(): void {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('balayinn_custom_listings', JSON.stringify(this.listingsCache));
      } catch {}
    }
  }

  public saveInquiriesLocally(): void {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('balayinn_inquiries', JSON.stringify(this.inquiriesCache));
      } catch {}
    }
  }

  public saveReportsLocally(): void {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('balayinn_reports', JSON.stringify(this.reportsCache));
      } catch {}
    }
  }

  public async init(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    // Load any remembered active user first
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('balayinn_current_user');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.role && parsed.role !== 'guest') {
            this.currentUser = parsed;
          }
        }
      } catch {}
    }

    try {
      // 1. Sync session from Supabase Auth, public.user_profiles, and public.admin_users
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const [{ data: profileRow }, isAdminMember] = await Promise.all([
          supabase
            .from('user_profiles')
            .select('*')
            .eq('user_id', session.user.id)
            .maybeSingle(),
          checkAdminMembership(session.user.id),
        ]);

        const appMetaAdmin =
          String(session.user.app_metadata?.role || '').trim().toLowerCase() === 'admin' ||
          session.user.app_metadata?.is_admin === true;

        if (profileRow) {
          const mapped = mapProfileFromSupabase(profileRow);
          if (isAdminMember || appMetaAdmin || profileRow.is_admin === true) {
            mapped.role = 'admin';
            mapped.isHost = false;
          }
          this.currentUser = {
            ...mapped,
            id: session.user.id,
            avatar:
              mapped.avatar ||
              (mapped.role === 'host'
                ? CHARACTER_AVATARS[1].svgDataUri
                : CHARACTER_AVATARS[0].svgDataUri),
            characterId: mapped.characterId || (mapped.role === 'host' ? 'host-carlos' : 'student-maria'),
            isPhoneVerified: Boolean(session.user.phone_confirmed_at || mapped.isPhoneVerified),
            isEmailVerified: Boolean(mapped.isEmailVerified),
          };
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('balayinn_current_user', JSON.stringify(this.currentUser));
            } catch {}
          }
        } else {
          const rawRole = sessionStorage.getItem('selectedRole') as UserRole | null;
          const selectedRole: UserRole =
            isAdminMember || appMetaAdmin
              ? 'admin'
              : rawRole === 'host'
              ? 'host'
              : 'renter';
          const name =
            session.user.user_metadata?.full_name ||
            session.user.user_metadata?.name ||
            session.user.email?.split('@')[0] ||
            'User';
          const email_ad = session.user.email || '';
          const contact_no = session.user.phone || session.user.user_metadata?.phone || '';

          this.currentUser = {
            id: session.user.id,
            name: formatCapitalizedName(name),
            email: email_ad,
            phone: contact_no,
            isPhoneVerified: Boolean(session.user.phone_confirmed_at),
            isEmailVerified: false,
            role: selectedRole,
            isHost: selectedRole === 'host',
            savedListingIds: [],
            createdAt: new Date().toISOString(),
            privacyPreferences: { sharePhoneWithHost: true, allowLocationTracking: true },
          };

          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('balayinn_current_user', JSON.stringify(this.currentUser));
            } catch {}
          }

          if (email_ad) {
            saveUserToSupabase({
              user_id: session.user.id,
              name,
              contact_no,
              email_ad,
              role: selectedRole,
            }).catch(() => {});
          }
        }
      }

      // 2. Fetch live properties from Supabase
      await this.refreshListingsFromSupabase();

      // 3. Fetch viewing requests, reports & audit logs if authenticated
      if (this.currentUser.role !== 'guest') {
        await this.refreshInquiriesFromSupabase();
      }
      if (this.currentUser.role === 'admin') {
        await this.refreshReportsFromSupabase();
        await this.refreshAuditLogsFromSupabase();
      }
    } catch (err) {
      console.warn('Supabase storage init notice:', err);
    }
  }

  public async refreshListingsFromSupabase(): Promise<BoardingHouseListing[]> {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const liveListings = data.map((row) => mapListingFromSupabase(row));
        this.listingsCache = liveListings;
        this.saveListingsLocally();
      }
      return this.listingsCache;
    } catch (e) {
      console.warn('refreshListingsFromSupabase error:', e);
      return this.listingsCache;
    }
  }

  public async refreshInquiriesFromSupabase(): Promise<Inquiry[]> {
    try {
      let query = supabase
        .from('viewing_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (this.currentUser.role === 'host') {
        const hostPropertyIds = this.listingsCache
          .filter(
            (l) =>
              l.hostId === this.currentUser.id ||
              l.ownerId === this.currentUser.id ||
              l.posterId === this.currentUser.id
          )
          .map((l) => l.id)
          .filter((id) => isValidUuid(id));

        if (hostPropertyIds.length === 0) {
          this.inquiriesCache = [];
          this.saveInquiriesLocally();
          return [];
        }
        query = query.in('property_id', hostPropertyIds);
      } else if (this.currentUser.role === 'renter' && isValidUuid(this.currentUser.id)) {
        query = query.eq('user_id', this.currentUser.id);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        const listingLookup = new Map(this.listingsCache.map((l) => [l.id, l]));
        this.inquiriesCache = data.map((row) => {
          const listing = listingLookup.get(row.property_id);
          return mapInquiryFromSupabase(row, {
            title: listing?.title,
            address: listing ? `${listing.barangay}, ${listing.city}` : undefined,
            hostId: listing?.hostId,
          });
        });
        this.saveInquiriesLocally();
      }
      return this.inquiriesCache;
    } catch {
      return this.inquiriesCache;
    }
  }

  public async refreshReportsFromSupabase(): Promise<ListingReport[]> {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('refreshReportsFromSupabase error:', error.message);
      } else if (data) {
        this.reportsCache = data.map(mapReportFromSupabase);
      }
      return this.reportsCache;
    } catch (err) {
      console.warn('refreshReportsFromSupabase exception:', err);
      return this.reportsCache;
    }
  }

  public async refreshAuditLogsFromSupabase(): Promise<AuditLog[]> {
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        console.warn('refreshAuditLogsFromSupabase error:', error.message);
      } else if (data) {
        this.auditLogsCache = data.map(mapAuditLogFromSupabase);
      }
      return this.auditLogsCache;
    } catch (err) {
      console.warn('refreshAuditLogsFromSupabase exception:', err);
      return this.auditLogsCache;
    }
  }

  // User Profile
  public getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  public setCurrentUser(user: UserProfile, skipRemoteUpsert = false): void {
    if (user && user.name) {
      user.name = formatCapitalizedName(user.name);
    }
    this.currentUser = user;
    if (typeof window !== 'undefined') {
      try {
        if (!user || user.role === 'guest' || user.id === 'guest') {
          localStorage.removeItem('balayinn_current_user');
        } else {
          localStorage.setItem('balayinn_current_user', JSON.stringify(user));
        }
      } catch {}
    }
    if (!skipRemoteUpsert && user.id !== 'guest' && user.role !== 'guest' && isValidUuid(user.id)) {
      supabase
        .from('user_profiles')
        .upsert(mapProfileToSupabase(user), { onConflict: 'user_id' })
        .then((res) => logSupabaseWriteError('user_profiles.upsert', res));
    }
  }

  public switchDemoRole(role: UserRole): UserProfile {
    const user = { ...DEMO_USERS[role] };
    if (user.name) {
      user.name = formatCapitalizedName(user.name);
    }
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
    const capitalized = formatCapitalizedName(name.trim()) || 'Verified Renter';
    const newUser: UserProfile = {
      id: 'renter-' + Date.now().toString(36),
      name: capitalized,
      email: email.trim() || 'renter@example.ph',
      phone: phone?.trim() || '',
      isPhoneVerified: false,
      avatar: CHARACTER_AVATARS[0].svgDataUri,
      characterId: 'student-maria',
      role: 'renter',
      isHost: false,
      savedListingIds: Array.from(new Set(this.guestSavedIds)),
      createdAt: new Date().toISOString(),
      privacyPreferences: {
        sharePhoneWithHost: true,
        allowLocationTracking: true,
      },
    };
    this.setCurrentUser(newUser);
    return newUser;
  }

  public signInAsHost(name: string, phone: string, email?: string): UserProfile {
    const capitalized = formatCapitalizedName(name.trim()) || 'Boarding House Host';
    const newUser: UserProfile = {
      id: 'host-' + Date.now().toString(36),
      name: capitalized,
      email: email?.trim() || 'host@balayinn.ph',
      phone: phone.trim() || '',
      isPhoneVerified: false,
      avatar: CHARACTER_AVATARS[1].svgDataUri,
      characterId: 'host-carlos',
      role: 'host',
      isHost: true,
      savedListingIds: [],
      createdAt: new Date().toISOString(),
      privacyPreferences: {
        sharePhoneWithHost: true,
        allowLocationTracking: true,
      },
    };
    this.setCurrentUser(newUser);
    return newUser;
  }

  public updateUserProfile(updates: Partial<UserProfile>, skipRemoteUpsert = false): UserProfile {
    if (updates.name) {
      updates.name = formatCapitalizedName(updates.name);
    }
    const updated: UserProfile = {
      ...this.currentUser,
      ...updates,
      privacyPreferences: {
        ...this.currentUser.privacyPreferences,
        ...(updates.privacyPreferences || {}),
      },
    };
    this.setCurrentUser(updated, skipRemoteUpsert);
    if (!skipRemoteUpsert) {
      this.recordAudit({
        actorId: updated.id,
        actorName: updated.name,
        actorRole: updated.role,
        action: 'UPDATE_PROFILE',
        targetId: updated.id,
        targetType: 'user',
        details: 'User updated profile information',
      });
    }
    return updated;
  }

  public deleteUserProfile(): UserProfile {
    const current = this.currentUser;
    this.recordAudit({
      actorId: current.id,
      actorName: current.name,
      actorRole: current.role,
      action: 'DELETE_PROFILE',
      targetId: current.id,
      targetType: 'user',
      details: `User deleted account profile: ${current.name} (${current.role})`,
    });

    if (current.id !== 'guest') {
      supabase
        .from('user_profiles')
        .delete()
        .eq('user_id', current.id)
        .then((res) => logSupabaseWriteError('user_profiles.delete', res));
    }

    this.guestSavedIds = [];
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('balayinn_current_user');
      } catch {}
    }
    this.currentUser = GUEST_USER_PROFILE;
    return GUEST_USER_PROFILE;
  }

  public upgradeToHost(propertyIntro?: string): UserProfile {
    const updated: UserProfile = {
      ...this.currentUser,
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

  // Saved Listings
  public getGuestSavedIds(): string[] {
    return this.guestSavedIds;
  }

  public toggleSaveListing(listingId: string): { isSaved: boolean; allSavedIds: string[] } {
    if (this.currentUser.role === 'guest') {
      const exists = this.guestSavedIds.includes(listingId);
      this.guestSavedIds = exists 
        ? this.guestSavedIds.filter(id => id !== listingId) 
        : [...this.guestSavedIds, listingId];
      return { isSaved: !exists, allSavedIds: this.guestSavedIds };
    } else {
      const exists = this.currentUser.savedListingIds.includes(listingId);
      const updated = exists 
        ? this.currentUser.savedListingIds.filter(id => id !== listingId) 
        : [...this.currentUser.savedListingIds, listingId];
      this.currentUser = { ...this.currentUser, savedListingIds: updated };
      
      // Sync saved listing IDs directly with user_profiles.saved_listing_ids jsonb
      supabase
        .from('user_profiles')
        .update({ saved_listing_ids: updated, updated_at: new Date().toISOString() })
        .eq('user_id', this.currentUser.id)
        .then((res) => logSupabaseWriteError('user_profiles.saved_listing_ids', res));

      return { isSaved: !exists, allSavedIds: updated };
    }
  }

  public getSavedListingIds(): string[] {
    if (this.currentUser.role === 'guest') {
      return this.guestSavedIds;
    }
    return this.currentUser.savedListingIds || [];
  }

  // Listings Query with RBAC & cross-role persistence
  public getListings(userRole: UserRole, _currentUserId?: string): BoardingHouseListing[] {
    const all = this.listingsCache;

    if (userRole === 'admin') {
      return all;
    }

    if (userRole === 'host') {
      // Host sees all properties so they can monitor their properties and market
      return all;
    }

    // Public Guest & Renter:
    // Can view all real properties (both approved and newly added unverified properties)
    return all.filter(item => !item.isIllustrativeDemo || item.status === 'approved');
  }

  public getListingById(id: string, _userRole: UserRole, _currentUserId?: string): BoardingHouseListing | null {
    const found = this.listingsCache.find(item => item.id === id);
    return found || null;
  }

  public setListingsCache(listings: BoardingHouseListing[]): void {
    this.listingsCache = listings;
    this.saveListingsLocally();
  }

  public setLiveScrapedListings(listings: BoardingHouseListing[]): void {
    if (!Array.isArray(listings) || listings.length === 0) return;
    const existingIds = new Set(this.listingsCache.map(l => l.id));
    const newItems = listings.filter(l => !existingIds.has(l.id));
    this.listingsCache = [...this.listingsCache, ...newItems];
    this.saveListingsLocally();
  }

  // Create Listing Draft in Supabase (Status defaults to 'unverified')
  public async createListingDraft(
    draftData: Omit<BoardingHouseListing, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'totalCapacity' | 'totalAvailableBeds' | 'lastAvailabilityUpdate'>,
    host: UserProfile,
    initialStatus: ListingStatus = 'unverified'
  ): Promise<{ listing: BoardingHouseListing; supabaseSuccess: boolean; error?: string }> {
    const validatedRooms = draftData.rooms.map(room => {
      const occupied = Math.max(0, room.occupiedBeds);
      const total = Math.max(1, room.totalBeds);
      const available = Math.max(0, Math.min(total, total - occupied));
      return { ...room, totalBeds: total, occupiedBeds: occupied, availableBeds: available };
    });

    const totalCapacity = validatedRooms.reduce((acc, r) => acc + r.totalBeds, 0);
    const totalAvailable = validatedRooms.reduce((acc, r) => acc + r.availableBeds, 0);
    const minRent = validatedRooms.length > 0 ? Math.min(...validatedRooms.map(r => r.monthlyRent)) : 0;
    const maxRent = validatedRooms.length > 0 ? Math.max(...validatedRooms.map(r => r.monthlyRent)) : 0;

    // Standard UUID format compatible with both UUID and TEXT PostgreSQL columns
    const generatedId = generateUuid();

    const newListing: BoardingHouseListing = {
      ...draftData,
      id: generatedId,
      status: initialStatus,
      isIllustrativeDemo: false,
      rooms: validatedRooms,
      totalCapacity,
      totalAvailableBeds: totalAvailable,
      minMonthlyRent: minRent,
      maxMonthlyRent: maxRent,
      lastAvailabilityUpdate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Unshift to local cache and save immediately to localStorage for cross-role persistence
    this.listingsCache = [newListing, ...this.listingsCache.filter(l => l.id !== newListing.id)];
    this.saveListingsLocally();

    let supabaseSuccess = false;
    let supabaseErrorMsg: string | undefined;

    try {
      // Upload any base64 data URLs to Supabase Storage bucket 'listing-photos' before saving to properties.image_urls
      if (newListing.photos.length > 0) {
        const finalPhotoUrls: string[] = [];
        for (let i = 0; i < newListing.photos.length; i++) {
          const uploadedUrl = await uploadDataUrlToStorage(newListing.photos[i], newListing.id, i);
          finalPhotoUrls.push(uploadedUrl);
        }
        newListing.photos = finalPhotoUrls;
        this.saveListingsLocally();
      }

      const dbPayload = mapListingToSupabase(newListing);
      let { data: insertedRow, error: listingError } = await supabase
        .from('properties')
        .insert(dbPayload)
        .select()
        .maybeSingle();

      if (listingError && (listingError.message.includes('check constraint') || listingError.message.includes('status'))) {
        dbPayload.status = 'UNDER_REVIEW';
        const retryRes = await supabase.from('properties').insert(dbPayload).select().maybeSingle();
        listingError = retryRes.error;
        insertedRow = retryRes.data;
      }

      if (listingError) {
        supabaseSuccess = false;
        supabaseErrorMsg = listingError.message;
        console.error('Supabase properties insert error:', listingError);
      } else {
        supabaseSuccess = true;
        if (insertedRow?.property_id && insertedRow.property_id !== newListing.id) {
          newListing.id = String(insertedRow.property_id);
          this.saveListingsLocally();
        }

        if (
          newListing.privateVerification &&
          (newListing.privateVerification.idDocumentName || newListing.privateVerification.authorizationDocName)
        ) {
          const { error: docErr } = await supabase
            .from('verification_documents')
            .insert({
              user_id: isValidUuid(host.id) ? host.id : null,
              property_id: isValidUuid(newListing.id) ? newListing.id : null,
              document_type: newListing.privateVerification.idDocumentType || 'government_id',
              document_url:
                newListing.privateVerification.idDocumentName ||
                newListing.privateVerification.authorizationDocName ||
                '',
              status: 'pending',
              admin_notes: newListing.privateVerification.notesToAdmin || null,
            });
          if (docErr) {
            console.warn('[Supabase verification_documents.insert]', docErr.message);
          }
        }
      }
    } catch (pushErr: any) {
      supabaseSuccess = false;
      supabaseErrorMsg = pushErr?.message || 'Network error connecting to Supabase';
      console.warn('Supabase push notice:', pushErr);
    }

    this.recordAudit({
      actorId: host.id,
      actorName: host.name,
      actorRole: host.role,
      action: 'CREATE_LISTING_DRAFT',
      targetId: newListing.id,
      targetType: 'listing',
      details: `Host created new listing '${newListing.title}' in ${newListing.barangay}, ${newListing.city} (Status: Unverified / Pending Verification)`,
    });

    return { listing: newListing, supabaseSuccess, error: supabaseErrorMsg };
  }

  // Submit Listing for Verification
  public async submitForVerification(listingId: string, host: UserProfile): Promise<BoardingHouseListing> {
    const index = this.listingsCache.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const listing = this.listingsCache[index];
    listing.status = 'unverified';
    listing.updatedAt = new Date().toISOString();
    this.listingsCache[index] = listing;

    try {
      if (isValidUuid(listingId)) {
        let { error } = await supabase
          .from('properties')
          .update({ status: 'pending_verification', updated_at: listing.updatedAt })
          .eq('property_id', listingId);

        if (error && (error.message.includes('check constraint') || error.message.includes('status'))) {
          await supabase
            .from('properties')
            .update({ status: 'UNDER_REVIEW', updated_at: listing.updatedAt })
            .eq('property_id', listingId);
        }
      }
    } catch (e) {
      console.warn('submitForVerification supabase notice:', e);
    }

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

  // Update Available Beds
  public updateAvailableBeds(
    listingId: string, 
    roomId: string, 
    newAvailable: number, 
    host: UserProfile
  ): BoardingHouseListing {
    const index = this.listingsCache.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const listing = this.listingsCache[index];
    const roomIndex = listing.rooms.findIndex(r => r.id === roomId);
    if (roomIndex === -1) throw new Error('Room not found');

    const room = listing.rooms[roomIndex];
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

    this.listingsCache[index] = listing;

    // Push room & bed count update to public.properties
    if (isValidUuid(listingId)) {
      supabase
        .from('properties')
        .update(mapListingToSupabase({
          totalAvailableBeds: listing.totalAvailableBeds,
          totalCapacity: listing.totalCapacity,
          rooms: listing.rooms,
          specifications: listing.specifications,
          categorySpecs: listing.categorySpecs,
        }))
        .eq('property_id', listingId)
        .then((res) => logSupabaseWriteError('properties.updateAvailableBeds', res));
    }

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

  // Mark an entire property as Already Filled (0 available beds) or Available Again (restores prior bed counts or opens 1 bed per room)
  public async setPropertyAvailability(
    listingId: string,
    markAsFull: boolean,
    host: UserProfile
  ): Promise<BoardingHouseListing> {
    const index = this.listingsCache.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const listing = { ...this.listingsCache[index] };
    const snapshotKey = `balayinn_prev_beds_${listingId}`;
    const now = new Date().toISOString();

    let updatedRooms: RoomType[];

    if (markAsFull) {
      // Save current bed counts so reopening restores the exact previous state
      try {
        const snapshot = listing.rooms.reduce<Record<string, { availableBeds: number; occupiedBeds: number }>>((acc, r) => {
          acc[r.id] = { availableBeds: r.availableBeds, occupiedBeds: r.occupiedBeds };
          return acc;
        }, {});
        localStorage.setItem(snapshotKey, JSON.stringify(snapshot));
      } catch {
        // Ignore storage quota issues
      }

      updatedRooms = listing.rooms.map((room) => ({
        ...room,
        availableBeds: 0,
        occupiedBeds: Math.max(1, room.totalBeds),
      }));
    } else {
      let savedSnapshot: Record<string, { availableBeds: number; occupiedBeds: number }> | null = null;
      try {
        const raw = localStorage.getItem(snapshotKey);
        if (raw) savedSnapshot = JSON.parse(raw);
      } catch {
        savedSnapshot = null;
      }

      updatedRooms = listing.rooms.map((room) => {
        const total = Math.max(1, room.totalBeds);
        const prev = savedSnapshot?.[room.id];
        if (prev && prev.availableBeds > 0) {
          const restoredAvail = Math.min(total, prev.availableBeds);
          return {
            ...room,
            availableBeds: restoredAvail,
            occupiedBeds: Math.max(0, total - restoredAvail),
          };
        }
        return {
          ...room,
          availableBeds: 1,
          occupiedBeds: Math.max(0, total - 1),
        };
      });

      try {
        localStorage.removeItem(snapshotKey);
      } catch {
        // Ignore
      }
    }

    const totalCapacity = updatedRooms.reduce((acc, r) => acc + Math.max(1, r.totalBeds), 0);
    const totalAvailableBeds = updatedRooms.reduce((acc, r) => acc + r.availableBeds, 0);

    listing.rooms = updatedRooms;
    listing.totalCapacity = totalCapacity;
    listing.totalAvailableBeds = totalAvailableBeds;
    listing.lastAvailabilityUpdate = now;
    listing.updatedAt = now;

    this.listingsCache[index] = listing;
    this.saveListingsLocally();

    if (isValidUuid(listingId)) {
      const res = await supabase
        .from('properties')
        .update(
          mapListingToSupabase({
            totalAvailableBeds: listing.totalAvailableBeds,
            totalCapacity: listing.totalCapacity,
            rooms: listing.rooms,
            specifications: listing.specifications,
            categorySpecs: listing.categorySpecs,
          })
        )
        .eq('property_id', listingId);
      logSupabaseWriteError('properties.setPropertyAvailability', res);
    }

    this.recordAudit({
      actorId: host.id,
      actorName: host.name,
      actorRole: host.role,
      action: markAsFull ? 'MARK_PROPERTY_FULL' : 'REOPEN_PROPERTY_AVAILABILITY',
      targetId: listing.id,
      targetType: 'listing',
      details: markAsFull
        ? `Host marked '${listing.title}' as Already Filled (0 available beds).`
        : `Host reopened '${listing.title}' as Available (${totalAvailableBeds} available beds).`,
    });

    return listing;
  }

  // Update Full Listing Details (not only beds, but all details: info, specs, rules, rooms, photos)
  public async updateListingDetails(
    listingId: string,
    updatedData: Partial<BoardingHouseListing>,
    host: UserProfile
  ): Promise<{ listing: BoardingHouseListing; supabaseSuccess: boolean; error?: string }> {
    const index = this.listingsCache.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const existing = this.listingsCache[index];
    const now = new Date().toISOString();

    let validatedRooms = existing.rooms;
    if (updatedData.rooms && Array.isArray(updatedData.rooms)) {
      validatedRooms = updatedData.rooms.map(room => {
        const total = Math.max(1, room.totalBeds);
        const occupied = Math.max(0, room.occupiedBeds || 0);
        const available = Math.max(0, Math.min(total, total - occupied));
        return {
          ...room,
          totalBeds: total,
          occupiedBeds: occupied,
          availableBeds: available,
        };
      });
    }

    const totalCapacity = validatedRooms.reduce((acc, r) => acc + r.totalBeds, 0);
    const totalAvailable = validatedRooms.reduce((acc, r) => acc + r.availableBeds, 0);
    const minRent = validatedRooms.length > 0 ? Math.min(...validatedRooms.map(r => r.monthlyRent)) : existing.minMonthlyRent;
    const maxRent = validatedRooms.length > 0 ? Math.max(...validatedRooms.map(r => r.monthlyRent)) : existing.maxMonthlyRent;

    const mergedListing: BoardingHouseListing = {
      ...existing,
      ...updatedData,
      rooms: validatedRooms,
      totalCapacity,
      totalAvailableBeds: totalAvailable,
      minMonthlyRent: minRent,
      maxMonthlyRent: maxRent,
      lastAvailabilityUpdate: now,
      updatedAt: now,
    };

    // Update local cache & localStorage
    this.listingsCache[index] = mergedListing;
    this.saveListingsLocally();

    let supabaseSuccess = false;
    let supabaseErrorMsg: string | undefined;

    try {
      await updateListing(listingId, {
        listing: mergedListing,
        rooms: validatedRooms,
        photos: mergedListing.photos,
      });
      supabaseSuccess = true;
    } catch (err: any) {
      console.warn('updateListingDetails Supabase notice:', err);
      supabaseSuccess = false;
      supabaseErrorMsg = err?.message || 'Failed to sync update with Supabase';
    }

    this.recordAudit({
      actorId: host.id,
      actorName: host.name,
      actorRole: host.role,
      action: 'UPDATE_LISTING_DETAILS',
      targetId: listingId,
      targetType: 'listing',
      details: `Host updated details for property '${mergedListing.title}' (${validatedRooms.length} rooms, ${totalAvailable} beds available).`,
    });

    return { listing: mergedListing, supabaseSuccess, error: supabaseErrorMsg };
  }

  // Delete Listing Permanently
  public async deleteListing(
    listingId: string, 
    actor: UserProfile
  ): Promise<{ success: boolean; error?: string }> {
    const index = this.listingsCache.findIndex(item => item.id === listingId);
    const listingTitle = index !== -1 ? this.listingsCache[index].title : listingId;

    // Remove from local cache immediately
    this.listingsCache = this.listingsCache.filter(item => item.id !== listingId);
    this.saveListingsLocally();

    let supabaseSuccess = true;
    let supabaseErrorMsg: string | undefined;

    try {
      await deleteListing(listingId);
    } catch (err: any) {
      console.warn('Supabase deleteListing notice:', err);
      supabaseSuccess = false;
      supabaseErrorMsg = err?.message || 'Failed to delete on Supabase';
    }

    this.recordAudit({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'DELETE_LISTING',
      targetId: listingId,
      targetType: 'listing',
      details: `User ${actor.name} (${actor.role}) deleted property '${listingTitle}' (ID: ${listingId}).`,
    });

    return { success: true, error: supabaseErrorMsg };
  }

  // Admin Verification Decision (Pushes approved or needs_changes directly to Supabase)
  public async adminDecideVerification(
    listingId: string,
    checks: VerificationChecks,
    decision: 'approve' | 'needs_changes' | 'suspend',
    decisionNote: string,
    admin: UserProfile
  ): Promise<BoardingHouseListing> {
    const index = this.listingsCache.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const previousListing = { ...this.listingsCache[index], verifications: { ...this.listingsCache[index].verifications } };
    const listing = { ...this.listingsCache[index] };
    listing.verifications = {
      ...checks,
      lastVerifiedAt: new Date().toISOString(),
      verifiedBy: admin.name,
    };

    let newStatus: ListingStatus = 'approved';
    if (decision === 'approve') {
      newStatus = 'approved';
      listing.adminChangeRequestNote = undefined;
    } else if (decision === 'needs_changes') {
      newStatus = 'needs_changes';
      listing.adminChangeRequestNote = decisionNote;
    } else if (decision === 'suspend') {
      newStatus = 'suspended';
      listing.adminChangeRequestNote = decisionNote;
    }

    listing.status = newStatus;
    listing.updatedAt = new Date().toISOString();

    if (isValidUuid(listingId)) {
      const updatePayload: Record<string, any> = {
        status: newStatus,
        identity_submitted: Boolean(checks.hostIdentity),
        is_poster_authorized: Boolean(checks.authorizationToList),
        property_visited: Boolean(checks.propertyLocation),
        property_docs_reviewed: Boolean(checks.listingDetails),
        verification_level: [
          checks.hostIdentity,
          checks.authorizationToList,
          checks.propertyLocation,
          checks.listingDetails,
        ].filter(Boolean).length,
        admin_review_note: listing.adminChangeRequestNote || null,
        reviewed_at: listing.updatedAt,
        updated_at: listing.updatedAt,
      };
      if (isValidUuid(admin.id)) {
        updatePayload.reviewed_by = admin.id;
      }
      if (decision === 'suspend') {
        updatePayload.suspension_reason = decisionNote || null;
      } else if (decision === 'approve') {
        updatePayload.suspension_reason = null;
      }
      const { error } = await supabase
        .from('properties')
        .update(updatePayload)
        .eq('property_id', listingId);

      if (error) {
        this.listingsCache[index] = previousListing;
        throw new Error(`Could not save verification decision: ${error.message}`);
      }
    }

    this.listingsCache[index] = listing;
    this.saveListingsLocally();

    // Notify host in the app about the admin decision
    if (isValidUuid(listing.hostId)) {
      const notifTitle =
        decision === 'approve'
          ? 'Your Property Is Now Live'
          : decision === 'needs_changes'
          ? 'Changes Requested for Your Listing'
          : 'Listing Suspended';
      const notifMessage =
        decision === 'approve'
          ? `"${listing.title}" passed verification and is now live for renters.`
          : decision === 'needs_changes'
          ? `Admin requested updates for "${listing.title}".${decisionNote ? ` Note: ${decisionNote}` : ''}`
          : `"${listing.title}" has been suspended.${decisionNote ? ` Reason: ${decisionNote}` : ''}`;

      createNotification({
        userId: listing.hostId,
        propertyId: listing.id,
        senderId: isValidUuid(admin.id) ? admin.id : undefined,
        recipientRole: 'host',
        title: notifTitle,
        message: notifMessage,
        category: 'VERIFICATION',
      }).catch((err) => console.warn('[Admin decision notification]', err));
    }

    await this.recordAudit({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'admin',
      action: `ADMIN_DECISION_${decision.toUpperCase()}`,
      targetId: listing.id,
      targetType: 'verification',
      details: `Admin ${admin.name} marked listing '${listing.title}' as ${newStatus.toUpperCase()}.${decisionNote ? ` Note: ${decisionNote}` : ''}`,
    });

    return listing;
  }

  // Admin toggle suspension
  public async adminToggleSuspension(
    listingId: string,
    suspend: boolean,
    reason: string,
    admin: UserProfile
  ): Promise<BoardingHouseListing> {
    const index = this.listingsCache.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const previousListing = { ...this.listingsCache[index] };
    const listing = { ...this.listingsCache[index] };
    listing.status = suspend ? 'suspended' : 'approved';
    listing.adminChangeRequestNote = suspend ? reason : undefined;
    listing.updatedAt = new Date().toISOString();

    if (isValidUuid(listingId)) {
      const { error } = await supabase
        .from('properties')
        .update({
          status: listing.status,
          admin_review_note: listing.adminChangeRequestNote || null,
          suspension_reason: suspend ? reason : null,
          reviewed_by: isValidUuid(admin.id) ? admin.id : null,
          reviewed_at: listing.updatedAt,
          updated_at: listing.updatedAt,
        })
        .eq('property_id', listingId);

      if (error) {
        this.listingsCache[index] = previousListing;
        throw new Error(`Could not update listing status: ${error.message}`);
      }
    }

    this.listingsCache[index] = listing;
    this.saveListingsLocally();

    if (isValidUuid(listing.hostId)) {
      createNotification({
        userId: listing.hostId,
        propertyId: listing.id,
        senderId: isValidUuid(admin.id) ? admin.id : undefined,
        recipientRole: 'host',
        title: suspend ? 'Listing Suspended' : 'Listing Reactivated',
        message: suspend
          ? `"${listing.title}" was suspended.${reason ? ` Reason: ${reason}` : ''}`
          : `"${listing.title}" is live again for renters.`,
        category: 'VERIFICATION',
      }).catch((err) => console.warn('[Suspension notification]', err));
    }

    await this.recordAudit({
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
    const localId = generateUuid();
    const newInq: Inquiry = {
      ...data,
      id: localId,
      status: data.type === 'schedule_viewing' ? 'viewing_scheduled' : 'pending',
      createdAt: new Date().toISOString(),
    };
    this.inquiriesCache.unshift(newInq);
    this.saveInquiriesLocally();

    if (isValidUuid(newInq.listingId)) {
      supabase
        .from('viewing_requests')
        .insert(mapInquiryToSupabase(newInq))
        .select('id')
        .maybeSingle()
        .then((res) => {
          logSupabaseWriteError('viewing_requests.insert', res);
          if (res?.data?.id && res.data.id !== localId) {
            const idx = this.inquiriesCache.findIndex((i) => i.id === localId);
            if (idx !== -1) {
              this.inquiriesCache[idx] = { ...this.inquiriesCache[idx], id: String(res.data.id) };
              this.saveInquiriesLocally();
            }
          }
        });

      createNotification({
        userId: isValidUuid(newInq.hostId) ? newInq.hostId : undefined,
        propertyId: newInq.listingId,
        senderId: newInq.renterId,
        recipientRole: 'host',
        title: newInq.type === 'schedule_viewing' ? 'New Viewing Request' : 'New Property Inquiry',
        message: `${newInq.renterName} sent a request for "${newInq.listingTitle}".`,
        category: newInq.type === 'schedule_viewing' ? 'VIEWING_REQUEST' : 'MESSAGE',
      }).catch((err) => console.warn('[Notification insert]', err));
    }
    return newInq;
  }

  public getInquiriesForUser(userId: string, role: UserRole): Inquiry[] {
    if (role === 'admin') return this.inquiriesCache;
    if (role === 'host') {
      const hostListingIds = new Set(
        this.listingsCache
          .filter(
            (l) =>
              l.hostId === userId ||
              l.ownerId === userId ||
              l.posterId === userId ||
              l.hostId === this.currentUser.id ||
              l.ownerId === this.currentUser.id
          )
          .map((l) => l.id)
      );

      return this.inquiriesCache.filter(
        (inq) =>
          inq.hostId === userId ||
          inq.hostId === this.currentUser.id ||
          (inq.listingId && hostListingIds.has(inq.listingId))
      );
    }

    // For renter: strictly return only inquiries belonging to this user
    return this.inquiriesCache.filter(
      (inq) =>
        inq.renterId === userId ||
        Boolean(
          this.currentUser.email &&
            inq.renterEmail &&
            inq.renterEmail.toLowerCase() === this.currentUser.email.toLowerCase()
        )
    );
  }

  public confirmStay(
    inquiryId: string, 
    host: UserProfile, 
    roomChoiceId?: string
  ): { inquiry: Inquiry; listing?: BoardingHouseListing } {
    const inqIndex = this.inquiriesCache.findIndex(i => i.id === inquiryId);
    if (inqIndex === -1) throw new Error('Inquiry not found');

    const inq = this.inquiriesCache[inqIndex];
    inq.status = 'stay_confirmed';
    inq.stayConfirmedAt = new Date().toISOString();
    inq.renterNotified = true;
    inq.renterNotificationMessage = `Congratulations! The host has confirmed your stay for "${inq.listingTitle}". 1 bed has been officially reserved for you.`;
    inq.updatedAt = new Date().toISOString();

    let affectedListing: BoardingHouseListing | undefined;

    // Find property listing to deduct bed
    const listingIndex = this.listingsCache.findIndex(l => l.id === inq.listingId);
    if (listingIndex !== -1) {
      const listing = this.listingsCache[listingIndex];
      let targetRoom = roomChoiceId 
        ? listing.rooms.find(r => r.id === roomChoiceId)
        : listing.rooms.find(r => r.availableBeds > 0) || listing.rooms[0];

      if (targetRoom) {
        // Deduct 1 bed from vacancy
        targetRoom.availableBeds = Math.max(0, targetRoom.availableBeds - 1);
        targetRoom.occupiedBeds = (targetRoom.occupiedBeds || 0) + 1;
        listing.totalAvailableBeds = listing.rooms.reduce((sum, r) => sum + r.availableBeds, 0);
        listing.lastAvailabilityUpdate = new Date().toISOString();
        listing.updatedAt = new Date().toISOString();

        inq.bedDeducted = true;
        inq.roomId = targetRoom.id;
        inq.roomName = targetRoom.name;

        affectedListing = listing;
        this.saveListingsLocally();
        if (isValidUuid(listing.id)) {
          supabase
            .from('properties')
            .update(mapListingToSupabase(listing))
            .eq('property_id', listing.id)
            .then((res) => logSupabaseWriteError('properties.confirmStay', res));
        }
      }
    }

    this.saveInquiriesLocally();
    if (isValidUuid(inq.id)) {
      supabase
        .from('viewing_requests')
        .update(mapInquiryToSupabase(inq))
        .eq('id', inq.id)
        .then((res) => logSupabaseWriteError('viewing_requests.confirmStay', res));

      createNotification({
        userId: isValidUuid(inq.renterId) ? inq.renterId : undefined,
        propertyId: isValidUuid(inq.listingId) ? inq.listingId : undefined,
        viewingRequestId: inq.id,
        senderId: host.id,
        recipientRole: 'renter',
        title: 'Stay Confirmed',
        message: inq.renterNotificationMessage || 'Your viewing/stay has been confirmed by the host.',
        category: 'VIEWING_RESPONSE',
      }).catch(() => {});
    }

    this.recordAudit({
      actorId: host.id,
      actorName: host.name,
      actorRole: host.role,
      action: 'CONFIRM_RENTER_STAY',
      targetId: inq.id,
      targetType: 'listing',
      details: `Host confirmed stay for ${inq.renterName} at ${inq.listingTitle}. Room: ${inq.roomName || 'Assigned'}, Bed deducted.`,
    });

    return { inquiry: inq, listing: affectedListing };
  }

  public renterUpdateInquiry(
    inquiryId: string, 
    action: 'cancel_stay' | 'decline' | 'inquire_again', 
    renter: UserProfile, 
    reasonNote?: string
  ): { inquiry: Inquiry; listing?: BoardingHouseListing } {
    const inqIndex = this.inquiriesCache.findIndex(i => i.id === inquiryId);
    if (inqIndex === -1) throw new Error('Inquiry not found');

    const inq = this.inquiriesCache[inqIndex];
    const wasBedDeducted = inq.bedDeducted === true;
    let affectedListing: BoardingHouseListing | undefined;

    // If bed was deducted, restore the bed vacancy so it becomes available again!
    if (wasBedDeducted && inq.listingId) {
      const listingIndex = this.listingsCache.findIndex(l => l.id === inq.listingId);
      if (listingIndex !== -1) {
        const listing = this.listingsCache[listingIndex];
        const targetRoom = inq.roomId 
          ? listing.rooms.find(r => r.id === inq.roomId) 
          : listing.rooms[0];

        if (targetRoom) {
          // Restore 1 bed to available inventory
          targetRoom.availableBeds = (targetRoom.availableBeds || 0) + 1;
          targetRoom.occupiedBeds = Math.max(0, (targetRoom.occupiedBeds || 1) - 1);
          listing.totalAvailableBeds = listing.rooms.reduce((sum, r) => sum + r.availableBeds, 0);
          listing.lastAvailabilityUpdate = new Date().toISOString();
          listing.updatedAt = new Date().toISOString();

          affectedListing = listing;
          this.saveListingsLocally();
          if (isValidUuid(listing.id)) {
            supabase
              .from('properties')
              .update(mapListingToSupabase(listing))
              .eq('property_id', listing.id)
              .then((res) => logSupabaseWriteError('properties.restoreBed', res));
          }
        }
      }
      inq.bedDeducted = false;
    }

    if (action === 'cancel_stay') {
      inq.status = 'cancelled_by_renter';
      inq.cancelledBy = renter.id;
      inq.cancellationReason = reasonNote?.trim() || undefined;
    } else if (action === 'decline') {
      inq.status = 'declined';
    } else {
      inq.status = 'pending';
    }

    inq.stayCancelledAt = new Date().toISOString();
    inq.renterStatusNote = reasonNote?.trim() || undefined;
    inq.renterNotified = false;
    inq.hostNotified = true;
    inq.hostNotificationMessage = `${formatCapitalizedName(renter.name || 'Renter')} updated request to "${action === 'cancel_stay' ? 'Cancelled Stay' : action === 'decline' ? 'Declined' : 'General Inquiry'}". ${wasBedDeducted ? '1 bed has been made available again!' : ''}`;
    inq.updatedAt = new Date().toISOString();

    this.saveInquiriesLocally();
    if (isValidUuid(inq.id)) {
      supabase
        .from('viewing_requests')
        .update(mapInquiryToSupabase(inq))
        .eq('id', inq.id)
        .then((res) => logSupabaseWriteError('viewing_requests.renterUpdate', res));

      createNotification({
        userId: isValidUuid(inq.hostId) ? inq.hostId : undefined,
        propertyId: isValidUuid(inq.listingId) ? inq.listingId : undefined,
        viewingRequestId: inq.id,
        senderId: renter.id,
        recipientRole: 'host',
        title: action === 'cancel_stay' ? 'Viewing Cancelled' : 'Viewing Updated',
        message: inq.hostNotificationMessage || 'A renter updated their viewing request.',
        category: action === 'cancel_stay' ? 'VIEWING_CANCELLED' : 'VIEWING_RESPONSE',
      }).catch(() => {});
    }

    this.recordAudit({
      actorId: renter.id,
      actorName: renter.name,
      actorRole: renter.role,
      action: 'RENTER_UPDATE_INQUIRY',
      targetId: inq.id,
      targetType: 'listing',
      details: `Renter updated inquiry to ${inq.status}. Bed restored: ${wasBedDeducted}. Note: ${reasonNote || 'None'}`,
    });

    return { inquiry: inq, listing: affectedListing };
  }

  public dismissInquiryNotification(inquiryId: string, role: 'host' | 'renter'): Inquiry {
    const inqIndex = this.inquiriesCache.findIndex(i => i.id === inquiryId);
    if (inqIndex === -1) throw new Error('Inquiry not found');
    const inq = this.inquiriesCache[inqIndex];
    if (role === 'host') {
      inq.hostNotified = false;
    } else {
      inq.renterNotified = false;
    }
    this.saveInquiriesLocally();
    return inq;
  }

  public async replyToInquiry(inquiryId: string, replyText: string, host: UserProfile): Promise<Inquiry> {
    const cleanReply = replyText.trim();
    if (!cleanReply) throw new Error('Reply message cannot be empty.');

    const index = this.inquiriesCache.findIndex((i) => i.id === inquiryId);
    if (index === -1) throw new Error('Inquiry not found');

    const targetInq = this.inquiriesCache[index];
    const now = new Date().toISOString();

    // Save the reply as a real message in public.messages without overwriting viewing_requests.notes
    if (isValidUuid(targetInq.listingId)) {
      await sendMessage({
        senderId: host.id,
        receiverId: targetInq.renterId,
        propertyId: targetInq.listingId,
        content: cleanReply,
      });
    }

    targetInq.hostReply = cleanReply;
    targetInq.status = 'replied';
    targetInq.updatedAt = now;
    this.saveInquiriesLocally();

    if (isValidUuid(inquiryId)) {
      const { error } = await supabase
        .from('viewing_requests')
        .update({ status: 'accepted', updated_at: now })
        .eq('id', inquiryId);
      if (error) {
        console.warn('[Supabase viewing_requests.reply]', error.message);
      }
    }

    return targetInq;
  }

  public addDemoInquiry(type: 'schedule_viewing' | 'inquiry' = 'schedule_viewing'): Inquiry {
    const sampleNames = ['Rhea May Fernandez', 'Christian Dave Oyao', 'Bea Bianca Tan', 'Jelo Ramos'];
    const randomName = sampleNames[Math.floor(Math.random() * sampleNames.length)];
    const newInq: Inquiry = {
      id: 'inq-demo-' + Date.now().toString(36),
      listingId: this.listingsCache[0]?.id || 'bh-demo-1',
      listingTitle: this.listingsCache[0]?.title || 'Mactan Coastal Boarding House',
      listingAddress: this.listingsCache[0] ? `${this.listingsCache[0].barangay}, ${this.listingsCache[0].city}` : 'Pajo, Lapu-Lapu City, Cebu',
      renterId: 'renter-demo-' + Math.floor(Math.random() * 1000),
      renterName: randomName,
      renterEmail: `${randomName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
      renterPhone: '+63 917 ' + Math.floor(1000000 + Math.random() * 9000000),
      hostId: this.currentUser.id,
      type,
      preferredViewingDate: type === 'schedule_viewing' ? 'This Saturday at 2:00 PM' : undefined,
      preferredViewingTime: type === 'schedule_viewing' ? '2:00 PM' : undefined,
      targetMoveInDate: 'First week of next month',
      message: type === 'schedule_viewing'
        ? `Hello! I saw your room listing at ${this.listingsCache[0]?.title || 'the boarding house'}. Would love to schedule an in-person viewing of the room this Saturday.`
        : `Good day po! I have a question regarding curfew rules and internet connection speed. Are visitors allowed inside the premises?`,
      status: type === 'schedule_viewing' ? 'viewing_scheduled' : 'pending',
      createdAt: new Date().toISOString(),
    };
    this.inquiriesCache.unshift(newInq);
    this.saveInquiriesLocally();
    return newInq;
  }

  // Reports
  public submitReport(data: Omit<ListingReport, 'id' | 'createdAt' | 'status'>): ListingReport {
    const localId = generateUuid();
    const newReport: ListingReport = {
      ...data,
      id: localId,
      status: 'pending_review',
      createdAt: new Date().toISOString(),
    };
    this.reportsCache.unshift(newReport);
    this.saveReportsLocally();

    supabase
      .from('reports')
      .insert(mapReportToSupabase(newReport))
      .select('id')
      .maybeSingle()
      .then((res) => {
        logSupabaseWriteError('reports.insert', res);
        if (res?.data?.id && res.data.id !== localId) {
          const idx = this.reportsCache.findIndex((r) => r.id === localId);
          if (idx !== -1) {
            this.reportsCache[idx] = { ...this.reportsCache[idx], id: String(res.data.id) };
            this.saveReportsLocally();
          }
        }
      });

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
    return this.reportsCache;
  }

  public async resolveReport(
    reportId: string,
    action: 'suspend_listing' | 'dismiss',
    note: string,
    admin: UserProfile
  ): Promise<void> {
    const index = this.reportsCache.findIndex(r => r.id === reportId);
    if (index === -1) throw new Error('Report not found');

    const prevReport = { ...this.reportsCache[index] };
    const nextStatus = action === 'suspend_listing' ? 'action_taken' : 'dismissed';
    const resolvedAt = new Date().toISOString();

    if (isValidUuid(reportId)) {
      const { error } = await supabase
        .from('reports')
        .update({
          status: mapReportStatusToDb(nextStatus),
          admin_decision_note: note,
          reviewed_by: isValidUuid(admin.id) ? admin.id : null,
          reviewed_at: resolvedAt,
          updated_at: resolvedAt,
        })
        .eq('id', reportId);

      if (error) {
        this.reportsCache[index] = prevReport;
        throw new Error(`Could not resolve report: ${error.message}`);
      }
    }

    this.reportsCache[index].status = nextStatus;
    this.reportsCache[index].adminDecisionNote = note;
    this.reportsCache[index].resolvedAt = resolvedAt;
    this.saveReportsLocally();

    if (action === 'suspend_listing' && prevReport.listingId) {
      const existsInCache = this.listingsCache.some((l) => l.id === prevReport.listingId);
      if (existsInCache) {
        await this.adminToggleSuspension(
          prevReport.listingId,
          true,
          `Suspended following report: ${note}`,
          admin
        );
      }
    }

    await this.recordAudit({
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
    return this.auditLogsCache;
  }

  public async recordAudit(log: Omit<AuditLog, 'id' | 'timestamp'>): Promise<void> {
    const newEntry: AuditLog = {
      ...log,
      id: generateUuid(),
      timestamp: new Date().toISOString(),
    };
    this.auditLogsCache.unshift(newEntry);
    try {
      const res = await supabase
        .from('audit_logs')
        .insert(mapAuditLogToSupabase(newEntry));
      logSupabaseWriteError('audit_logs.insert', res);
    } catch (err) {
      console.warn('audit_logs.insert exception:', err);
    }
  }

  public resetToDefaultSeeds(): void {
    this.currentUser = GUEST_USER_PROFILE;
    this.guestSavedIds = [];
    this.refreshListingsFromSupabase().then();
  }
}

export const storageService = new SupabaseStorageAdapter();
storageService.init();
