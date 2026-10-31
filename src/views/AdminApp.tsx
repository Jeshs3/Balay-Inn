import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, 
  FileText, MapPin, Eye, Clock, UserCheck, FileCheck, History, 
  Filter, Ban, Check, ArrowLeft, Lock, LogOut, Key, Search, RefreshCw,
  Mail, Loader2
} from 'lucide-react';
import { BoardingHouseListing, UserProfile, ListingReport, AuditLog } from '../types';
import { storageService, DEMO_USERS } from '../services/storage';
import { signInWithSupabaseAuth } from '../services/userService';
import { formatCapitalizedName } from '../utils/nameFormatter';
import { toFriendlyErrorMessage } from '../utils/friendlyError';
import { BalayInnLogo } from '../components/icons/BalayInnLogo';

export default function AdminApp({ onBackToApp }: { onBackToApp?: () => void } = {}) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('bh_admin_auth') === 'true';
  });
  const [adminEmail, setAdminEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Admin User Profile (Retrieved from authenticated admin session)
  const [adminUser, setAdminUser] = useState<UserProfile>(() => {
    const active = storageService.getCurrentUser();
    if (active && active.role === 'admin') return active;
    return {
      id: 'admin-official',
      name: 'Municipal Administrator',
      email: 'admin@balayinn.ph',
      role: 'admin',
      isHost: false,
      savedListingIds: [],
      createdAt: '2026-01-01T00:00:00Z',
      privacyPreferences: { sharePhoneWithHost: false, allowLocationTracking: false },
    };
  });

  // Active Admin Portal Tab
  const [activeTab, setActiveTab] = useState<'verifications' | 'reports' | 'all_listings' | 'audit'>('verifications');
  const [allListings, setAllListings] = useState<BoardingHouseListing[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [selectedReviewListing, setSelectedReviewListing] = useState<BoardingHouseListing | null>(null);

  // Review Form Checkboxes
  const [checkIdentity, setCheckIdentity] = useState(true);
  const [checkAuth, setCheckAuth] = useState(true);
  const [checkLocation, setCheckLocation] = useState(true);
  const [checkDetails, setCheckDetails] = useState(true);
  const [reviewNote, setReviewNote] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshData = async () => {
    setIsRefreshing(true);
    try {
      await storageService.refreshListingsFromSupabase();
      await storageService.refreshReportsFromSupabase();
      await storageService.refreshAuditLogsFromSupabase();
      setAllListings(storageService.getListings('admin', adminUser.id));
      setReports(storageService.getReports('admin'));
      setAuditLogs(storageService.getAuditLogs('admin'));
    } catch (err) {
      console.warn('Failed to sync from Supabase:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshData();
    }
  }, [isAuthenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailNorm = adminEmail.trim().toLowerCase();
    const pass = passcode.trim();

    if (!emailNorm || !emailNorm.includes('@')) {
      setAuthError('Please enter a valid municipal administrator email address.');
      return;
    }
    if (!pass) {
      setAuthError('Please enter your administrator password.');
      return;
    }

    setIsLoading(true);
    setAuthError(null);

    try {
      const result = await signInWithSupabaseAuth({
        email_ad: emailNorm,
        password: pass,
        selectedRole: 'admin',
      });

      if (!result.success || !result.user) {
        setIsLoading(false);
        setAuthError(toFriendlyErrorMessage(result.error, 'Authentication failed. Please verify your administrator credentials.'));
        return;
      }

      if (result.user.role !== 'admin') {
        setIsLoading(false);
        setAuthError('Access denied: This account does not possess municipal administrator privileges.');
        return;
      }

      sessionStorage.setItem('bh_admin_auth', 'true');
      sessionStorage.setItem('bh_role_selected_session', 'true');
      storageService.setCurrentUser(result.user);
      setAdminUser(result.user);
      setIsAuthenticated(true);
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      setAuthError('Unable to sign in. Please check your credentials or internet connection.');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('bh_admin_auth');
    setIsAuthenticated(false);
  };

  const pendingListings = allListings.filter(l => l.status === 'unverified' || l.status === 'pending_verification' || l.status === 'draft');
  const pendingReports = reports.filter(r => r.status === 'pending_review');

  const handleOpenReview = (listing: BoardingHouseListing) => {
    setSelectedReviewListing(listing);
    setCheckIdentity(listing.verifications.hostIdentity || true);
    setCheckAuth(listing.verifications.authorizationToList || false);
    setCheckLocation(listing.verifications.propertyLocation || false);
    setCheckDetails(listing.verifications.listingDetails || false);
    setReviewNote('');
  };

  const handleDecideVerification = async (decision: 'approve' | 'needs_changes' | 'suspend') => {
    if (!selectedReviewListing) return;

    try {
      await storageService.adminDecideVerification(
        selectedReviewListing.id,
        {
          hostIdentity: checkIdentity,
          hostIdentityType: selectedReviewListing.privateVerification?.idDocumentType || 'National ID',
          authorizationToList: checkAuth,
          authorizationRole: selectedReviewListing.privateVerification?.isOwner ? 'owner' : 'authorized_manager',
          propertyLocation: checkLocation,
          listingDetails: checkDetails,
        },
        decision,
        reviewNote.trim(),
        adminUser
      );

      setActionFeedback(
        decision === 'approve'
          ? `Approved "${selectedReviewListing.title}"! Status updated to Approved / Verified & published live.`
          : decision === 'needs_changes'
          ? `Requested revisions for "${selectedReviewListing.title}". Status updated to Needs Changes.`
          : `Suspended "${selectedReviewListing.title}".`
      );

      setSelectedReviewListing(null);
      setTimeout(() => setActionFeedback(null), 4000);
      await refreshData();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  const handleResolveReport = (reportId: string, action: 'suspend_listing' | 'dismiss') => {
    try {
      const note = prompt(
        action === 'suspend_listing'
          ? 'Enter administrative reason for suspending listing:'
          : 'Enter reason for dismissing report:'
      );
      if (note === null) return;

      storageService.resolveReport(reportId, action, note, adminUser);
      setActionFeedback(`Report marked as: ${action}`);
      setTimeout(() => setActionFeedback(null), 3000);
      refreshData();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  const handleToggleListingStatus = (listingId: string, suspend: boolean) => {
    try {
      storageService.adminToggleSuspension(listingId, suspend, 'Status adjusted by admin portal', adminUser);
      setActionFeedback(`Listing status updated to ${suspend ? 'suspended' : 'approved'}`);
      setTimeout(() => setActionFeedback(null), 3000);
      refreshData();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  // If not authenticated, render dedicated administrative login screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4 font-sans">
        <div className="max-w-md w-full bg-slate-800 rounded-3xl border border-slate-700 p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-3">
              <BalayInnLogo size={44} />
              <div className="w-11 h-11 bg-purple-900/60 border border-purple-500/40 text-purple-300 rounded-2xl flex items-center justify-center shadow-lg">
                <ShieldAlert className="w-6 h-6" />
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white font-poppins">
              Balay-Inn Admin &amp; Verification Desk
            </h1>
            <p className="text-xs text-slate-400">
              Dedicated portal for municipal regulatory review, landlord audit, and anti-scam oversight.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Authorized Municipal Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@municipality.gov.ph"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Municipal Administrator Password
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            {authError && (
              <p className="text-xs text-red-400 font-semibold">{authError}</p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <span>Sign In to Verification Desk</span>
              )}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-700 text-center">
            {onBackToApp ? (
              <button
                type="button"
                onClick={onBackToApp}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Public Seeker App
              </button>
            ) : (
              <a
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Public Seeker App
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Dedicated Portal Topbar */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BalayInnLogo size={34} />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base text-white font-poppins">Balay-Inn Admin Portal</span>
                <span className="text-[10px] bg-purple-900/70 text-purple-300 font-bold px-2 py-0.5 rounded-full border border-purple-500/40">
                  REGULATORY DESK
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Municipal Compliance &amp; Verification Center · Visayas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {onBackToApp ? (
              <button
                type="button"
                onClick={onBackToApp}
                className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors border border-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Seeker App</span>
              </button>
            ) : (
              <a
                href="/"
                className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors border border-slate-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Seeker App</span>
              </a>
            )}

            <button
              onClick={handleLogout}
              className="py-1.5 px-3 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800/60 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
              title="Lock Admin Session"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Administrative Workplace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 space-y-5">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-800">
          <button
            onClick={() => setActiveTab('verifications')}
            className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === 'verifications'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Pending Verifications</span>
            {pendingListings.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-purple-900 text-purple-200 text-[10px]">
                {pendingListings.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === 'reports'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Fraud &amp; Scam Reports</span>
            {pendingReports.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-red-900 text-red-200 text-[10px]">
                {pendingReports.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('all_listings')}
            className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === 'all_listings'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>All Boarding Houses</span>
            <span className="text-[10px] text-slate-400">({allListings.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === 'audit'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Audit Trail</span>
          </button>

          <button
            onClick={refreshData}
            disabled={isRefreshing}
            className="ml-auto px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-800 text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh portal verification data and reports"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-purple-400' : ''}`} />
            <span className="text-[11px] font-semibold">{isRefreshing ? 'Syncing...' : 'Sync Live Data'}</span>
          </button>
        </div>

        {actionFeedback && (
          <div className="p-3 bg-purple-950/80 border border-purple-500/40 rounded-2xl text-xs text-purple-200 font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Tab 1: Pending Verifications */}
        {activeTab === 'verifications' && (
          <div className="space-y-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-white">Pending Landlord Submissions</h3>
                <p className="text-xs text-slate-400">
                  Inspect legal proof (Gov ID, Land Title Deed / SPA, Address) before approving onto search.
                </p>
              </div>
              <span className="text-xs font-bold text-purple-400">
                {pendingListings.length} awaiting inspection
              </span>
            </div>

            {pendingListings.length === 0 ? (
              <div className="bg-slate-900/60 p-8 rounded-3xl border border-slate-800 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-sky-400 mx-auto" />
                <h4 className="font-bold text-sm text-white">All Clear! No Pending Submissions</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  All submitted boarding house listings have been audited. Check back when hosts submit new properties.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingListings.map((listing) => (
                  <div
                    key={listing.id}
                    className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-base text-white">{listing.title}</h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800">
                            Pending Audit
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-purple-400" />
                          <span>{listing.barangay}, {listing.city} · Host: {listing.hostName}</span>
                        </p>
                      </div>

                      <button
                        onClick={() => handleOpenReview(listing)}
                        className="py-1.5 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-colors self-start sm:self-auto shadow-xs"
                      >
                        Inspect Proof &amp; Audit
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase">ID Document</span>
                        <span className="text-slate-300 font-semibold">{listing.privateVerification?.idDocumentType || 'National ID'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase">Ownership Role</span>
                        <span className="text-slate-300 font-semibold">{listing.privateVerification?.isOwner ? 'Property Owner' : 'Authorized Manager'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase">Exact Address</span>
                        <span className="text-slate-300 font-semibold truncate block">{listing.privateVerification?.exactAddress || 'Not provided'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase">Bed Capacity</span>
                        <span className="text-slate-300 font-semibold">{listing.totalAvailableBeds} available beds</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Fraud & Scam Reports */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <h3 className="font-bold text-sm text-white">Renter Scam Reports &amp; Fraud Desk</h3>
              <p className="text-xs text-slate-400">
                Review complaints submitted by tenants regarding deposit fraud, ghost listings, or unauthorized landlords.
              </p>
            </div>

            {reports.length === 0 ? (
              <div className="bg-slate-900/60 p-8 rounded-3xl border border-slate-800 text-center text-xs text-slate-400">
                No scam reports logged in the system.
              </div>
            ) : (
              <div className="space-y-3">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            report.reason === 'payment_pressure' ? 'bg-red-950 text-red-300 border border-red-800' : 'bg-amber-950 text-amber-300'
                          }`}>
                            {report.reason.replace(/_/g, ' ')}
                          </span>
                          <span className="text-xs text-slate-400 font-medium">
                            Reported on {new Date(report.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-white mt-1">Listing ID: {report.listingId}</h4>
                        <p className="text-xs text-slate-300 italic mt-1 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                          &ldquo;{report.details}&rdquo;
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {report.status === 'pending_review' ? (
                          <>
                            <button
                              onClick={() => handleResolveReport(report.id, 'suspend_listing')}
                              className="py-1 px-3 bg-red-900 hover:bg-red-800 text-red-200 rounded-xl text-xs font-bold transition-colors"
                            >
                              Suspend Listing
                            </button>
                            <button
                              onClick={() => handleResolveReport(report.id, 'dismiss')}
                              className="py-1 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
                            >
                              Dismiss
                            </button>
                          </>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-800 px-2 py-1 rounded-lg">
                            Resolved: {report.status.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: All Boarding Houses */}
        {activeTab === 'all_listings' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-white">Boarding House Directory &amp; Compliance</h3>
                <p className="text-xs text-slate-400">Total {allListings.length} registered properties across Visayas.</p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter listings..."
                  className="pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              {allListings
                .filter(l => l.title.toLowerCase().includes(searchQuery.toLowerCase()) || l.barangay.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((listing) => (
                  <div
                    key={listing.id}
                    className="p-3.5 bg-slate-900 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{listing.title}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          listing.status === 'approved' ? 'bg-emerald-950 text-sky-300' : listing.status === 'suspended' ? 'bg-red-950 text-red-300' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {listing.status}
                        </span>
                      </div>
                      <p className="text-slate-400 mt-0.5">
                        {listing.barangay}, {listing.city} · Host: {listing.hostName} ({listing.hostPhone})
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {listing.status === 'approved' && (
                        <button
                          onClick={() => handleToggleListingStatus(listing.id, true)}
                          className="py-1 px-2.5 bg-red-950 hover:bg-red-900 text-red-300 rounded-lg text-xs font-semibold transition-colors"
                        >
                          Suspend
                        </button>
                      )}
                      {listing.status === 'suspended' && (
                        <button
                          onClick={() => handleToggleListingStatus(listing.id, false)}
                          className="py-1 px-2.5 bg-emerald-950 hover:bg-[#152B4A] text-sky-300 rounded-lg text-xs font-semibold transition-colors"
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Tab 4: Audit Trail */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <h3 className="font-bold text-sm text-white">System Audit Trail</h3>
              <p className="text-xs text-slate-400">
                Immutable chronological log of all compliance decisions, status changes, and administrative actions.
              </p>
            </div>

            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-purple-300 uppercase text-[10px] bg-purple-950 px-1.5 py-0.5 rounded">
                        {log.action}
                      </span>
                      <span className="text-slate-200 font-semibold">{log.details}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Administrator: {log.actorName} ({log.actorRole}) · Target: {log.targetType} {log.targetId}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-500 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Verification Inspection Modal */}
        {selectedReviewListing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
            <div className="bg-slate-900 rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-slate-700 p-6 space-y-4 text-xs">
              <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider block">
                    Municipal Legal Inspection
                  </span>
                  <h3 className="font-extrabold text-base text-white">{selectedReviewListing.title}</h3>
                </div>
                <button
                  onClick={() => setSelectedReviewListing(null)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              {/* Document Checkpoints */}
              <div className="space-y-2 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <span className="text-xs font-bold text-slate-300 block mb-1">Audit Checkpoints:</span>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkIdentity}
                    onChange={(e) => setCheckIdentity(e.target.checked)}
                    className="w-4 h-4 text-purple-600 rounded bg-slate-900 border-slate-700"
                  />
                  <span>Host Identity Verified ({selectedReviewListing.privateVerification?.idDocumentType || 'National ID'})</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkAuth}
                    onChange={(e) => setCheckAuth(e.target.checked)}
                    className="w-4 h-4 text-purple-600 rounded bg-slate-900 border-slate-700"
                  />
                  <span>Authorization / Deed Verified ({selectedReviewListing.privateVerification?.authorizationDocName || 'Title Deed'})</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkLocation}
                    onChange={(e) => setCheckLocation(e.target.checked)}
                    className="w-4 h-4 text-purple-600 rounded bg-slate-900 border-slate-700"
                  />
                  <span>Physical Address Verified ({selectedReviewListing.privateVerification?.exactAddress || selectedReviewListing.barangay})</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkDetails}
                    onChange={(e) => setCheckDetails(e.target.checked)}
                    className="w-4 h-4 text-purple-600 rounded bg-slate-900 border-slate-700"
                  />
                  <span>Room Rates &amp; Safety Compliance Verified</span>
                </label>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Audit Notes &amp; Findings (Logged into public audit trail):
                </label>
                <textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="e.g., Verified Title against Land Registration Authority record; confirmed smoke detector installation."
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  rows={2}
                />
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => handleDecideVerification('approve')}
                  className="flex-1 py-2.5 px-3 bg-[#4682B4] hover:bg-sky-500 text-white font-bold rounded-xl text-xs transition-colors"
                >
                  ✓ Approve &amp; Publish
                </button>
                <button
                  onClick={() => handleDecideVerification('needs_changes')}
                  className="flex-1 py-2.5 px-3 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs transition-colors"
                >
                  Request Changes
                </button>
                <button
                  onClick={() => handleDecideVerification('suspend')}
                  className="py-2.5 px-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs transition-colors"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
