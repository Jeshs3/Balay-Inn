import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, 
  FileText, MapPin, Eye, Clock, UserCheck, FileCheck, History, 
  Filter, Ban, Check, ArrowLeft, Lock, LogOut, Key, Search, RefreshCw,
  Mail, Loader2, ExternalLink
} from 'lucide-react';
import { BoardingHouseListing, UserProfile, ListingReport, AuditLog, VerificationDocument } from '../types';
import { storageService } from '../services/storage';
import {
  getVerificationDocumentsForProperty,
  getAllVerificationDocuments,
  reviewVerificationDocument,
} from '../services/verificationDocumentService';
import { getAdminReports, resolveReport as resolveReportInDb } from '../services/reportService';
import { createNotification } from '../services/notificationService';
import { isValidUuid } from '../services/mappers';
import { signInWithSupabaseAuth, checkAdminMembership } from '../services/userService';
import { supabase } from '../lib/supabaseClient';
import { formatCapitalizedName } from '../utils/nameFormatter';
import { toFriendlyErrorMessage } from '../utils/friendlyError';
import { BalayInnLogo } from '../components/icons/BalayInnLogo';

function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function isPendingVerificationDoc(status?: string | null): boolean {
  const s = String(status || 'pending').trim().toLowerCase();
  return s === 'pending' || s === 'under_review' || s === 'submitted';
}

export default function AdminApp({ onBackToApp }: { onBackToApp?: () => void } = {}) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(true);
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
  const [actionError, setActionError] = useState<string | null>(null);
  const [reasonModal, setReasonModal] = useState<{
    title: string;
    label: string;
    confirmText: string;
    onConfirm: (reason: string) => Promise<void> | void;
  } | null>(null);
  const [reasonInput, setReasonInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reviewDocs, setReviewDocs] = useState<VerificationDocument[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [isSavingAction, setIsSavingAction] = useState(false);
  const [verificationDocs, setVerificationDocs] = useState<VerificationDocument[]>([]);
  const [verificationDocsError, setVerificationDocsError] = useState<string | null>(null);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [docStatusFilter, setDocStatusFilter] = useState<'pending' | 'all' | 'approved' | 'needs_changes' | 'rejected'>('pending');
  const [reportStatusFilter, setReportStatusFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [selectedDoc, setSelectedDoc] = useState<VerificationDocument | null>(null);
  const [docAdminNote, setDocAdminNote] = useState('');

  const refreshData = async () => {
    setIsRefreshing(true);
    setVerificationDocsError(null);
    setReportsError(null);
    try {
      const [listingsResult, reportsResult, docsResult] = await Promise.allSettled([
        storageService.refreshListingsFromSupabase(),
        getAdminReports(),
        getAllVerificationDocuments(),
      ]);
      await storageService.refreshAuditLogsFromSupabase();

      if (listingsResult.status === 'fulfilled') {
        setAllListings(storageService.getListings('admin', adminUser.id));
      } else {
        console.warn('Failed to refresh listings:', listingsResult.reason);
        setAllListings(storageService.getListings('admin', adminUser.id));
      }

      if (reportsResult.status === 'fulfilled') {
        setReports(reportsResult.value);
      } else {
        const msg = reportsResult.reason?.message || 'Unable to load reports from Supabase.';
        console.warn('Failed to refresh reports:', reportsResult.reason);
        setReportsError(msg);
      }

      if (docsResult.status === 'fulfilled') {
        setVerificationDocs(docsResult.value);
      } else {
        const msg = docsResult.reason?.message || 'Unable to load verification_documents from Supabase.';
        console.warn('Failed to refresh verification_documents:', docsResult.reason);
        setVerificationDocsError(msg);
      }

      setAuditLogs(storageService.getAuditLogs('admin'));
    } catch (err) {
      console.warn('Failed to sync from Supabase:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    const verifyAdminSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          sessionStorage.removeItem('bh_admin_auth');
          if (active) {
            setIsAuthenticated(false);
            setIsCheckingSession(false);
          }
          return;
        }
        const isMember = await checkAdminMembership(session.user.id);
        const { data: profileRow } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .maybeSingle();

        const profileRoleRaw = String(profileRow?.role || '').trim().toLowerCase();
        const appMetaRoleRaw = String(session.user.app_metadata?.role || '').trim().toLowerCase();
        const hasAdminRole = Boolean(
          isMember ||
            profileRoleRaw === 'admin' ||
            appMetaRoleRaw === 'admin' ||
            profileRow?.is_admin === true ||
            session.user.app_metadata?.is_admin === true
        );
        if (!hasAdminRole) {
          sessionStorage.removeItem('bh_admin_auth');
          if (active) {
            setIsAuthenticated(false);
            setIsCheckingSession(false);
          }
          return;
        }
        if (active) {
          setAdminUser((prev) => ({
            ...prev,
            id: session.user.id,
            name: profileRow?.full_name || profileRow?.name || prev.name,
            email: profileRow?.email || session.user.email || prev.email,
            role: 'admin',
            isHost: false,
          }));
          setIsAuthenticated(true);
          setIsCheckingSession(false);
        }
      } catch {
        sessionStorage.removeItem('bh_admin_auth');
        if (active) {
          setIsAuthenticated(false);
          setIsCheckingSession(false);
        }
      }
    };
    verifyAdminSession();
    return () => {
      active = false;
    };
  }, []);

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
        try {
          await supabase.auth.signOut();
        } catch {}
        sessionStorage.removeItem('bh_admin_auth');
        setIsLoading(false);
        setAuthError('This account does not have administrator access. Please sign in with the admin account used on the Balay-Inn mobile app.');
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

  const handleLogout = async () => {
    sessionStorage.removeItem('bh_admin_auth');
    try {
      await supabase.auth.signOut();
    } catch {}
    setIsAuthenticated(false);
  };

  const pendingDocs = verificationDocs.filter((d) => isPendingVerificationDoc(d.status));
  const filteredDocs = verificationDocs.filter((d) => {
    const s = String(d.status || 'pending').trim().toLowerCase();
    if (docStatusFilter === 'all') return true;
    if (docStatusFilter === 'pending') return isPendingVerificationDoc(s);
    return s === docStatusFilter;
  });

  const pendingReports = reports.filter(r => r.status === 'pending_review');
  const filteredReports = reports.filter((r) => {
    if (reportStatusFilter === 'all') return true;
    if (reportStatusFilter === 'pending') return r.status === 'pending_review';
    return r.status !== 'pending_review';
  });

  const handleOpenReview = async (listing: BoardingHouseListing) => {
    setSelectedReviewListing(listing);
    setCheckIdentity(Boolean(listing.verifications.hostIdentity));
    setCheckAuth(Boolean(listing.verifications.authorizationToList));
    setCheckLocation(Boolean(listing.verifications.propertyLocation));
    setCheckDetails(Boolean(listing.verifications.listingDetails));
    setReviewNote(listing.adminChangeRequestNote || '');
    setReviewDocs([]);
    setIsLoadingDocs(true);
    try {
      const docs = await getVerificationDocumentsForProperty(listing.id);
      setReviewDocs(docs);
    } catch {
      setReviewDocs([]);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const showError = (msg: string) => {
    setActionError(msg);
    setTimeout(() => setActionError(null), 5000);
  };

  const handleDecideVerification = async (decision: 'approve' | 'needs_changes' | 'suspend') => {
    if (!selectedReviewListing || isSavingAction) return;

    setIsSavingAction(true);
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
      setReviewDocs([]);
      setTimeout(() => setActionFeedback(null), 4000);
      await refreshData();
    } catch (err: any) {
      showError(err.message || 'Action failed');
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleOpenDocReview = (doc: VerificationDocument) => {
    setSelectedDoc(doc);
    setDocAdminNote(doc.adminNotes || '');
  };

  const handleReviewDoc = async (status: 'approved' | 'needs_changes' | 'rejected') => {
    if (!selectedDoc || isSavingAction) return;
    setIsSavingAction(true);
    try {
      const updated = await reviewVerificationDocument(selectedDoc.id, status, docAdminNote.trim() || undefined);
      setVerificationDocs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));

      if (isValidUuid(selectedDoc.userId)) {
        const label =
          status === 'approved'
            ? 'Verification Document Approved'
            : status === 'needs_changes'
            ? 'Verification Document Needs Updates'
            : 'Verification Document Rejected';
        const notePart = docAdminNote.trim() ? ` Note: ${docAdminNote.trim()}` : '';
        createNotification({
          userId: selectedDoc.userId,
          propertyId: isValidUuid(selectedDoc.propertyId) ? selectedDoc.propertyId : undefined,
          senderId: isValidUuid(adminUser.id) ? adminUser.id : undefined,
          recipientRole: 'host',
          title: label,
          message: `Your ${selectedDoc.documentType} submission was marked as ${status.replace(/_/g, ' ')}.${notePart}`,
          category: 'VERIFICATION',
        }).catch((err) => console.warn('[Doc review notification]', err));
      }

      await storageService.recordAudit({
        actorId: adminUser.id,
        actorName: adminUser.name,
        actorRole: 'admin',
        action: `DOC_REVIEW_${status.toUpperCase()}`,
        targetId: selectedDoc.id,
        targetType: 'verification_document',
        details: `Marked ${selectedDoc.documentType} as ${status.toUpperCase()}.${docAdminNote.trim() ? ` Note: ${docAdminNote.trim()}` : ''}`,
      });

      setActionFeedback(`Document "${selectedDoc.documentType}" marked as ${status.replace(/_/g, ' ')}.`);
      setSelectedDoc(null);
      setDocAdminNote('');
      setTimeout(() => setActionFeedback(null), 4000);
      await refreshData();
    } catch (err: any) {
      showError(err.message || 'Could not update verification document.');
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleResolveReport = (report: ListingReport, action: 'suspend_listing' | 'dismiss') => {
    setReasonInput('');
    setReasonModal({
      title: action === 'suspend_listing' ? 'Suspend Reported Listing' : 'Dismiss Report',
      label:
        action === 'suspend_listing'
          ? 'Enter administrative reason for suspending listing:'
          : 'Enter reason for dismissing report:',
      confirmText: action === 'suspend_listing' ? 'Confirm Suspension' : 'Dismiss Report',
      onConfirm: async (note) => {
        try {
          const nextDbStatus = action === 'suspend_listing' ? 'ACTIONED' : 'DISMISSED';
          await resolveReportInDb(report.id, nextDbStatus, note || undefined, adminUser.id);

          if (action === 'suspend_listing' && report.listingId) {
            const matchedListing = allListings.find((l) => l.id === report.listingId);
            if (matchedListing) {
              await storageService.adminToggleSuspension(
                report.listingId,
                true,
                `Suspended following report: ${note || report.reason}`,
                adminUser
              );
            }
          }

          await storageService.recordAudit({
            actorId: adminUser.id,
            actorName: adminUser.name,
            actorRole: 'admin',
            action: 'RESOLVE_REPORT',
            targetId: report.id,
            targetType: 'report',
            details: `Action: ${action}. Target: ${report.listingId}. Note: ${note || 'None'}`,
          });

          setActionFeedback(`Report marked as: ${action.replace(/_/g, ' ')}`);
          setTimeout(() => setActionFeedback(null), 3000);
          await refreshData();
        } catch (err: any) {
          showError(err.message || 'Action failed');
        }
      },
    });
  };

  const handleToggleListingStatus = async (listingId: string, suspend: boolean) => {
    if (isSavingAction) return;
    setIsSavingAction(true);
    try {
      await storageService.adminToggleSuspension(listingId, suspend, 'Status adjusted by admin portal', adminUser);
      setActionFeedback(`Listing status updated to ${suspend ? 'suspended' : 'approved'}`);
      setTimeout(() => setActionFeedback(null), 3000);
      await refreshData();
    } catch (err: any) {
      showError(err.message || 'Action failed');
    } finally {
      setIsSavingAction(false);
    }
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4 font-sans">
        <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
          <span>Verifying administrator session...</span>
        </div>
      </div>
    );
  }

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
              Sign in with the same Balay-Inn administrator email and password used in the mobile app.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Administrator Email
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
                Administrator Password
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
            {pendingDocs.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-purple-900 text-purple-200 text-[10px]">
                {pendingDocs.length}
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

        {actionError && (
          <div className="p-3 bg-red-950/80 border border-red-500/40 rounded-2xl text-xs text-red-200 font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Tab 1: Pending Verifications (from public.verification_documents) */}
        {activeTab === 'verifications' && (
          <div className="space-y-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-white">Verification Documents Queue</h3>
                <p className="text-xs text-slate-400">
                  Pulled live from <span className="text-slate-300 font-semibold">verification_documents</span>. Inspect submitted proof files and approve or request updates.
                </p>
              </div>
              <span className="text-xs font-bold text-purple-400 shrink-0">
                {pendingDocs.length} pending · {verificationDocs.length} total
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['pending', 'all', 'approved', 'needs_changes', 'rejected'] as const).map((statusKey) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setDocStatusFilter(statusKey)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    docStatusFilter === statusKey
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {statusKey === 'pending'
                    ? `Pending (${pendingDocs.length})`
                    : statusKey === 'all'
                    ? `All (${verificationDocs.length})`
                    : statusKey.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </button>
              ))}
            </div>

            {verificationDocsError && (
              <div className="p-3 bg-red-950/70 border border-red-500/40 rounded-2xl text-xs text-red-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{verificationDocsError}</span>
              </div>
            )}

            {filteredDocs.length === 0 ? (
              <div className="bg-slate-900/60 p-8 rounded-3xl border border-slate-800 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-sky-400 mx-auto" />
                <h4 className="font-bold text-sm text-white">
                  {docStatusFilter === 'pending'
                    ? 'All Clear! No Pending Verification Documents'
                    : 'No Matching Verification Documents'}
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {verificationDocs.length === 0
                    ? 'No rows were returned from verification_documents yet. Check again when hosts upload proof documents.'
                    : 'Try switching the status filter above to view reviewed documents.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDocs.map((doc) => {
                  const matchedListing = doc.propertyId
                    ? allListings.find((l) => l.id === doc.propertyId)
                    : undefined;
                  const normalizedStatus = String(doc.status || 'pending').trim().toLowerCase();
                  const statusClass =
                    normalizedStatus === 'approved'
                      ? 'bg-emerald-950 text-sky-300 border border-sky-800/50'
                      : normalizedStatus === 'rejected'
                      ? 'bg-red-950 text-red-300 border border-red-800/50'
                      : normalizedStatus === 'needs_changes'
                      ? 'bg-amber-950 text-amber-300 border border-amber-800/50'
                      : 'bg-purple-950 text-purple-200 border border-purple-700/60';
                  const hasSafeUrl = isSafeHttpUrl(doc.documentUrl);

                  return (
                    <div
                      key={doc.id}
                      className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-extrabold text-sm sm:text-base text-white">
                              {doc.documentType}
                            </h4>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${statusClass}`}>
                              {normalizedStatus.replace(/_/g, ' ')}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Submitted {new Date(doc.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {matchedListing ? (
                            <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-purple-400" />
                              <span>
                                {matchedListing.title} · {matchedListing.barangay}, {matchedListing.city} · Host: {matchedListing.hostName}
                              </span>
                            </p>
                          ) : (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {doc.propertyId ? `Property ID: ${doc.propertyId}` : 'Account-level verification'}
                              {doc.userId ? ` · User ID: ${doc.userId}` : ''}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {hasSafeUrl && (
                            <a
                              href={doc.documentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-sky-300 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                            >
                              <span>View File</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            onClick={() => handleOpenDocReview(doc)}
                            className="py-1.5 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                          >
                            Review
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Document Reference</span>
                          <span className="text-slate-300 font-medium truncate block">
                            {doc.documentUrl || 'No file attached'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Submitted By User</span>
                          <span className="text-slate-300 font-medium truncate block">
                            {doc.userId || matchedListing?.hostId || 'Unknown'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Admin Notes</span>
                          <span className="text-slate-300 font-medium truncate block">
                            {doc.adminNotes || '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Fraud & Scam Reports (from public.reports) */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-white">Renter Scam Reports &amp; Fraud Desk</h3>
                <p className="text-xs text-slate-400">
                  Pulled live from <span className="text-slate-300 font-semibold">reports</span>. Review complaints submitted by tenants regarding deposit fraud, ghost listings, or unauthorized landlords.
                </p>
              </div>
              <span className="text-xs font-bold text-red-300 shrink-0">
                {pendingReports.length} open · {reports.length} total
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'pending', 'resolved'] as const).map((statusKey) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setReportStatusFilter(statusKey)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    reportStatusFilter === statusKey
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {statusKey === 'all'
                    ? `All (${reports.length})`
                    : statusKey === 'pending'
                    ? `Pending (${pendingReports.length})`
                    : `Resolved (${reports.length - pendingReports.length})`}
                </button>
              ))}
            </div>

            {reportsError && (
              <div className="p-3 bg-red-950/70 border border-red-500/40 rounded-2xl text-xs text-red-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{reportsError}</span>
              </div>
            )}

            {filteredReports.length === 0 ? (
              <div className="bg-slate-900/60 p-8 rounded-3xl border border-slate-800 text-center text-xs text-slate-400">
                {reports.length === 0
                  ? 'No scam reports found in the reports table.'
                  : 'No reports match the selected filter.'}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReports.map((report) => {
                  const matchedListing = allListings.find((l) => l.id === report.listingId);
                  const displayTitle = matchedListing?.title || report.listingTitle || `Target ${report.listingId.slice(0, 8)}`;
                  const evidence = (report.evidenceUrls || []).filter((u) => isSafeHttpUrl(u));
                  return (
                    <div
                      key={report.id}
                      className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              report.reason === 'payment_pressure' ? 'bg-red-950 text-red-300 border border-red-800' : 'bg-amber-950 text-amber-300'
                            }`}>
                              {report.reason.replace(/_/g, ' ')}
                            </span>
                            {report.targetType && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-slate-800 text-slate-300">
                                {report.targetType}
                              </span>
                            )}
                            <span className="text-xs text-slate-400 font-medium">
                              Reported on {new Date(report.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm text-white mt-1">{displayTitle}</h4>
                          <p className="text-[11px] text-slate-500">
                            {report.listingId ? `Target ID: ${report.listingId}` : 'No target ID'}
                            {report.reporterName || report.reporterId
                              ? ` · Reporter: ${report.reporterName || report.reporterId}`
                              : ''}
                          </p>
                          {report.details && (
                            <p className="text-xs text-slate-300 italic mt-1.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                              &ldquo;{report.details}&rdquo;
                            </p>
                          )}
                          {evidence.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              {evidence.map((url, idx) => (
                                <a
                                  key={`${report.id}-ev-${idx}`}
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-sky-300 font-semibold transition-colors"
                                >
                                  <span>Evidence {idx + 1}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ))}
                            </div>
                          )}
                          {report.status !== 'pending_review' && report.adminDecisionNote && (
                            <p className="text-[11px] text-purple-300 mt-2 bg-purple-950/40 px-2.5 py-1.5 rounded-lg border border-purple-800/40">
                              <span className="font-bold">Decision note:</span> {report.adminDecisionNote}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 flex flex-wrap items-center gap-2">
                          {matchedListing && (
                            <button
                              onClick={() => handleOpenReview(matchedListing)}
                              className="py-1 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Inspect Listing
                            </button>
                          )}
                          {report.status === 'pending_review' ? (
                            <>
                              <button
                                onClick={() => handleResolveReport(report, 'suspend_listing')}
                                disabled={isSavingAction}
                                className="py-1 px-3 bg-red-900 hover:bg-red-800 disabled:opacity-50 text-red-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                              >
                                Suspend Listing
                              </button>
                              <button
                                onClick={() => handleResolveReport(report, 'dismiss')}
                                disabled={isSavingAction}
                                className="py-1 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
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
                  );
                })}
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
                .filter((l) => {
                  const q = searchQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    l.title.toLowerCase().includes(q) ||
                    l.barangay.toLowerCase().includes(q) ||
                    l.city.toLowerCase().includes(q) ||
                    (l.hostName || '').toLowerCase().includes(q)
                  );
                })
                .map((listing) => (
                  <div
                    key={listing.id}
                    className="p-3.5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white text-sm">{listing.title}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          listing.status === 'approved'
                            ? 'bg-emerald-950 text-sky-300'
                            : listing.status === 'suspended'
                            ? 'bg-red-950 text-red-300'
                            : listing.status === 'needs_changes'
                            ? 'bg-amber-950 text-amber-300'
                            : listing.status === 'pending_verification' || listing.status === 'unverified'
                            ? 'bg-purple-950 text-purple-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}>
                          {listing.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-slate-400 mt-0.5">
                        {listing.barangay}, {listing.city} · Host: {listing.hostName} ({listing.hostPhone})
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleOpenReview(listing)}
                        className="py-1 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Inspect
                      </button>
                      {listing.status === 'approved' && (
                        <button
                          onClick={() => handleToggleListingStatus(listing.id, true)}
                          disabled={isSavingAction}
                          className="py-1 px-2.5 bg-red-950 hover:bg-red-900 disabled:opacity-50 text-red-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Suspend
                        </button>
                      )}
                      {listing.status === 'suspended' && (
                        <button
                          onClick={() => handleToggleListingStatus(listing.id, false)}
                          disabled={isSavingAction}
                          className="py-1 px-2.5 bg-emerald-950 hover:bg-[#152B4A] disabled:opacity-50 text-sky-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
            <div className="bg-slate-900 rounded-3xl max-w-xl w-full max-h-[90dvh] overflow-y-auto my-auto border border-slate-700 p-6 space-y-4 text-xs">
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

              {/* Uploaded Verification Documents */}
              <div className="space-y-2 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Submitted Proof Documents</span>
                  <span className="text-[10px] text-slate-500">
                    {isLoadingDocs ? 'Loading...' : `${reviewDocs.length} file${reviewDocs.length === 1 ? '' : 's'}`}
                  </span>
                </div>

                {isLoadingDocs ? (
                  <div className="flex items-center gap-2 text-slate-400 py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                    <span>Loading verification files...</span>
                  </div>
                ) : reviewDocs.length === 0 ? (
                  <p className="text-slate-500 italic py-1">No uploaded documents attached yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {reviewDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-200 block truncate">
                            {doc.documentType}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-purple-300">
                            {doc.status}
                          </span>
                        </div>
                        {doc.documentUrl && (
                          <a
                            href={doc.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold shrink-0 transition-colors"
                          >
                            <span>View</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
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
                  disabled={isSavingAction}
                  className="flex-1 py-2.5 px-3 bg-[#4682B4] hover:bg-sky-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {isSavingAction ? 'Saving...' : '✓ Approve & Publish'}
                </button>
                <button
                  onClick={() => handleDecideVerification('needs_changes')}
                  disabled={isSavingAction}
                  className="flex-1 py-2.5 px-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Request Changes
                </button>
                <button
                  onClick={() => handleDecideVerification('suspend')}
                  disabled={isSavingAction}
                  className="py-2.5 px-3 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Inline Reason Modal (Replaces browser prompt) */}
        {reasonModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (isSavingAction) return;
                const cb = reasonModal.onConfirm;
                const val = reasonInput.trim();
                setIsSavingAction(true);
                try {
                  await cb(val);
                  setReasonModal(null);
                } finally {
                  setIsSavingAction(false);
                }
              }}
              className="bg-slate-900 rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto my-auto border border-slate-700 p-6 space-y-4 text-xs"
            >
              <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                <h3 className="font-extrabold text-base text-white">{reasonModal.title}</h3>
                <button
                  type="button"
                  onClick={() => setReasonModal(null)}
                  disabled={isSavingAction}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer disabled:opacity-50"
                >
                  ✕
                </button>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  {reasonModal.label}
                </label>
                <textarea
                  rows={3}
                  autoFocus
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="Enter note..."
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setReasonModal(null)}
                  disabled={isSavingAction}
                  className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAction}
                  className="flex-1 py-2.5 px-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {isSavingAction ? 'Saving...' : reasonModal.confirmText}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Verification Document Review Modal */}
        {selectedDoc && (() => {
          const linkedListing = selectedDoc.propertyId
            ? allListings.find((l) => l.id === selectedDoc.propertyId)
            : undefined;
          const hasSafeUrl = isSafeHttpUrl(selectedDoc.documentUrl);
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
              <div className="bg-slate-900 rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto my-auto border border-slate-700 p-6 space-y-4 text-xs">
                <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider block">
                      Verification Document Review
                    </span>
                    <h3 className="font-extrabold text-base text-white">{selectedDoc.documentType}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Status: <span className="uppercase font-bold text-purple-300">{String(selectedDoc.status).replace(/_/g, ' ')}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDoc(null)}
                    disabled={isSavingAction}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer disabled:opacity-50"
                  >
                    ✕
                  </button>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block">Submitted File / Reference</span>
                    {hasSafeUrl ? (
                      <a
                        href={selectedDoc.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-semibold mt-1 break-all"
                      >
                        <span>Open Submitted Document</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-slate-200 font-medium break-all">
                        {selectedDoc.documentUrl || 'No file URL attached'}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block">User ID</span>
                      <span className="text-slate-300 break-all">{selectedDoc.userId || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block">Property ID</span>
                      <span className="text-slate-300 break-all">{selectedDoc.propertyId || 'Account-level'}</span>
                    </div>
                  </div>
                  {linkedListing && (
                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-500 uppercase block">Linked Property</span>
                        <span className="text-white font-semibold truncate block">{linkedListing.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDoc(null);
                          handleOpenReview(linkedListing);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold shrink-0 cursor-pointer"
                      >
                        Inspect Property
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Admin Notes (saved to verification_documents.admin_notes):
                  </label>
                  <textarea
                    rows={3}
                    value={docAdminNote}
                    onChange={(e) => setDocAdminNote(e.target.value)}
                    placeholder="e.g., Clear government ID verified against host profile."
                    className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleReviewDoc('approved')}
                    disabled={isSavingAction}
                    className="flex-1 py-2.5 px-3 bg-[#4682B4] hover:bg-sky-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    {isSavingAction ? 'Saving...' : '✓ Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewDoc('needs_changes')}
                    disabled={isSavingAction}
                    className="flex-1 py-2.5 px-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Needs Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewDoc('rejected')}
                    disabled={isSavingAction}
                    className="py-2.5 px-3 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </main>
    </div>
  );
}
