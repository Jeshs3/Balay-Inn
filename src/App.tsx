/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  BoardingHouseListing, 
  UserProfile, 
  UserRole, 
  Coordinates 
} from './types';
import { storageService, DEMO_USERS } from './services/storage';
import { DEFAULT_CEBU_COORDS } from './utils/distance';

// Components
import { Navbar } from './components/Navbar';
import { BottomNav, TabKey } from './components/BottomNav';
import { ScamWarningBanner } from './components/ScamWarningBanner';
import { LocationPermissionModal } from './components/LocationPermissionModal';
import { ListingDetailsModal } from './components/ListingDetailsModal';
import { AuthModal } from './components/AuthModal';
import { HostDashboard } from './components/HostDashboard';
import { AccessDenied } from './components/AccessDenied';
import { RolePermissionsModal } from './components/RolePermissionsModal';
import { RolePromptSplash } from './components/RolePromptSplash';
import { LoggingOutModal } from './components/LoggingOutModal';
import { PlatformSplashScreen } from './components/PlatformSplashScreen';
import { ReportListingModal } from './components/ReportListingModal';
import { HostMessagesPanel } from './components/HostMessagesPanel';
import { AuthCallback } from './pages/AuthCallback';
import { handlePostOAuthSync, signOutFromSupabase } from './services/userService';
import { getNotificationsForUser } from './services/notificationService';
import { getMessagesForUser } from './services/messageService';
import { startPresenceTracking, stopPresenceTracking } from './services/presenceService';
import { isValidUuid } from './services/mappers';

// Views
import { HomeView } from './views/HomeView';
import { LibraryView } from './views/LibraryView';
import { SavedView } from './views/SavedView';
import { ProfileView } from './views/ProfileView';
import { HostLibraryView } from './views/HostLibraryView';
import AdminApp from './views/AdminApp';
import { Building } from 'lucide-react';

interface ForbiddenState {
  requiredRole: 'host' | 'admin';
  attemptedRoute: string;
}

// Helper to inspect manual URL navigation via hash (#host), query (?tab=host), or pathname (/host)
const getRequestedTabFromUrl = (): TabKey | null => {
  try {
    // 1. Check window.location.hash (#host, #/host, etc.)
    const rawHash = window.location.hash.toLowerCase().replace(/^#[/]?/, '').split('?')[0].split('/')[0];
    if (['home', 'library', 'saved', 'messages', 'profile', 'host', 'admin'].includes(rawHash)) {
      return rawHash as TabKey;
    }

    // 2. Check query params (?tab=host, ?view=admin, etc.)
    const searchParams = new URLSearchParams(window.location.search);
    const tabParam = searchParams.get('tab') || searchParams.get('view') || searchParams.get('route');
    if (tabParam && ['home', 'library', 'saved', 'messages', 'profile', 'host', 'admin'].includes(tabParam.toLowerCase())) {
      return tabParam.toLowerCase() as TabKey;
    }

    // 3. Check pathname (/host, /admin, etc.)
    const pathSegment = window.location.pathname.toLowerCase().replace(/^\//, '').split('/')[0];
    if (['home', 'library', 'saved', 'messages', 'profile', 'host', 'admin'].includes(pathSegment)) {
      return pathSegment as TabKey;
    }
  } catch (err) {
    console.warn('Could not parse route from URL:', err);
  }
  return null;
};

// Helper to keep browser URL in sync with active tab state
const updateBrowserUrl = (tab: TabKey) => {
  try {
    const url = new URL(window.location.href);
    if (tab === 'home') {
      const cleanedHash = url.hash.toLowerCase().replace(/^#[/]?/, '').split('?')[0].split('/')[0];
      if (['home', 'library', 'saved', 'messages', 'profile', 'host', 'admin'].includes(cleanedHash)) {
        url.hash = '';
      }
      if (url.searchParams.has('tab') || url.searchParams.has('view') || url.searchParams.has('route')) {
        url.searchParams.delete('tab');
        url.searchParams.delete('view');
        url.searchParams.delete('route');
      }
    } else {
      url.hash = `#${tab}`;
    }
    window.history.replaceState(null, '', url.toString());
  } catch (err) {
    console.warn('Could not sync browser URL:', err);
  }
};

export default function App() {
  // Check if current route is the OAuth callback
  const isAuthCallbackRoute = 
    window.location.pathname.startsWith('/auth/callback') || 
    window.location.hash.startsWith('#/auth/callback') ||
    window.location.hash.startsWith('#auth/callback');

  if (isAuthCallbackRoute) {
    return <AuthCallback />;
  }

  const [currentUser, setCurrentUser] = useState<UserProfile>(() => storageService.getCurrentUser());
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [hostSubTab, setHostSubTab] = useState<'listings' | 'inquiries' | 'messages' | 'create'>('listings');
  const [editingHostListing, setEditingHostListing] = useState<BoardingHouseListing | null>(null);
  const [listings, setListings] = useState<BoardingHouseListing[]>([]);
  const [savedListingIds, setSavedListingIds] = useState<string[]>([]);
  
  // Persistent Forbidden / Access Denied State
  const [forbiddenState, setForbiddenState] = useState<ForbiddenState | null>(null);
  const [isRbacModalOpen, setIsRbacModalOpen] = useState(false);

  // Official Visayas Platform Splash Screen (Default landing for new guests)
  const [showPlatformSplash, setShowPlatformSplash] = useState<boolean>(() => {
    const user = storageService.getCurrentUser();
    if (user && user.role !== 'guest') return false;
    return !sessionStorage.getItem('bh_platform_started');
  });
  const [showRoleSplash, setShowRoleSplash] = useState<boolean>(false);

  // Logging Out Transition State
  const [loggingOutTransition, setLoggingOutTransition] = useState<{
    isOpen: boolean;
    fromRole: UserRole;
    fromName: string;
    toRole: UserRole;
    toName: string;
    isDirectLogout?: boolean;
  } | null>(null);

  // Location State (Default to Cebu City)
  const [currentLocationName, setCurrentLocationName] = useState('Cebu City, Cebu');
  const [currentCoords, setCurrentCoords] = useState<Coordinates>(DEFAULT_CEBU_COORDS);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isLoadingScrape, setIsLoadingScrape] = useState(false);

  // Modals
  const [selectedListing, setSelectedListing] = useState<BoardingHouseListing | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authContextText, setAuthContextText] = useState('Sign in to sync saved places and manage room inquiries');
  const [logoutNotice, setLogoutNotice] = useState<string | null>(null);

  // Renter Report Listing Modal State
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportingListing, setReportingListing] = useState<BoardingHouseListing | null>(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [renterUnreadMessagesCount, setRenterUnreadMessagesCount] = useState(0);
  const [focusNotificationsSignal, setFocusNotificationsSignal] = useState(0);

  const handleOpenReportListing = useCallback((listing?: BoardingHouseListing | null) => {
    setReportingListing(listing || null);
    setIsReportModalOpen(true);
  }, []);

  useEffect(() => {
    if (
      (currentUser.role !== 'host' && currentUser.role !== 'renter') ||
      !isValidUuid(currentUser.id)
    ) {
      setUnreadNotificationsCount(0);
      return;
    }
    let cancelled = false;
    getNotificationsForUser(currentUser.id, currentUser.role === 'host' ? 'host' : 'renter')
      .then((notifs) => {
        if (!cancelled) {
          setUnreadNotificationsCount(notifs.filter((n) => !n.isRead).length);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser.id, currentUser.role, activeTab]);

  useEffect(() => {
    if (currentUser.role === 'guest' || !isValidUuid(currentUser.id)) {
      stopPresenceTracking();
      return;
    }
    const stop = startPresenceTracking(currentUser.id, currentUser.role);
    return () => {
      stop();
    };
  }, [currentUser.id, currentUser.role]);

  useEffect(() => {
    if (currentUser.role !== 'renter' || !isValidUuid(currentUser.id)) {
      setRenterUnreadMessagesCount(0);
      return;
    }
    let cancelled = false;
    getMessagesForUser(currentUser.id)
      .then((rows) => {
        if (!cancelled) {
          setRenterUnreadMessagesCount(rows.filter((m) => m.receiverId === currentUser.id && !m.isRead).length);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser.id, currentUser.role, activeTab]);

  // Refresh data from storage & sync Supabase
  const refreshData = useCallback(async () => {
    try {
      await storageService.refreshListingsFromSupabase();
    } catch (e) {
      console.warn('refreshData Supabase sync notice:', e);
    }
    const user = storageService.getCurrentUser();
    setCurrentUser(user);
    setListings(storageService.getListings(user.role, user.id));
    setSavedListingIds(storageService.getSavedListingIds());
  }, []);

  // Refresh live listings from the connected Supabase database for the active location
  const scrapeListingsForLocation = useCallback(async (_locationName: string, _coords: Coordinates) => {
    setIsLoadingScrape(true);
    try {
      await refreshData();
    } catch (err) {
      console.warn('Supabase refresh error:', err);
    } finally {
      setIsLoadingScrape(false);
    }
  }, [refreshData]);

  useEffect(() => {
    // 1. Post-OAuth Sync (Google Sign-In callback)
    handlePostOAuthSync().then((oauthResult) => {
      if (oauthResult?.user) {
        storageService.setCurrentUser(oauthResult.user, true);
        setCurrentUser(oauthResult.user);
        sessionStorage.setItem('bh_role_selected_session', 'true');
        setShowRoleSplash(false);
      }
    });

    storageService.init().then(() => {
      refreshData();
    });
    refreshData();
    scrapeListingsForLocation(currentLocationName, currentCoords);
  }, []);

  // Guard: Host must never remain on 'saved' tab (Saved tab removed for Host)
  useEffect(() => {
    if (currentUser.role === 'host' && activeTab === 'saved') {
      setActiveTab('home');
      updateBrowserUrl('home');
    }
  }, [currentUser.role, activeTab]);

  // Centralized Navigation Guard
  const navigateToTab = useCallback((targetTab: TabKey, userOverride?: UserProfile) => {
    const activeUser = userOverride || currentUser;

    // Check for admin view
    if (targetTab === 'admin') {
      setActiveTab('admin');
      updateBrowserUrl('admin');
      return 'admin';
    }

    // Host dashboard navigation normalization:
    // For Host, Home IS the Host Page.
    if (targetTab === 'host') {
      if (activeUser.role === 'host') {
        setActiveTab('home');
        updateBrowserUrl('home');
        return 'home';
      } else {
        setForbiddenState({
          requiredRole: 'host',
          attemptedRoute: '#host',
        });
        updateBrowserUrl('home');
        return 'host';
      }
    }

    // For Host, 'saved' is removed per instruction
    if (activeUser.role === 'host' && targetTab === 'saved') {
      setActiveTab('home');
      updateBrowserUrl('home');
      return 'home';
    }

    // For Guest, 'profile' and 'messages' require sign-in
    if (activeUser.role === 'guest' && targetTab === 'profile') {
      setShowRoleSplash(true);
      setActiveTab('home');
      updateBrowserUrl('home');
      return 'home';
    }
    if (activeUser.role === 'guest' && targetTab === 'messages') {
      setAuthContextText('Sign in as a renter to view and reply to host messages');
      setShowAuthModal(true);
      return activeTab;
    }
    if (activeUser.role === 'host' && targetTab === 'messages') {
      setHostSubTab('messages');
      setActiveTab('home');
      updateBrowserUrl('home');
      return 'home';
    }

    setForbiddenState(null);
    setActiveTab(targetTab);
    updateBrowserUrl(targetTab);
    return targetTab;
  }, [currentUser]);

  // Monitor Manual URL Navigation (hashchange, popstate, direct URL entry)
  useEffect(() => {
    const evaluateUrlRoute = () => {
      const requestedTab = getRequestedTabFromUrl();

      // Check if user manually typed or clicked an admin link
      if (
        requestedTab === 'admin' ||
        window.location.hash.toLowerCase().includes('admin')
      ) {
        setActiveTab('admin');
        return;
      }

      if (!requestedTab) return;

      const rawRouteDisplay = window.location.hash || window.location.pathname || `#${requestedTab}`;

      // If user typed #host
      if (requestedTab === 'host') {
        if (currentUser.role === 'host') {
          setActiveTab('home');
          updateBrowserUrl('home');
          return;
        } else {
          setForbiddenState({
            requiredRole: 'host',
            attemptedRoute: rawRouteDisplay,
          });
          updateBrowserUrl('home');
          return;
        }
      }

      // If Host somehow enters #saved, normalize to home
      if (currentUser.role === 'host' && requestedTab === 'saved') {
        setActiveTab('home');
        updateBrowserUrl('home');
        return;
      }

      // If Guest enters #profile, guest mode has no profile page: normalize to home and show splash
      if (currentUser.role === 'guest' && (requestedTab === 'profile' || requestedTab === 'messages')) {
        setShowRoleSplash(true);
        setActiveTab('home');
        updateBrowserUrl('home');
        return;
      }

      if (currentUser.role === 'host' && requestedTab === 'messages') {
        setHostSubTab('messages');
        setActiveTab('home');
        updateBrowserUrl('home');
        return;
      }

      setForbiddenState(null);
      setActiveTab(requestedTab);
      updateBrowserUrl(requestedTab);
    };

    evaluateUrlRoute();

    window.addEventListener('hashchange', evaluateUrlRoute);
    window.addEventListener('popstate', evaluateUrlRoute);

    return () => {
      window.removeEventListener('hashchange', evaluateUrlRoute);
      window.removeEventListener('popstate', evaluateUrlRoute);
    };
  }, [currentUser]);

  // Handle Role Switching
  const handleRoleChanged = (newRole: UserRole) => {
    const updatedUser = storageService.switchDemoRole(newRole);
    setCurrentUser(updatedUser);
    setListings(storageService.getListings(newRole, updatedUser.id));
    setSavedListingIds(storageService.getSavedListingIds());

    if (forbiddenState) {
      setForbiddenState(null);
    }

    // Always navigate cleanly to 'home'
    // For Host: Home is their Host Page.
    // For Renter/Guest: Home is their Search & Discovery Page.
    setActiveTab('home');
    updateBrowserUrl('home');
  };

  // Role change with authentic Logging Out sequence
  const initiateRoleChangeWithLogout = (targetRole: UserRole) => {
    if (targetRole === currentUser.role) {
      setShowRoleSplash(false);
      return;
    }
    const targetUser = DEMO_USERS[targetRole];
    setLoggingOutTransition({
      isOpen: true,
      fromRole: currentUser.role,
      fromName: currentUser.name || currentUser.role,
      toRole: targetRole,
      toName: targetUser.name,
      isDirectLogout: false,
    });
    setShowRoleSplash(false);
  };

  // Direct Log Out action: Clears Supabase Auth session, shows confirmation message, and returns to splash
  const handleDirectLogout = async () => {
    const previousName = currentUser.name;
    sessionStorage.removeItem('bh_role_selected_session');
    sessionStorage.removeItem('bh_admin_auth');
    await signOutFromSupabase();
    const guestUser = storageService.switchDemoRole('guest');
    setCurrentUser(guestUser);
    setListings(storageService.getListings('guest', guestUser.id));
    setSavedListingIds(storageService.getSavedListingIds());
    setActiveTab('home');
    updateBrowserUrl('home');
    setLoggingOutTransition(null);
    setLogoutNotice(
      previousName && previousName !== 'Guest Explorer'
        ? `You have been logged out of ${previousName}'s account.`
        : 'You have been logged out successfully.'
    );
    setShowRoleSplash(true);
  };

  // Delete Profile action: wipes profile, resets to guest, and opens splash screen
  const handleDeleteProfile = () => {
    sessionStorage.removeItem('bh_role_selected_session');
    const guestUser = storageService.deleteUserProfile();
    setCurrentUser(guestUser);
    setListings(storageService.getListings('guest', guestUser.id));
    setSavedListingIds([]);
    setActiveTab('home');
    updateBrowserUrl('home');
    setShowRoleSplash(true);
  };

  // Update profile revisions (name, phone, email verification, privacy prefs, avatar)
  const handleUpdateUser = (updated: UserProfile, skipRemoteUpsert = false) => {
    const saved = storageService.updateUserProfile(updated, skipRemoteUpsert);
    setCurrentUser(saved);
  };

  const finishLoggingOutTransition = () => {
    if (!loggingOutTransition) return;
    const targetRole = loggingOutTransition.toRole;
    const wasDirectLogout = loggingOutTransition.isDirectLogout;
    setLoggingOutTransition(null);
    
    if (wasDirectLogout) {
      sessionStorage.removeItem('bh_role_selected_session');
      const guestUser = storageService.switchDemoRole('guest');
      setCurrentUser(guestUser);
      setListings(storageService.getListings('guest', guestUser.id));
      setSavedListingIds(storageService.getSavedListingIds());
      setActiveTab('home');
      updateBrowserUrl('home');
      setShowRoleSplash(true);
    } else {
      sessionStorage.setItem('bh_role_selected_session', 'true');
      handleRoleChanged(targetRole);
    }
  };

  const handleRoleSelectedFromSplash = (newRole: UserRole) => {
    initiateRoleChangeWithLogout(newRole);
  };

  const handleToggleSave = (listingId: string) => {
    const { allSavedIds } = storageService.toggleSaveListing(listingId);
    setSavedListingIds(allSavedIds);
    setCurrentUser(storageService.getCurrentUser());
  };

  const handleLocationSelected = (locationName: string, coords: Coordinates) => {
    const validLat = typeof coords?.lat === 'number' && !isNaN(coords.lat) && isFinite(coords.lat) ? coords.lat : DEFAULT_CEBU_COORDS.lat;
    const validLng = typeof coords?.lng === 'number' && !isNaN(coords.lng) && isFinite(coords.lng) ? coords.lng : DEFAULT_CEBU_COORDS.lng;
    const safeCoords = { lat: validLat, lng: validLng };

    setCurrentLocationName(locationName);
    setCurrentCoords(safeCoords);
    scrapeListingsForLocation(locationName, safeCoords);
  };

  const handleMapClick = (coords: Coordinates) => {
    const validLat = typeof coords?.lat === 'number' && !isNaN(coords.lat) && isFinite(coords.lat) ? coords.lat : DEFAULT_CEBU_COORDS.lat;
    const validLng = typeof coords?.lng === 'number' && !isNaN(coords.lng) && isFinite(coords.lng) ? coords.lng : DEFAULT_CEBU_COORDS.lng;
    const safeCoords = { lat: validLat, lng: validLng };

    setCurrentCoords(safeCoords);
    scrapeListingsForLocation(currentLocationName, safeCoords);
  };

  const handleAuthSuccess = (signedInUser: UserProfile) => {
    storageService.setCurrentUser(signedInUser, signedInUser.role === 'guest');
    setCurrentUser(signedInUser);
    setListings(storageService.getListings(signedInUser.role, signedInUser.id));
    setSavedListingIds(storageService.getSavedListingIds());
    if (forbiddenState && forbiddenState.requiredRole !== signedInUser.role) {
      setForbiddenState(null);
    }
    sessionStorage.setItem('bh_role_selected_session', 'true');
    sessionStorage.setItem('bh_platform_started', 'true');
    if (signedInUser.role !== 'guest') {
      setLogoutNotice(null);
    }
    setShowRoleSplash(false);
    setActiveTab('home');
    updateBrowserUrl('home');
  };

  const handleResetData = () => {
    storageService.resetToDefaultSeeds();
    refreshData();
    setForbiddenState(null);
    setActiveTab('home');
  };

  const savedListings = listings.filter(l => savedListingIds.includes(l.id));
  const hostListings = listings.filter(
    (l) =>
      Boolean(currentUser.id) &&
      (l.hostId === currentUser.id ||
        l.ownerId === currentUser.id ||
        l.posterId === currentUser.id)
  );

  return (
    <div className="min-h-screen bg-[#F6F9FB] text-[#1B365D] flex flex-col font-sans selection:bg-[#4682B4]/20 selection:text-[#1B365D]">
      
      {/* Anti-Scam Advisory Bar */}
      <ScamWarningBanner />

      {/* Top Navbar with Active Role Persona */}
      <Navbar
        currentLocationName={currentLocationName}
        currentUser={currentUser}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        onOpenRolePrompt={() => setShowRoleSplash(true)}
        onLogoClick={() => setShowPlatformSplash(true)}
        onRoleChanged={initiateRoleChangeWithLogout}
        onLogout={handleDirectLogout}
        onDeleteProfile={handleDeleteProfile}
        onUpdateUser={handleUpdateUser}
        onOpenScamGuide={() => {}}
        onOpenAdminPortal={() => navigateToTab('admin')}
        unreadNotificationsCount={unreadNotificationsCount}
        onOpenNotifications={() => {
          navigateToTab('profile');
          setFocusNotificationsSignal((prev) => prev + 1);
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 mb-24">
        {logoutNotice && !showRoleSplash && (
          <div
            role="status"
            className="mb-4 px-4 py-3 bg-[#EAF2F8] border border-[#CFDEEA] rounded-2xl text-xs font-semibold text-[#1B365D] flex items-center justify-between gap-3"
          >
            <span>{logoutNotice}</span>
            <button
              type="button"
              onClick={() => setLogoutNotice(null)}
              className="text-[#4A6B82] hover:text-[#1B365D] cursor-pointer text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        )}
        
        {forbiddenState ? (
          <AccessDenied
            requiredRole={forbiddenState.requiredRole}
            currentRole={currentUser.role}
            attemptedRoute={forbiddenState.attemptedRoute}
            onSwitchRole={initiateRoleChangeWithLogout}
            onGoHome={() => {
              setForbiddenState(null);
              navigateToTab('home');
            }}
            onOpenRoleGuide={() => setIsRbacModalOpen(true)}
          />
        ) : (currentUser.role === 'admin' || activeTab === 'admin') ? (
          /* ======================================================== */
          /* MUNICIPAL ADMINISTRATOR & VERIFICATION DESK */
          /* ======================================================== */
          <AdminApp 
            onBackToApp={() => {
              if (currentUser.role === 'admin') {
                initiateRoleChangeWithLogout('renter');
              } else {
                navigateToTab('home');
              }
            }} 
          />
        ) : (
          <>
            {/* ======================================================== */}
            {/* HOST DASHBOARD: Home IS the Host Page, Library IS Added */}
            {/* ======================================================== */}
            {currentUser.role === 'host' ? (
              <>
                {/* 1. Home must be the Host Page (remove the renter dashboard) */}
                {activeTab === 'home' && (
                  <HostDashboard
                    currentUser={currentUser}
                    hostListings={hostListings}
                    initialSubTab={hostSubTab}
                    editingListing={editingHostListing}
                    onClearEditingListing={() => setEditingHostListing(null)}
                    onRefresh={refreshData}
                    onSelectListing={setSelectedListing}
                  />
                )}

                {/* 2. Library must be the one being added by the host */}
                {activeTab === 'library' && (
                  <HostLibraryView
                    currentUser={currentUser}
                    hostListings={hostListings}
                    onRefresh={refreshData}
                    onSelectListing={setSelectedListing}
                    onOpenCreateWizard={() => {
                      setEditingHostListing(null);
                      setHostSubTab('create');
                      navigateToTab('home');
                    }}
                    onEditListing={(listing) => {
                      setEditingHostListing(listing);
                      setHostSubTab('create');
                      navigateToTab('home');
                    }}
                  />
                )}

                {/* 3. Profile must be simple */}
                {activeTab === 'profile' && (
                  <ProfileView
                    currentUser={currentUser}
                    savedCount={0}
                    onRoleChanged={initiateRoleChangeWithLogout}
                    onLogout={handleDirectLogout}
                    onDeleteProfile={handleDeleteProfile}
                    onUpdateUser={handleUpdateUser}
                    onOpenSavedTab={() => {}}
                    onOpenHostDashboard={() => {
                      setHostSubTab('listings');
                      navigateToTab('home');
                    }}
                    onOpenHostMessages={() => {
                      setHostSubTab('messages');
                      navigateToTab('home');
                    }}
                    onOpenAdminPortal={() => navigateToTab('admin')}
                    onTriggerSignIn={() => {}}
                    onResetData={handleResetData}
                    onOpenRolePrompt={() => setShowRoleSplash(true)}
                    onRefresh={refreshData}
                    onUnreadNotificationsChange={setUnreadNotificationsCount}
                    focusNotificationsSignal={focusNotificationsSignal}
                  />
                )}
              </>
            ) : (
              /* ======================================================== */
              /* RENTER & GUEST DASHBOARDS */
              /* ======================================================== */
              <>
                {activeTab === 'home' && (
                  <HomeView
                    listings={listings}
                    isLoading={isLoadingScrape}
                    savedIds={savedListingIds}
                    currentLocationName={currentLocationName}
                    currentCoords={currentCoords}
                    currentUser={currentUser}
                    onOpenLocationModal={() => setIsLocationModalOpen(true)}
                    onMapClick={handleMapClick}
                    onToggleSave={handleToggleSave}
                    onSelectListing={setSelectedListing}
                    onNavigateTab={navigateToTab}
                    onReportListing={handleOpenReportListing}
                  />
                )}

                {activeTab === 'library' && (
                  <LibraryView
                    listings={listings}
                    savedIds={savedListingIds}
                    currentLocationName={currentLocationName}
                    currentCoords={currentCoords}
                    currentUserId={currentUser.id}
                    onOpenLocationModal={() => setIsLocationModalOpen(true)}
                    onMapClick={handleMapClick}
                    onToggleSave={handleToggleSave}
                    onSelectListing={setSelectedListing}
                    onReportListing={handleOpenReportListing}
                  />
                )}

                {activeTab === 'saved' && (
                  <SavedView
                    savedListings={savedListings}
                    currentUser={currentUser}
                    onRemoveSave={handleToggleSave}
                    onSelectListing={setSelectedListing}
                    onOpenLibrary={() => navigateToTab('library')}
                    onTriggerSignIn={() => {
                      setAuthContextText('Sign in to sync your saved boarding houses across your devices');
                      setShowAuthModal(true);
                    }}
                  />
                )}

                {activeTab === 'messages' && currentUser.role === 'renter' && (
                  <div className="pt-1 pb-8">
                    <HostMessagesPanel
                      currentUser={currentUser}
                      hostListings={listings}
                      inquiries={storageService.getInquiriesForUser(currentUser.id, 'renter')}
                      viewerRole="renter"
                      onUnreadChange={setRenterUnreadMessagesCount}
                      onOpenInquiries={() => navigateToTab('library')}
                    />
                  </div>
                )}

                {activeTab === 'profile' && (
                  <ProfileView
                    currentUser={currentUser}
                    savedCount={savedListingIds.length}
                    onRoleChanged={initiateRoleChangeWithLogout}
                    onLogout={handleDirectLogout}
                    onDeleteProfile={handleDeleteProfile}
                    onUpdateUser={handleUpdateUser}
                    onOpenSavedTab={() => navigateToTab('saved')}
                    onOpenRenterMessages={() => navigateToTab('messages')}
                    onOpenHostDashboard={() => {
                      const latest = storageService.getCurrentUser();
                      if (latest.role === 'host') {
                        setCurrentUser(latest);
                        setListings(storageService.getListings('host', latest.id));
                        setHostSubTab('listings');
                        navigateToTab('home', latest);
                      } else {
                        initiateRoleChangeWithLogout('host');
                      }
                    }}
                    onOpenAdminPortal={() => navigateToTab('admin')}
                    onTriggerSignIn={() => {
                      setAuthContextText('Sign in to save properties and schedule viewing appointments');
                      setShowAuthModal(true);
                    }}
                    onResetData={handleResetData}
                    onOpenRolePrompt={() => setShowRoleSplash(true)}
                    onRefresh={refreshData}
                    onUnreadNotificationsChange={setUnreadNotificationsCount}
                    focusNotificationsSignal={focusNotificationsSignal}
                  />
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Role-Sensitive Bottom Navigation */}
      <BottomNav
        activeTab={forbiddenState ? ('home' as TabKey) : activeTab}
        onTabChange={(tab) => {
          setForbiddenState(null);
          navigateToTab(tab);
        }}
        savedCount={savedListingIds.length}
        unreadMessagesCount={renterUnreadMessagesCount}
        userRole={currentUser.role}
        isHost={currentUser.role === 'host'}
      />

      {/* Listing Details Modal */}
      {selectedListing && (
        <ListingDetailsModal
          listing={selectedListing}
          currentUser={currentUser}
          isSaved={savedListingIds.includes(selectedListing.id)}
          onClose={() => setSelectedListing(null)}
          onToggleSave={handleToggleSave}
          onUserSignedIn={handleAuthSuccess}
        />
      )}

      {/* Location Permission / Selector Modal */}
      <LocationPermissionModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onLocationSelected={handleLocationSelected}
        currentLocationName={currentLocationName}
      />

      {/* Renter Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
        actionContextText={authContextText}
      />

      {/* RBAC Policy Modal */}
      <RolePermissionsModal
        isOpen={isRbacModalOpen}
        onClose={() => setIsRbacModalOpen(false)}
        currentRole={currentUser.role}
        onSelectRole={initiateRoleChangeWithLogout}
      />

      {/* Initial Welcome & Role Selection Splash Prompt (Only Renter, Host, Guest) */}
      <RolePromptSplash
        isOpen={showRoleSplash}
        currentRole={currentUser.role}
        onSelectRole={handleRoleSelectedFromSplash}
        onPersonalizedSignIn={(user) => {
          handleAuthSuccess(user);
          setShowRoleSplash(false);
        }}
        onClose={() => setShowRoleSplash(false)}
        canDismiss={!!sessionStorage.getItem('bh_role_selected_session')}
        noticeMessage={logoutNotice}
      />

      {/* Balay-Inn Platform Overview Splash Screen (Triggered by Clicking Logo) */}
      <PlatformSplashScreen
        isOpen={showPlatformSplash}
        onClose={() => setShowPlatformSplash(false)}
        onOpenAuthModal={() => {
          setShowPlatformSplash(false);
          setAuthContextText('Sign in to access verified boarding houses, saved places, and inquiries');
          setShowAuthModal(true);
        }}
        onExploreListings={() => {
          setShowPlatformSplash(false);
          setActiveTab('home');
        }}
        listings={listings}
        onSelectListing={setSelectedListing}
        savedListingIds={savedListingIds}
        onToggleSave={handleToggleSave}
        onReportListing={handleOpenReportListing}
      />

      {/* Renter Report Listing Modal */}
      <ReportListingModal
        isOpen={isReportModalOpen}
        listing={reportingListing}
        allListings={listings}
        currentUser={currentUser}
        onClose={() => {
          setIsReportModalOpen(false);
          setReportingListing(null);
        }}
        onSuccess={() => {
          refreshData();
        }}
      />

      {/* Logging Out & Persona Transition Sequence */}
      {loggingOutTransition && (
        <LoggingOutModal
          isOpen={loggingOutTransition.isOpen}
          fromRole={loggingOutTransition.fromRole}
          fromName={loggingOutTransition.fromName}
          toRole={loggingOutTransition.toRole}
          toName={loggingOutTransition.toName}
          isDirectLogout={loggingOutTransition.isDirectLogout}
          onComplete={finishLoggingOutTransition}
        />
      )}
    </div>
  );
}
