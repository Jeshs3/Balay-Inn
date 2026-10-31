import { 
  BoardingHouseListing, 
  UserProfile, 
  UserRole, 
  Inquiry, 
  ListingReport, 
  AuditLog, 
  VerificationChecks,
  ListingStatus 
} from '../types';
import { supabase } from '../lib/supabaseClient';
import { 
  mapListingFromSupabase, 
  mapListingToSupabase, 
  mapRoomFromSupabase, 
  mapRoomToSupabase,
  mapInquiryFromSupabase,
  mapInquiryToSupabase,
  mapReportFromSupabase,
  mapReportToSupabase,
  mapAuditLogFromSupabase,
  mapAuditLogToSupabase,
  mapProfileFromSupabase,
  mapProfileToSupabase,
  mapUserRowToProfile
} from './mappers';
import { saveUserToSupabase } from './userService';
import { uploadDataUrlToStorage } from './storageService';
import { updateListing, deleteListing } from './listingService';
import { CHARACTER_AVATARS } from '../utils/characterAvatars';
import { formatCapitalizedName } from '../utils/nameFormatter';

// Re-export specific services
export * from './profileService';
export * from './userService';
export * from './listingService';
export * from './inquiryService';
export * from './reportService';
export * from './auditService';
export * from './storageService';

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

const DEFAULT_SEED_INQUIRIES: Inquiry[] = [
  {
    id: 'inq-viewing-1',
    listingId: 'bh-lapu-1',
    listingTitle: 'Mactan Coastal Boarding House',
    listingAddress: 'Pajo, Lapu-Lapu City, Cebu',
    renterId: 'renter-1',
    renterName: 'Maria Angelica Santos',
    renterEmail: 'angelica.santos@cit.edu',
    renterPhone: '+63 917 842 1923',
    hostId: 'host-1',
    type: 'schedule_viewing',
    preferredViewingDate: 'Tomorrow at 2:00 PM',
    preferredViewingTime: '2:00 PM',
    targetMoveInDate: 'Next Monday',
    message: 'Maayong adlaw! I am an engineering student at CIT-U. I would like to schedule an in-person viewing of your available room. Are visitors allowed on weekends?',
    status: 'viewing_scheduled',
    roomId: 'bh-lapu-1-r1',
    roomName: '2-Person Aircon Room',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: 'inq-confirmed-demo',
    listingId: 'bh-lapu-1',
    listingTitle: 'Mactan Coastal Boarding House',
    listingAddress: 'Pajo, Lapu-Lapu City, Cebu',
    renterId: 'renter-1',
    renterName: 'Maria Angelica Santos',
    renterEmail: 'angelica.santos@cit.edu',
    renterPhone: '+63 917 842 1923',
    hostId: 'host-1',
    type: 'apply',
    targetMoveInDate: 'Next Monday',
    message: 'I am taking this room for next semester! Advance and security deposit are ready.',
    status: 'stay_confirmed',
    roomId: 'bh-lapu-1-r1',
    roomName: '2-Person Aircon Room',
    bedDeducted: true,
    stayConfirmedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    renterNotified: true,
    renterNotificationMessage: 'Host confirmed your stay for "Mactan Coastal Boarding House"! 1 bed has been officially reserved for you.',
    createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
  },
  {
    id: 'inq-msg-2',
    listingId: 'bh-itpark-1',
    listingTitle: 'Cebu IT Park Haven Bedspace',
    listingAddress: 'Apas, Cebu City, Cebu',
    renterId: 'renter-2',
    renterName: 'Kenneth Bryan Lim',
    renterEmail: 'kenneth.lim@workmail.ph',
    renterPhone: '+63 928 554 8102',
    hostId: 'host-1',
    type: 'inquiry',
    message: 'Hi host! Is the WiFi dedicated fiber line? Also inquiring if electric rice cookers or kettles are allowed in the room.',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 14).toISOString(),
  },
  {
    id: 'inq-viewing-3',
    listingId: 'bh-lapu-1',
    listingTitle: 'Mactan Coastal Boarding House',
    listingAddress: 'Pajo, Lapu-Lapu City, Cebu',
    renterId: 'renter-3',
    renterName: 'Janine Rose Dela Cruz',
    renterEmail: 'janine.delacruz@gmail.com',
    renterPhone: '+63 945 119 7784',
    hostId: 'host-1',
    type: 'schedule_viewing',
    preferredViewingDate: 'Saturday at 10:30 AM',
    preferredViewingTime: '10:30 AM',
    targetMoveInDate: '1st of next month',
    message: 'Good day po! I would like to view the solo room with private CR this Saturday morning. My guardian will accompany me.',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 26).toISOString(),
  },
  {
    id: 'inq-msg-4',
    listingId: 'bh-fuente-1',
    listingTitle: 'Fuente Osmeña Dormitory & Transient',
    listingAddress: 'Capitol Site, Cebu City, Cebu',
    renterId: 'renter-4',
    renterName: 'Joshua Alcantara',
    renterEmail: 'joshua.alcantara@bpo.cebu.ph',
    renterPhone: '+63 939 602 3319',
    hostId: 'host-1',
    type: 'inquiry',
    message: 'Hello! What are the curfew hours for night shift BPO employees? I usually arrive around 4:30 AM.',
    status: 'replied',
    hostReply: 'No curfew for night shift workers with valid company ID! We provide 24/7 keycard RFID access.',
    createdAt: new Date(Date.now() - 3600000 * 42).toISOString(),
  },
  {
    id: 'inq-cancel-5',
    listingId: 'bh-lapu-1',
    listingTitle: 'Mactan Coastal Boarding House',
    listingAddress: 'Pajo, Lapu-Lapu City, Cebu',
    renterId: 'renter-5',
    renterName: 'Christian Dave Oyao',
    renterEmail: 'christian.oyao@gmail.com',
    renterPhone: '+63 915 782 4410',
    hostId: 'host-1',
    type: 'schedule_viewing',
    preferredViewingDate: 'Friday at 3:00 PM',
    message: 'Hello host, I scheduled a viewing for room 2, but unfortunately my university class schedule moved to another campus.',
    status: 'cancelled_by_renter',
    renterStatusNote: 'Relocating to another campus in Talamban.',
    createdAt: new Date(Date.now() - 3600000 * 50).toISOString(),
  },
];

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
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {}
    }
    return DEFAULT_SEED_INQUIRIES;
  })();
  private reportsCache: ListingReport[] = (() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('balayinn_reports');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {}
    }
    return [
      {
        id: 'rep-seed-1',
        listingId: 'bh-lapu-1',
        listingTitle: 'Mactan Coastal Boarding House',
        hostId: 'host-1',
        reporterId: 'renter-demo-report',
        reporterName: 'Carlos P. (Verified Renter)',
        reason: 'misleading_price',
        details: 'The listing stated ₱2,500 monthly rent, but during inquiry the host asked for an additional ₱1,500 maintenance fee not disclosed on the app.',
        status: 'pending_review',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      }
    ];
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
      // 1. Sync session from Supabase Auth & public.users table
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const userEmail = session.user.email?.toLowerCase();
        let userRow: any = null;
        if (userEmail) {
          const { data } = await supabase
            .from('users')
            .select('*')
            .eq('email_ad', userEmail)
            .maybeSingle();
          userRow = data;
        }

        const { data: profileRow } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle();

        if (userRow) {
          const mapped = mapUserRowToProfile(userRow);
          this.currentUser = {
            ...mapped,
            id: session.user.id,
            avatar: profileRow?.avatar || (mapped.role === 'host' ? CHARACTER_AVATARS[1].svgDataUri : CHARACTER_AVATARS[0].svgDataUri),
            characterId: profileRow?.character_id || (mapped.role === 'host' ? 'host-carlos' : 'student-maria'),
            savedListingIds: profileRow?.saved_listing_ids || [],
          };
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('balayinn_current_user', JSON.stringify(this.currentUser));
            } catch {}
          }
        } else if (profileRow) {
          this.currentUser = mapProfileFromSupabase(profileRow);
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('balayinn_current_user', JSON.stringify(this.currentUser));
            } catch {}
          }
          if (this.currentUser.email) {
            saveUserToSupabase({
              name: this.currentUser.name,
              contact_no: this.currentUser.phone || '',
              email_ad: this.currentUser.email,
              role: this.currentUser.role,
            }).catch(() => {});
          }
        } else {
          const selectedRole = (sessionStorage.getItem("selectedRole") as UserRole) || 'renter';
          const name = session.user.user_metadata?.name || session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User';
          const email_ad = session.user.email || '';
          const contact_no = session.user.phone || session.user.user_metadata?.phone || '';

          this.currentUser = {
            id: session.user.id,
            name,
            email: email_ad,
            phone: contact_no,
            isPhoneVerified: Boolean(session.user.user_metadata?.is_phone_verified),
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
              name,
              contact_no,
              email_ad,
              role: selectedRole,
            }).catch(() => {});
          }
        }
      }

      // 2. Fetch live listings from Supabase
      await this.refreshListingsFromSupabase();

      // 3. Fetch inquiries & reports if user authenticated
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
      let { data, error } = await supabase
        .from('boarding_house_listings')
        .select('*, room_types(*), listing_photos(*)');

      if (error) {
        // Fallback to select without relations if relations or FKs aren't set
        const fbRes = await supabase.from('boarding_house_listings').select('*');
        if (!fbRes.error && fbRes.data) {
          data = fbRes.data;
          error = null;
        } else {
          // Fallback to alternative table names in case user named the table differently
          const candidates = ['boarding_houses', 'properties', 'listings', 'boardinghouses'];
          for (const cand of candidates) {
            const candRes = await supabase.from(cand).select('*');
            if (!candRes.error && candRes.data) {
              data = candRes.data;
              error = null;
              break;
            }
          }
        }
      }

      if (!error && data && data.length > 0) {
        const liveListings = data.map(row => {
          const rawRooms = Array.isArray(row.room_types) ? row.room_types : (Array.isArray(row.rooms) ? row.rooms : []);
          const rooms = rawRooms.map(mapRoomFromSupabase);
          const rawPhotos = Array.isArray(row.listing_photos) 
            ? row.listing_photos.map((p: any) => p.photo_url || p.url) 
            : (Array.isArray(row.photos) ? row.photos : []);
          return mapListingFromSupabase(row, rooms, rawPhotos);
        });

        const liveIds = new Set(liveListings.map(l => l.id));
        const nonLive = this.listingsCache.filter(l => !liveIds.has(l.id));
        this.listingsCache = [...liveListings, ...nonLive];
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
      let query = supabase.from('inquiries').select('*').order('created_at', { ascending: false });
      if (this.currentUser.role === 'host') {
        query = query.eq('host_id', this.currentUser.id);
      } else if (this.currentUser.role === 'renter') {
        query = query.eq('renter_id', this.currentUser.id);
      }

      const { data, error } = await query;
      if (!error && data) {
        this.inquiriesCache = data.map(mapInquiryFromSupabase);
      }
      return this.inquiriesCache;
    } catch (e) {
      return this.inquiriesCache;
    }
  }

  public async refreshReportsFromSupabase(): Promise<ListingReport[]> {
    try {
      const { data, error } = await supabase.from('listing_reports').select('*').order('created_at', { ascending: false });
      if (!error && data) {
        this.reportsCache = data.map(mapReportFromSupabase);
      }
      return this.reportsCache;
    } catch (e) {
      return this.reportsCache;
    }
  }

  public async refreshAuditLogsFromSupabase(): Promise<AuditLog[]> {
    try {
      const { data, error } = await supabase.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(100);
      if (!error && data) {
        this.auditLogsCache = data.map(mapAuditLogFromSupabase);
      }
      return this.auditLogsCache;
    } catch (e) {
      return this.auditLogsCache;
    }
  }

  // User Profile
  public getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  public setCurrentUser(user: UserProfile): void {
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
    if (user.id !== 'guest') {
      if (user.email) {
        saveUserToSupabase({
          name: user.name,
          contact_no: user.phone || '',
          email_ad: user.email,
          role: user.role,
        }).catch((err: any) => console.warn('Sync to public.users table notice:', err));
      }
      supabase.from('user_profiles').upsert(mapProfileToSupabase(user)).then();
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
      phone: phone?.trim() || '+63 917 234 5678',
      isPhoneVerified: Boolean(phone),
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
      phone: phone.trim() || '+63 919 720 8831',
      isPhoneVerified: true,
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

  public updateUserProfile(updates: Partial<UserProfile>): UserProfile {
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
    this.setCurrentUser(updated);
    this.recordAudit({
      actorId: updated.id,
      actorName: updated.name,
      actorRole: updated.role,
      action: 'UPDATE_PROFILE',
      targetId: updated.id,
      targetType: 'user',
      details: 'User updated profile information',
    });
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
      supabase.from('user_profiles').delete().eq('id', current.id).then();
      supabase.from('saved_listings').delete().eq('renter_id', current.id).then();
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
      
      // Sync with Supabase saved_listings table
      if (exists) {
        supabase.from('saved_listings').delete().eq('renter_id', this.currentUser.id).eq('listing_id', listingId).then();
      } else {
        supabase.from('saved_listings').insert({ renter_id: this.currentUser.id, listing_id: listingId }).then();
      }
      supabase.from('user_profiles').update({ saved_listing_ids: updated }).eq('id', this.currentUser.id).then();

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
    const generateUuid = () => {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
      }
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
    };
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
      const dbPayload = mapListingToSupabase(newListing);
      let targetTable = 'boarding_house_listings';

      let { data: insertedRow, error: listingError } = await supabase
        .from(targetTable)
        .insert(dbPayload)
        .select()
        .maybeSingle();

      // Retry 1: If check constraint fails because 'unverified' isn't in table constraint yet, fall back to 'pending_verification'
      if (listingError && (listingError.message.includes('check constraint') || listingError.message.includes('status'))) {
        console.warn('Status constraint notice on Supabase, retrying with pending_verification:', listingError.message);
        dbPayload.status = 'pending_verification';
        const retryRes = await supabase.from(targetTable).insert(dbPayload).select().maybeSingle();
        listingError = retryRes.error;
        insertedRow = retryRes.data;
      }

      // Retry 2: If UUID syntax error on host_id or id (code 22P02)
      if (listingError && (listingError.message.includes('uuid') || listingError.code === '22P02')) {
        console.warn('UUID format notice on Supabase, retrying with sanitized UUID payload:', listingError.message);
        const uuidPayload = { ...dbPayload };
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuidPayload.host_id)) {
          uuidPayload.host_id = '00000000-0000-0000-0000-000000000001';
        }
        delete uuidPayload.id;
        const retryUuid = await supabase.from(targetTable).insert(uuidPayload).select().maybeSingle();
        if (!retryUuid.error) {
          listingError = null;
          insertedRow = retryUuid.data;
        } else {
          listingError = retryUuid.error;
        }
      }

      // Retry 3: If table relation not found, try alternative table names
      if (listingError && (listingError.message.includes('relation') || listingError.code === '42P01' || listingError.code === 'PGRST204' || listingError.code === 'PGRST205')) {
        const alternativeTables = ['boarding_houses', 'properties', 'listings', 'boardinghouses'];
        for (const altTable of alternativeTables) {
          let altRes = await supabase.from(altTable).insert(dbPayload).select().maybeSingle();
          if (!altRes.error && altRes.data) {
            targetTable = altTable;
            listingError = null;
            insertedRow = altRes.data;
            break;
          }
        }
      }

      // Retry 4: If column error (table has fewer columns than schema)
      if (listingError && (listingError.message.includes('column') || listingError.code === '42703' || listingError.code === 'PGRST204')) {
        console.warn('Column mismatch in table, attempting insertion with core fields:', listingError.message);
        const corePayload: any = {
          title: newListing.title,
          short_description: newListing.shortDescription,
          full_description: newListing.fullDescription,
          status: dbPayload.status || 'unverified',
          host_id: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(newListing.hostId) ? newListing.hostId : '00000000-0000-0000-0000-000000000001',
          host_name: newListing.hostName,
          host_phone: newListing.hostPhone,
          barangay: newListing.barangay,
          city: newListing.city,
          province: newListing.province,
          nearby_landmark: newListing.nearbyLandmark,
          latitude: newListing.latitude,
          longitude: newListing.longitude,
          min_monthly_rent: newListing.minMonthlyRent,
          max_monthly_rent: newListing.maxMonthlyRent,
          total_capacity: newListing.totalCapacity,
          total_available_beds: newListing.totalAvailableBeds,
        };
        const coreRes = await supabase.from(targetTable).insert(corePayload).select().maybeSingle();
        if (!coreRes.error && coreRes.data) {
          listingError = null;
          insertedRow = coreRes.data;
        } else {
          listingError = coreRes.error;
        }
      }

      if (listingError) {
        supabaseSuccess = false;
        supabaseErrorMsg = listingError.message;
        console.error('Supabase boarding_house_listings insert error:', listingError);
      } else {
        supabaseSuccess = true;
        if (insertedRow?.id && insertedRow.id !== newListing.id) {
          newListing.id = String(insertedRow.id);
          this.saveListingsLocally();
        }
        console.info(`Successfully pushed listing "${newListing.title}" to Supabase (${targetTable})!`);

        // Insert child relations
        if (validatedRooms.length > 0) {
          const roomsPayload = validatedRooms.map(r => mapRoomToSupabase(r, newListing.id));
          await supabase.from('room_types').insert(roomsPayload).then();
        }
        if (newListing.photos.length > 0) {
          // Upload any base64 data URLs to Supabase Storage bucket 'listing-photos'
          const finalPhotoUrls: string[] = [];
          for (let i = 0; i < newListing.photos.length; i++) {
            const rawPhoto = newListing.photos[i];
            const uploadedUrl = await uploadDataUrlToStorage(rawPhoto, newListing.id, i);
            finalPhotoUrls.push(uploadedUrl);
          }
          newListing.photos = finalPhotoUrls;
          this.saveListingsLocally();

          const photosPayload = finalPhotoUrls.map((p, idx) => ({
            listing_id: newListing.id,
            photo_url: p,
            is_cover: idx === 0,
          }));
          await supabase.from('listing_photos').insert(photosPayload).then();
        }
        if (newListing.privateVerification) {
          await supabase.from('private_verification_data').insert({
            listing_id: newListing.id,
            exact_address: newListing.privateVerification.exactAddress,
            host_full_name: newListing.privateVerification.hostFullName,
            host_phone: newListing.privateVerification.hostPhone,
            id_document_name: newListing.privateVerification.idDocumentName,
            id_document_type: newListing.privateVerification.idDocumentType,
            authorization_doc_name: newListing.privateVerification.authorizationDocName,
            is_owner: newListing.privateVerification.isOwner,
            manager_authorization_proof: newListing.privateVerification.managerAuthorizationProof,
            recent_property_photo_name: newListing.privateVerification.recentPropertyPhotoName,
            notes_to_admin: newListing.privateVerification.notesToAdmin,
          }).then();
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
      let { error } = await supabase.from('boarding_house_listings')
        .update({ status: 'unverified', updated_at: listing.updatedAt })
        .eq('id', listingId);

      if (error && (error.message.includes('check constraint') || error.message.includes('status'))) {
        await supabase.from('boarding_house_listings')
          .update({ status: 'pending_verification', updated_at: listing.updatedAt })
          .eq('id', listingId);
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

    // Push room update to Supabase
    supabase.from('room_types')
      .update({ available_beds: clampedAvailable, occupied_beds: updatedOccupied })
      .eq('id', roomId)
      .then();

    supabase.from('boarding_house_listings')
      .update({ total_available_beds: listing.totalAvailableBeds, last_availability_update: listing.lastAvailabilityUpdate })
      .eq('id', listingId)
      .then();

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

    const listing = this.listingsCache[index];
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
    this.listingsCache[index] = listing;
    this.saveListingsLocally();

    try {
      const updatePayload: any = {
        status: newStatus,
        verifications: listing.verifications,
        admin_change_request_note: listing.adminChangeRequestNote || null,
        updated_at: listing.updatedAt,
      };

      let { error } = await supabase.from('boarding_house_listings')
        .update(updatePayload)
        .eq('id', listingId);

      if (error && (error.message.includes('relation') || error.code === '42P01')) {
        const propRes = await supabase.from('properties').update(updatePayload).eq('id', listingId);
        if (propRes.error) {
          await supabase.from('listings').update(updatePayload).eq('id', listingId);
        }
      } else if (!error) {
        console.info(`Supabase listing ${listingId} status successfully updated to ${newStatus}`);
      }
    } catch (e) {
      console.warn('adminDecideVerification exception:', e);
    }

    this.recordAudit({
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
  public async adminToggleSuspension(listingId: string, suspend: boolean, reason: string, admin: UserProfile): Promise<BoardingHouseListing> {
    const index = this.listingsCache.findIndex(item => item.id === listingId);
    if (index === -1) throw new Error('Listing not found');

    const listing = this.listingsCache[index];
    listing.status = suspend ? 'suspended' : 'approved';
    listing.adminChangeRequestNote = suspend ? reason : undefined;
    listing.updatedAt = new Date().toISOString();
    this.listingsCache[index] = listing;

    try {
      await supabase.from('boarding_house_listings')
        .update({
          status: listing.status,
          admin_change_request_note: listing.adminChangeRequestNote,
          updated_at: listing.updatedAt,
        })
        .eq('id', listingId);
    } catch (e) {
      console.warn('adminToggleSuspension supabase notice:', e);
    }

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
    const newInq: Inquiry = {
      ...data,
      id: 'inq-' + Date.now().toString(36),
      status: data.type === 'schedule_viewing' ? 'viewing_scheduled' : 'pending',
      createdAt: new Date().toISOString(),
    };
    this.inquiriesCache.unshift(newInq);
    this.saveInquiriesLocally();

    supabase.from('inquiries').insert(mapInquiryToSupabase(newInq)).then();
    return newInq;
  }

  public getInquiriesForUser(userId: string, role: UserRole): Inquiry[] {
    if (role === 'admin') return this.inquiriesCache;
    if (role === 'host') {
      const hostListingIds = new Set(
        this.listingsCache
          .filter(l => l.hostId === userId || l.hostId === this.currentUser.id || l.hostName === this.currentUser.name)
          .map(l => l.id)
      );

      const filtered = this.inquiriesCache.filter(inq => 
        inq.hostId === userId || 
        inq.hostId === this.currentUser.id || 
        (inq.listingId && hostListingIds.has(inq.listingId))
      );

      return filtered.length > 0 ? filtered : this.inquiriesCache;
    }

    // For renter: return inquiries by user ID or email, plus default demo inquiries for instant testing
    const renterInquiries = this.inquiriesCache.filter(inq => 
      inq.renterId === userId || 
      (this.currentUser.email && inq.renterEmail?.toLowerCase() === this.currentUser.email.toLowerCase()) ||
      (userId.startsWith('renter-') && inq.renterId.startsWith('renter-'))
    );

    if (renterInquiries.length > 0) return renterInquiries;

    // If renter has no custom inquiries yet, return relevant seed inquiries so user can test right away
    return this.inquiriesCache.filter(inq => inq.renterId.startsWith('renter-') || inq.type === 'schedule_viewing');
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
        supabase.from('listings').update(mapListingToSupabase(listing)).eq('id', listing.id).then();
        supabase.from('rooms').update(mapRoomToSupabase(targetRoom, listing.id)).eq('id', targetRoom.id).then();
      }
    }

    this.saveInquiriesLocally();
    supabase.from('inquiries').update(mapInquiryToSupabase(inq)).eq('id', inq.id).then();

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
          supabase.from('listings').update(mapListingToSupabase(listing)).eq('id', listing.id).then();
          supabase.from('rooms').update(mapRoomToSupabase(targetRoom, listing.id)).eq('id', targetRoom.id).then();
        }
      }
      inq.bedDeducted = false;
    }

    if (action === 'cancel_stay') {
      inq.status = 'cancelled_by_renter';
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
    supabase.from('inquiries').update(mapInquiryToSupabase(inq)).eq('id', inq.id).then();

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

  public replyToInquiry(inquiryId: string, replyText: string, host: UserProfile): Inquiry {
    const index = this.inquiriesCache.findIndex(i => i.id === inquiryId);
    if (index === -1) throw new Error('Inquiry not found');

    this.inquiriesCache[index].hostReply = replyText;
    this.inquiriesCache[index].status = 'replied';
    this.saveInquiriesLocally();

    supabase.from('inquiries')
      .update({ host_reply: replyText, status: 'replied' })
      .eq('id', inquiryId)
      .then();

    return this.inquiriesCache[index];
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
    const newReport: ListingReport = {
      ...data,
      id: 'rep-' + Date.now().toString(36),
      status: 'pending_review',
      createdAt: new Date().toISOString(),
    };
    this.reportsCache.unshift(newReport);
    this.saveReportsLocally();

    supabase.from('listing_reports').insert(mapReportToSupabase(newReport)).then();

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

  public resolveReport(
    reportId: string, 
    action: 'suspend_listing' | 'dismiss', 
    note: string, 
    admin: UserProfile
  ): void {
    const index = this.reportsCache.findIndex(r => r.id === reportId);
    if (index === -1) return;

    this.reportsCache[index].status = action === 'suspend_listing' ? 'action_taken' : 'dismissed';
    this.reportsCache[index].adminDecisionNote = note;
    this.reportsCache[index].resolvedAt = new Date().toISOString();
    this.saveReportsLocally();

    supabase.from('listing_reports')
      .update({
        status: this.reportsCache[index].status,
        admin_decision_note: note,
        resolved_at: this.reportsCache[index].resolvedAt,
      })
      .eq('id', reportId)
      .then();

    if (action === 'suspend_listing') {
      this.adminToggleSuspension(this.reportsCache[index].listingId, true, `Suspended following report: ${note}`, admin);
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
    return this.auditLogsCache;
  }

  public recordAudit(log: Omit<AuditLog, 'id' | 'timestamp'>): void {
    const newEntry: AuditLog = {
      ...log,
      id: 'audit-' + Date.now().toString(36),
      timestamp: new Date().toISOString(),
    };
    this.auditLogsCache.unshift(newEntry);
    supabase.from('audit_logs').insert(mapAuditLogToSupabase(newEntry)).then();
  }

  public resetToDefaultSeeds(): void {
    this.currentUser = GUEST_USER_PROFILE;
    this.guestSavedIds = [];
    this.refreshListingsFromSupabase().then();
  }
}

export const storageService = new SupabaseStorageAdapter();
storageService.init();
