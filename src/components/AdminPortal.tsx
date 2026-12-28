import React, { useState } from 'react';
import { 
  ShieldAlert, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, 
  FileText, MapPin, Eye, Clock, UserCheck, FileCheck, History, 
  Filter, Ban, Check 
} from 'lucide-react';
import { BoardingHouseListing, UserProfile, ListingReport, AuditLog } from '../types';
import { storageService } from '../services/storage';
import { formatCapitalizedName } from '../utils/nameFormatter';

interface Props {
  currentUser: UserProfile;
  allListings: BoardingHouseListing[];
  onRefresh: () => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
}

export const AdminPortal: React.FC<Props> = ({
  currentUser,
  allListings,
  onRefresh,
  onSelectListing,
}) => {
  const [activeTab, setActiveTab] = useState<'verifications' | 'reports' | 'all_listings' | 'audit'>('verifications');
  const [reports, setReports] = useState<ListingReport[]>(() => storageService.getReports(currentUser.role));
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => storageService.getAuditLogs(currentUser.role));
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
    required?: boolean;
    onConfirm: (reason: string) => void;
  } | null>(null);
  const [reasonInput, setReasonInput] = useState('');

  const showError = (msg: string) => {
    setActionError(msg);
    setTimeout(() => setActionError(null), 5000);
  };

  const pendingListings = allListings.filter(l => l.status === 'unverified' || l.status === 'pending_verification' || l.status === 'draft');
  const pendingReports = reports.filter(r => r.status === 'pending_review');

  const handleOpenReview = (listing: BoardingHouseListing) => {
    setSelectedReviewListing(listing);
    setCheckIdentity(Boolean(listing.verifications.hostIdentity));
    setCheckAuth(Boolean(listing.verifications.authorizationToList));
    setCheckLocation(Boolean(listing.verifications.propertyLocation));
    setCheckDetails(Boolean(listing.verifications.listingDetails));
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
        currentUser
      );

      setActionFeedback(
        decision === 'approve'
          ? `Approved "${selectedReviewListing.title}"! Status changed to Approved / Verified & published live.`
          : decision === 'needs_changes'
          ? `Requested revisions for "${selectedReviewListing.title}". Host will be notified.`
          : `Suspended "${selectedReviewListing.title}".`
      );

      setSelectedReviewListing(null);
      await storageService.refreshListingsFromSupabase();
      setAuditLogs(storageService.getAuditLogs(currentUser.role));
      setTimeout(() => setActionFeedback(null), 4000);
      onRefresh();
    } catch (err: any) {
      showError(err.message || 'Action failed');
    }
  };

  const handleResolveReport = (reportId: string, action: 'suspend_listing' | 'dismiss') => {
    setReasonInput('');
    setReasonModal({
      title: action === 'suspend_listing' ? 'Suspend Reported Listing' : 'Dismiss Report',
      label:
        action === 'suspend_listing'
          ? 'Enter administrative reason for suspending listing:'
          : 'Enter reason for dismissing report:',
      confirmText: action === 'suspend_listing' ? 'Confirm Suspension' : 'Dismiss Report',
      onConfirm: (note) => {
        try {
          storageService.resolveReport(reportId, action, note, currentUser);
          setReports(storageService.getReports(currentUser.role));
          setAuditLogs(storageService.getAuditLogs(currentUser.role));
          setActionFeedback(`Report resolved: ${action.replace(/_/g, ' ')}`);
          setTimeout(() => setActionFeedback(null), 3000);
          onRefresh();
        } catch (err: any) {
          showError(err.message || 'Action failed');
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#1B365D] text-white p-5 rounded-3xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#5B9BD5]" />
            <h2 className="font-extrabold text-xl">Moderator &amp; Trust Control Center</h2>
          </div>
          <p className="text-xs text-[#CFDEEA] mt-1">
            Pajo, Lapu-Lapu City Boarding House Verification &amp; Anti-Fraud Desk
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs bg-white/10 px-3 py-1.5 rounded-full border border-white/20 font-semibold">
            Admin: {formatCapitalizedName(currentUser.name)}
          </span>
        </div>
      </div>

      {actionFeedback && (
        <div className="p-3 bg-[#EAF2F8] border border-[#4682B4] rounded-2xl text-xs text-[#1B365D] font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#4682B4] shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-rose-50 border border-rose-300 rounded-2xl text-xs text-rose-800 font-semibold flex items-center gap-2 animate-in fade-in">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#CFDEEA] pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('verifications')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
            activeTab === 'verifications'
              ? 'bg-[#1B365D] text-white shadow-xs'
              : 'text-[#4A6B82] hover:bg-[#F6F9FB]'
          }`}
        >
          Pending Verifications ({pendingListings.length})
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
            activeTab === 'reports'
              ? 'bg-[#1B365D] text-white shadow-xs'
              : 'text-[#4A6B82] hover:bg-[#F6F9FB]'
          }`}
        >
          Reports Queue ({pendingReports.length})
        </button>
        <button
          onClick={() => setActiveTab('all_listings')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
            activeTab === 'all_listings'
              ? 'bg-[#1B365D] text-white shadow-xs'
              : 'text-[#4A6B82] hover:bg-[#F6F9FB]'
          }`}
        >
          All Listings ({allListings.length})
        </button>
        <button
          onClick={() => {
            setActiveTab('audit');
            setAuditLogs(storageService.getAuditLogs(currentUser.role));
          }}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
            activeTab === 'audit'
              ? 'bg-[#1B365D] text-white shadow-xs'
              : 'text-[#4A6B82] hover:bg-[#F6F9FB]'
          }`}
        >
          Audit Log ({auditLogs.length})
        </button>
      </div>

      {/* Tab 1: Pending Verifications */}
      {activeTab === 'verifications' && (
        <div className="space-y-4">
          {pendingListings.length === 0 ? (
            <div className="p-8 bg-white rounded-3xl border border-[#CFDEEA] text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#4682B4] mx-auto" />
              <h3 className="font-bold text-base text-[#1B365D]">All Clear! Verification Queue Empty</h3>
              <p className="text-xs text-[#4A6B82]">
                No boarding houses currently awaiting administrative review. New host submissions will appear here.
              </p>
            </div>
          ) : (
            pendingListings.map(listing => (
              <div
                key={listing.id}
                className="p-5 bg-white rounded-3xl border-2 border-[#FCD34D] shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAF2F8] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D] uppercase">
                      Action Required: Pending Verification
                    </span>
                    <span className="text-xs text-[#4A6B82]">
                      Submitted by: <strong>{listing.hostName}</strong> ({listing.hostPhone})
                    </span>
                  </div>
                  <span className="text-xs text-[#8C9E92]">
                    Created: {new Date(listing.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-bold text-base text-[#1B365D]">{listing.title}</h3>
                    <p className="text-xs text-[#4A6B82]">{listing.barangay}, {listing.city} · {listing.nearbyLandmark}</p>
                    <p className="text-xs text-[#2A4736] mt-2 line-clamp-2">{listing.fullDescription}</p>

                    <div className="mt-3 flex items-center gap-2 text-xs font-bold text-[#1B365D]">
                      <span>Rate: ₱{listing.minMonthlyRent.toLocaleString()} - ₱{listing.maxMonthlyRent.toLocaleString()}/mo</span>
                      <span>•</span>
                      <span>{listing.totalCapacity} Total Beds ({listing.totalAvailableBeds} Available)</span>
                    </div>
                  </div>

                  {/* Private Verification Documents Submitted by Host */}
                  <div className="bg-[#F6F9FB] p-3.5 rounded-2xl border border-[#CFDEEA] space-y-2 text-xs">
                    <p className="font-bold text-[#1B365D] uppercase text-[10px] tracking-wider text-[#4682B4]">
                      🔒 Confidential Verification Dossier (Moderators Only)
                    </p>
                    <div className="space-y-1 text-[#2A4736]">
                      <p>
                        <strong>Exact Private Address:</strong> {listing.privateVerification?.exactAddress || 'Not provided'}
                      </p>
                      <p>
                        <strong>Host ID:</strong> {listing.privateVerification?.idDocumentType || 'National ID'} ({listing.privateVerification?.idDocumentName})
                      </p>
                      <p>
                        <strong>Ownership Claim:</strong> {listing.privateVerification?.isOwner ? 'Property Owner (Title Deed)' : 'Authorized Manager (SPA)'}
                      </p>
                      <p>
                        <strong>Authorization Doc:</strong> {listing.privateVerification?.authorizationDocName}
                      </p>
                      {listing.privateVerification?.notesToAdmin && (
                        <p className="italic text-[#4A6B82]">"{listing.privateVerification.notesToAdmin}"</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#EAF2F8]">
                  <button
                    onClick={() => onSelectListing(listing)}
                    className="py-2 px-3 text-xs font-bold text-[#4A6B82] hover:text-[#1B365D]"
                  >
                    View Full Details
                  </button>
                  <button
                    onClick={() => handleOpenReview(listing)}
                    className="py-2.5 px-5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-2xl font-bold text-xs flex items-center gap-1.5 shadow-xs"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#5B9BD5]" />
                    Review &amp; Approve / Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Review Modal Dialog */}
      {selectedReviewListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#CFDEEA] animate-in fade-in zoom-in-95 duration-200 max-h-[90dvh] overflow-y-auto space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-[#EAF2F8] pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#4682B4] uppercase">Audit Review Form</span>
                <h3 className="font-extrabold text-base text-[#1B365D]">{selectedReviewListing.title}</h3>
              </div>
              <button
                onClick={() => setSelectedReviewListing(null)}
                className="p-1 rounded-full text-gray-500 hover:bg-gray-100"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Crucial Verification Rules */}
            <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#EAF2F8] text-xs text-[#2A4736] space-y-2">
              <p className="font-bold text-[#1B365D]">Independent Verification Checklist:</p>
              
              <label className="flex items-start gap-2.5 p-2 bg-white rounded-xl border border-[#CFDEEA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkIdentity}
                  onChange={(e) => setCheckIdentity(e.target.checked)}
                  className="mt-0.5 text-[#4682B4] focus:ring-[#4682B4]"
                />
                <div>
                  <span className="font-bold text-xs text-[#1B365D]">1. Host Identity Checked</span>
                  <p className="text-[11px] text-[#4A6B82]">
                    Valid ID confirmed ({selectedReviewListing.privateVerification?.idDocumentType}). Contact number verified.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2 bg-white rounded-xl border border-[#CFDEEA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkAuth}
                  onChange={(e) => setCheckAuth(e.target.checked)}
                  className="mt-0.5 text-[#4682B4] focus:ring-[#4682B4]"
                />
                <div>
                  <span className="font-bold text-xs text-[#1B365D]">2. Authorization to List Checked</span>
                  <p className="text-[11px] text-[#4A6B82]">
                    Title deed or notarized SPA verified. (Utility bills alone are rejected).
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2 bg-white rounded-xl border border-[#CFDEEA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkLocation}
                  onChange={(e) => setCheckLocation(e.target.checked)}
                  className="mt-0.5 text-[#4682B4] focus:ring-[#4682B4]"
                />
                <div>
                  <span className="font-bold text-xs text-[#1B365D]">3. Property Location Checked</span>
                  <p className="text-[11px] text-[#4A6B82]">
                    {selectedReviewListing.barangay}, {selectedReviewListing.city}. GPS coordinates match exterior facade photo.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2 bg-white rounded-xl border border-[#CFDEEA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkDetails}
                  onChange={(e) => setCheckDetails(e.target.checked)}
                  className="mt-0.5 text-[#4682B4] focus:ring-[#4682B4]"
                />
                <div>
                  <span className="font-bold text-xs text-[#1B365D]">4. Listing Details Reviewed</span>
                  <p className="text-[11px] text-[#4A6B82]">
                    Transparent rent rates (₱{selectedReviewListing.minMonthlyRent.toLocaleString()}), deposits, utilities, and bed availability disclosed.
                  </p>
                </div>
              </label>
            </div>

            {/* Moderator Note */}
            <div>
              <label className="block text-xs font-bold text-[#1B365D] mb-1">
                Moderator Decision Note / Revisions Needed
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Approved: Title deed match confirmed. GPS verified at Sitio Sangi, Pajo."
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden"
              />
            </div>

            {/* Decision Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#EAF2F8]">
              <button
                type="button"
                onClick={() => handleDecideVerification('needs_changes')}
                className="py-2.5 px-3 bg-orange-100 hover:bg-orange-200 text-orange-900 rounded-2xl font-bold text-xs flex-1"
              >
                Request Revisions
              </button>

              <button
                type="button"
                onClick={() => handleDecideVerification('suspend')}
                className="py-2.5 px-3 bg-red-100 hover:bg-red-200 text-red-900 rounded-2xl font-bold text-xs flex-1"
              >
                Reject / Suspend
              </button>

              <button
                type="button"
                onClick={() => handleDecideVerification('approve')}
                className="py-2.5 px-4 bg-[#1B365D] hover:bg-[#132846] text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md flex-2"
              >
                <Check className="w-4 h-4 text-[#5B9BD5]" />
                Approve &amp; Publish Listing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Reports Queue */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="p-8 bg-white rounded-3xl border border-[#CFDEEA] text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#4682B4] mx-auto" />
              <h3 className="font-bold text-base text-[#1B365D]">Zero User Reports</h3>
              <p className="text-xs text-[#4A6B82]">
                No reports submitted for suspicious pricing or payment pressure.
              </p>
            </div>
          ) : (
            reports.map(rep => (
              <div
                key={rep.id}
                className={`p-4 bg-white rounded-3xl border shadow-xs space-y-3 ${
                  rep.status === 'pending_review' ? 'border-red-300 bg-red-50/20' : 'border-[#CFDEEA]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 uppercase">
                      {rep.reason.replace('_', ' ')}
                    </span>
                    <h4 className="font-bold text-sm text-[#1B365D]">{rep.listingTitle}</h4>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    rep.status === 'pending_review' ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {rep.status.toUpperCase()}
                  </span>
                </div>

                <p className="text-xs text-[#2A4736] bg-[#F6F9FB] p-3 rounded-xl border border-[#EAF2F8]">
                  <strong>Report Details:</strong> {rep.details}
                </p>

                {rep.adminDecisionNote && (
                  <div className="p-2.5 bg-gray-50 rounded-xl text-xs text-[#4A6B82]">
                    <strong>Resolution Note:</strong> {rep.adminDecisionNote}
                  </div>
                )}

                {rep.status === 'pending_review' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleResolveReport(rep.id, 'dismiss')}
                      className="py-1.5 px-3 bg-gray-100 hover:bg-gray-200 text-[#4A6B82] rounded-xl text-xs font-bold"
                    >
                      Dismiss Report
                    </button>
                    <button
                      onClick={() => handleResolveReport(rep.id, 'suspend_listing')}
                      className="py-1.5 px-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      Suspend Listing Immediately
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: All Listings Management */}
      {activeTab === 'all_listings' && (
        <div className="space-y-3">
          {allListings.map(listing => (
            <div
              key={listing.id}
              className="p-4 bg-white rounded-3xl border border-[#CFDEEA] shadow-xs flex items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-[#1B365D] truncate">{listing.title}</h4>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    listing.status === 'approved' ? 'bg-[#EAF2F8] text-[#4682B4]' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {listing.status}
                  </span>
                </div>
                <p className="text-[#4A6B82] truncate">
                  {listing.barangay}, {listing.city} · Host: {listing.hostName} · ₱{listing.minMonthlyRent.toLocaleString()}/mo
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onSelectListing(listing)}
                  className="py-1.5 px-3 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-bold hover:bg-[#EAF2F8]"
                >
                  View
                </button>
                {listing.status === 'approved' ? (
                  <button
                    onClick={() => {
                      setReasonInput('');
                      setReasonModal({
                        title: `Suspend "${listing.title}"`,
                        label: 'Reason for suspending listing:',
                        confirmText: 'Suspend Listing',
                        required: true,
                        onConfirm: (reason) => {
                          if (!reason) return;
                          storageService.adminToggleSuspension(listing.id, true, reason, currentUser);
                          setActionFeedback(`Suspended "${listing.title}".`);
                          setTimeout(() => setActionFeedback(null), 3000);
                          onRefresh();
                        },
                      });
                    }}
                    className="py-1.5 px-3 bg-red-100 text-red-700 rounded-xl font-bold hover:bg-red-200 cursor-pointer"
                  >
                    Suspend
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      storageService.adminToggleSuspension(listing.id, false, 'Un-suspended by admin', currentUser);
                      onRefresh();
                    }}
                    className="py-1.5 px-3 bg-[#EAF2F8] text-[#4682B4] rounded-xl font-bold hover:bg-[#D6E5DC]"
                  >
                    Publish
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Immutable Audit Log */}
      {activeTab === 'audit' && (
        <div className="space-y-2">
          <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] text-xs text-[#4A6B82] flex items-center gap-2">
            <History className="w-4 h-4 text-[#4682B4]" />
            <span>Chronological record of all administrative verifications, reports, and bed count updates.</span>
          </div>

          <div className="space-y-2">
            {auditLogs.map(log => (
              <div
                key={log.id}
                className="p-3 bg-white rounded-2xl border border-[#EAF2F8] text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-[#8C9E92] text-[11px]">
                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                  <span className="font-bold text-[#1B365D]">{log.action}</span>
                </div>
                <p className="text-[#2A4736]">{log.details}</p>
                <div className="text-[10px] text-[#4A6B82]">
                  Actor: <strong>{log.actorName}</strong> ({log.actorRole}) · Target: {log.targetType} #{log.targetId}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Inline Reason Modal */}
      {reasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = reasonInput.trim();
              if (reasonModal.required && !val) return;
              const cb = reasonModal.onConfirm;
              setReasonModal(null);
              cb(val);
            }}
            className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl border border-[#CFDEEA] space-y-4 text-xs my-auto"
          >
            <div className="flex items-center justify-between border-b border-[#EAF2F8] pb-3">
              <h3 className="font-extrabold text-base text-[#1B365D]">{reasonModal.title}</h3>
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1B365D] mb-1.5">{reasonModal.label}</label>
              <textarea
                rows={3}
                autoFocus
                required={Boolean(reasonModal.required)}
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="Enter note..."
                className="w-full p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-xs focus:outline-hidden focus:border-[#4682B4]"
              />
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-[#EAF2F8]">
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="flex-1 py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 px-3 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl font-bold text-xs cursor-pointer"
              >
                {reasonModal.confirmText}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
