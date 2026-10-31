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
import { ContactCompletionModal } from './components/ContactCompletionModal';
import { PlatformSplashScreen } from './components/PlatformSplashScreen';
import { ReportListingModal } from './components/ReportListingModal';
import { AuthCallback } from './pages/AuthCallback';
import { handlePostOAuthSync } from './services/userService';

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
    if (['home', 'library', 'saved', 'profile', 'host', 'admin'].includes(rawHash)) {
      return rawHash as TabKey;
    }

    // 2. Check query params (?tab=host, ?view=admin, etc.)
    const searchParams = new URLSearchParams(window.location.search);
    const tabParam = searchParams.get('tab') || searchParams.get('view') || searchParams.get('route');
    if (tabParam && ['home', 'library', 'saved', 'profile', 'host', 'admin'].includes(tabParam.toLowerCase())) {
      return tabParam.toLowerCase() as TabKey;
    }

    // 3. Check pathname (/host, /admin, etc.)
    const pathSegment = window.location.pathname.toLowerCase().replace(/^\//, '').split('/')[0];
    if (['home', 'library', 'saved', 'profile', 'host', 'admin'].includes(pathSegment)) {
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
      if (url.hash.includes('host') || url.hash.includes('admin') || url.hash.includes('home')) {
        url.hash = '';
      }
      if (url.searchParams.has('tab') || url.searchParams.has('view')) {
        url.searchParams.delete('tab');
        url.searchParams.delete('view');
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
  const [hostSubTab, setHostSubTab] = useState<'listings' | 'inquiries' | 'create'>('listings');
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
  const [showContactCompletion, setShowContactCompletion] = useState(false);
  const [oauthPendingUser, setOauthPendingUser] = useState<UserProfile | null>(null);

  // Renter Report Listing Modal State
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportingListing, setReportingListing] = useState<BoardingHouseListing | null>(null);

  const handleOpenReportListing = useCallback((listing?: BoardingHouseListing | null) => {
    setReportingListing(listing || null);
    setIsReportModalOpen(true);
  }, []);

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

  // Live Internet Scraper for active Visayas location
  const scrapeListingsForLocation = useCallback(async (locationName: string, coords: Coordinates) => {
    setIsLoadingScrape(true);
    try {
      const res = await fetch(
        `/api/scrape-boarding-houses?location=${encodeURIComponent(locationName)}&lat=${coords.lat}&lng=${coords.lng}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.listings)) {
          storageService.setLiveScrapedListings(data.listings);
          const user = storageService.getCurrentUser();
          setListings(storageService.getListings(user.role, user.id));
        }
      }
    } catch (err) {
      console.warn('Scraping error:', err);
    } finally {
      setIsLoadingScrape(false);
    }
  }, []);

  useEffect(() => {
    // 1. Post-OAuth Sync (Google Sign-In callback)
    handlePostOAuthSync().then((oauthResult) => {
      if (oauthResult?.user) {
        storageService.setCurrentUser(oauthResult.user);
        setCurrentUser(oauthResult.user);
        sessionStorage.setItem('bh_role_selected_session', 'true');
        setShowRoleSplash(false);
        if (oauthResult.needsContactNo) {
          setOauthPendingUser(oauthResult.user);
          setShowContactCompletion(true);
        }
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

    // For Guest, 'profile' is removed per instruction: guest mode has no profile page
    if (activeUser.role === 'guest' && targetTab === 'profile') {
      setShowRoleSplash(true);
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
      if (currentUser.role === 'guest' && requestedTab === 'profile') {
        setShowRoleSplash(true);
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

  // Direct Log Out action: Clears session and returns user to the splash screen
  const handleDirectLogout = () => {
    sessionStorage.removeItem('bh_role_selected_session');
    const guestUser = storageService.switchDemoRole('guest');
    setCurrentUser(guestUser);
    setListings(storageService.getListings('guest', guestUser.id));
    setSavedListingIds(storageService.getSavedListingIds());
    setActiveTab('home');
    updateBrowserUrl('home');
    setLoggingOutTransition(null);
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

  // Update profile revisions (name, phone, isPhoneVerified, character avatar)
  const handleUpdateUser = (updated: UserProfile) => {
    const saved = storageService.updateUserProfile(updated);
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
    storageService.setCurrentUser(signedInUser);
    setCurrentUser(signedInUser);
    setListings(storageService.getListings(signedInUser.role, signedInUser.id));
    setSavedListingIds(storageService.getSavedListingIds());
    if (forbiddenState && forbiddenState.requiredRole !== signedInUser.role) {
      setForbiddenState(null);
    }
    sessionStorage.setItem('bh_role_selected_session', 'true');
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
  const hostListings = listings.filter(l => 
    l.hostId === currentUser.id || 
    (!l.isIllustrativeDemo && (currentUser.role === 'host' || currentUser.isHost))
  );

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 flex flex-col font-sans selection:bg-sky-500/20 selection:text-slate-900">
      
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
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 mb-24">
        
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
                    onOpenHostDashboard={() => navigateToTab('home')}
                    onOpenAdminPortal={() => navigateToTab('admin')}
                    onTriggerSignIn={() => {}}
                    onResetData={handleResetData}
                    onOpenRolePrompt={() => setShowRoleSplash(true)}
                    onRefresh={refreshData}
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
                    onOpenLocationModal={() => setIsLocationModalOpen(true)}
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

                {activeTab === 'profile' && (
                  <ProfileView
                    currentUser={currentUser}
                    savedCount={savedListingIds.length}
                    onRoleChanged={initiateRoleChangeWithLogout}
                    onLogout={handleDirectLogout}
                    onDeleteProfile={handleDeleteProfile}
                    onUpdateUser={handleUpdateUser}
                    onOpenSavedTab={() => navigateToTab('saved')}
                    onOpenHostDashboard={() => {
                      initiateRoleChangeWithLogout('host');
                    }}
                    onOpenAdminPortal={() => navigateToTab('admin')}
                    onTriggerSignIn={() => {
                      setAuthContextText('Sign in to save properties and schedule viewing appointments');
                      setShowAuthModal(true);
                    }}
                    onResetData={handleResetData}
                    onOpenRolePrompt={() => setShowRoleSplash(true)}
                    onRefresh={refreshData}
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

      {/* Third-Party Profile Contact Number Completion Step */}
      <ContactCompletionModal
        isOpen={showContactCompletion}
        user={oauthPendingUser || currentUser}
        onComplete={(updatedUser) => {
          setShowContactCompletion(false);
          setOauthPendingUser(null);
          setCurrentUser(updatedUser);
          refreshData();
        }}
        onClose={() => setShowContactCompletion(false)}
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
