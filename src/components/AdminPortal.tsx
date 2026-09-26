import React, { useState } from 'react';
import { 
  ShieldAlert, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, 
  FileText, MapPin, Eye, Clock, UserCheck, FileCheck, History, 
  Filter, Ban, Check 
} from 'lucide-react';
import { BoardingHouseListing, UserProfile, ListingReport, AuditLog } from '../types';
import { storageService } from '../services/storage';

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

  const pendingListings = allListings.filter(l => l.status === 'pending_verification');
  const pendingReports = reports.filter(r => r.status === 'pending_review');

  const handleOpenReview = (listing: BoardingHouseListing) => {
    setSelectedReviewListing(listing);
    setCheckIdentity(listing.verifications.hostIdentity || true);
    setCheckAuth(listing.verifications.authorizationToList || false);
    setCheckLocation(listing.verifications.propertyLocation || false);
    setCheckDetails(listing.verifications.listingDetails || false);
    setReviewNote('');
  };

  const handleDecideVerification = (decision: 'approve' | 'needs_changes' | 'suspend') => {
    if (!selectedReviewListing) return;

    try {
      storageService.adminDecideVerification(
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
          ? `Approved "${selectedReviewListing.title}"! It is now published in public search and on the map.`
          : decision === 'needs_changes'
          ? `Requested revisions for "${selectedReviewListing.title}". Host will be notified.`
          : `Suspended "${selectedReviewListing.title}".`
      );

      setSelectedReviewListing(null);
      setAuditLogs(storageService.getAuditLogs(currentUser.role));
      setTimeout(() => setActionFeedback(null), 4000);
      onRefresh();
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

      storageService.resolveReport(reportId, action, note, currentUser);
      setReports(storageService.getReports(currentUser.role));
      setAuditLogs(storageService.getAuditLogs(currentUser.role));
      setActionFeedback(`Report resolved: ${action}`);
      setTimeout(() => setActionFeedback(null), 3000);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#143823] text-white p-5 rounded-3xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#22C55E]" />
            <h2 className="font-extrabold text-xl">Moderator &amp; Trust Control Center</h2>
          </div>
          <p className="text-xs text-[#D2E3D8] mt-1">
            Pajo, Lapu-Lapu City Boarding House Verification &amp; Anti-Fraud Desk
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs bg-white/10 px-3 py-1.5 rounded-full border border-white/20 font-semibold">
            Admin: {currentUser.name}
          </span>
        </div>
      </div>

      {actionFeedback && (
        <div className="p-3 bg-[#E8F0EC] border border-[#15803D] rounded-2xl text-xs text-[#143823] font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#D2E3D8] pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('verifications')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
            activeTab === 'verifications'
              ? 'bg-[#143823] text-white shadow-xs'
              : 'text-[#4D6655] hover:bg-[#FAF9F5]'
          }`}
        >
          Pending Verifications ({pendingListings.length})
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
            activeTab === 'reports'
              ? 'bg-[#143823] text-white shadow-xs'
              : 'text-[#4D6655] hover:bg-[#FAF9F5]'
          }`}
        >
          Reports Queue ({pendingReports.length})
        </button>
        <button
          onClick={() => setActiveTab('all_listings')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
            activeTab === 'all_listings'
              ? 'bg-[#143823] text-white shadow-xs'
              : 'text-[#4D6655] hover:bg-[#FAF9F5]'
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
              ? 'bg-[#143823] text-white shadow-xs'
              : 'text-[#4D6655] hover:bg-[#FAF9F5]'
          }`}
        >
          Audit Log ({auditLogs.length})
        </button>
      </div>

      {/* Tab 1: Pending Verifications */}
      {activeTab === 'verifications' && (
        <div className="space-y-4">
          {pendingListings.length === 0 ? (
            <div className="p-8 bg-white rounded-3xl border border-[#D2E3D8] text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto" />
              <h3 className="font-bold text-base text-[#143823]">All Clear! Verification Queue Empty</h3>
              <p className="text-xs text-[#4D6655]">
                No boarding houses currently awaiting administrative review. New host submissions will appear here.
              </p>
            </div>
          ) : (
            pendingListings.map(listing => (
              <div
                key={listing.id}
                className="p-5 bg-white rounded-3xl border-2 border-[#FCD34D] shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8F0EC] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D] uppercase">
                      Action Required: Pending Verification
                    </span>
                    <span className="text-xs text-[#4D6655]">
                      Submitted by: <strong>{listing.hostName}</strong> ({listing.hostPhone})
                    </span>
                  </div>
                  <span className="text-xs text-[#8C9E92]">
                    Created: {new Date(listing.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-bold text-base text-[#143823]">{listing.title}</h3>
                    <p className="text-xs text-[#4D6655]">{listing.barangay}, {listing.city} · {listing.nearbyLandmark}</p>
                    <p className="text-xs text-[#2A4736] mt-2 line-clamp-2">{listing.fullDescription}</p>

                    <div className="mt-3 flex items-center gap-2 text-xs font-bold text-[#143823]">
                      <span>Rate: ₱{listing.minMonthlyRent.toLocaleString()} - ₱{listing.maxMonthlyRent.toLocaleString()}/mo</span>
                      <span>•</span>
                      <span>{listing.totalCapacity} Total Beds ({listing.totalAvailableBeds} Available)</span>
                    </div>
                  </div>

                  {/* Private Verification Documents Submitted by Host */}
                  <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#D2E3D8] space-y-2 text-xs">
                    <p className="font-bold text-[#143823] uppercase text-[10px] tracking-wider text-[#15803D]">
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
                        <p className="italic text-[#4D6655]">"{listing.privateVerification.notesToAdmin}"</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E8F0EC]">
                  <button
                    onClick={() => onSelectListing(listing)}
                    className="py-2 px-3 text-xs font-bold text-[#4D6655] hover:text-[#143823]"
                  >
                    View Full Details
                  </button>
                  <button
                    onClick={() => handleOpenReview(listing)}
                    className="py-2.5 px-5 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs flex items-center gap-1.5 shadow-xs"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#D2E3D8] animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8F0EC] pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#15803D] uppercase">Audit Review Form</span>
                <h3 className="font-extrabold text-base text-[#143823]">{selectedReviewListing.title}</h3>
              </div>
              <button
                onClick={() => setSelectedReviewListing(null)}
                className="p-1 rounded-full text-gray-500 hover:bg-gray-100"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Crucial Verification Rules */}
            <div className="p-3 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC] text-xs text-[#2A4736] space-y-2">
              <p className="font-bold text-[#143823]">Independent Verification Checklist:</p>
              
              <label className="flex items-start gap-2.5 p-2 bg-white rounded-xl border border-[#D2E3D8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkIdentity}
                  onChange={(e) => setCheckIdentity(e.target.checked)}
                  className="mt-0.5 text-[#15803D] focus:ring-[#15803D]"
                />
                <div>
                  <span className="font-bold text-xs text-[#143823]">1. Host Identity Checked</span>
                  <p className="text-[11px] text-[#4D6655]">
                    Valid ID confirmed ({selectedReviewListing.privateVerification?.idDocumentType}). Contact number verified.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2 bg-white rounded-xl border border-[#D2E3D8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkAuth}
                  onChange={(e) => setCheckAuth(e.target.checked)}
                  className="mt-0.5 text-[#15803D] focus:ring-[#15803D]"
                />
                <div>
                  <span className="font-bold text-xs text-[#143823]">2. Authorization to List Checked</span>
                  <p className="text-[11px] text-[#4D6655]">
                    Title deed or notarized SPA verified. (Utility bills alone are rejected).
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2 bg-white rounded-xl border border-[#D2E3D8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkLocation}
                  onChange={(e) => setCheckLocation(e.target.checked)}
                  className="mt-0.5 text-[#15803D] focus:ring-[#15803D]"
                />
                <div>
                  <span className="font-bold text-xs text-[#143823]">3. Property Location Checked</span>
                  <p className="text-[11px] text-[#4D6655]">
                    {selectedReviewListing.barangay}, {selectedReviewListing.city}. GPS coordinates match exterior facade photo.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2 bg-white rounded-xl border border-[#D2E3D8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkDetails}
                  onChange={(e) => setCheckDetails(e.target.checked)}
                  className="mt-0.5 text-[#15803D] focus:ring-[#15803D]"
                />
                <div>
                  <span className="font-bold text-xs text-[#143823]">4. Listing Details Reviewed</span>
                  <p className="text-[11px] text-[#4D6655]">
                    Transparent rent rates (₱{selectedReviewListing.minMonthlyRent.toLocaleString()}), deposits, utilities, and bed availability disclosed.
                  </p>
                </div>
              </label>
            </div>

            {/* Moderator Note */}
            <div>
              <label className="block text-xs font-bold text-[#143823] mb-1">
                Moderator Decision Note / Revisions Needed
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Approved: Title deed match confirmed. GPS verified at Sitio Sangi, Pajo."
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="w-full text-xs p-2.5 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden"
              />
            </div>

            {/* Decision Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E8F0EC]">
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
                className="py-2.5 px-4 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md flex-2"
              >
                <Check className="w-4 h-4 text-[#22C55E]" />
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
            <div className="p-8 bg-white rounded-3xl border border-[#D2E3D8] text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto" />
              <h3 className="font-bold text-base text-[#143823]">Zero User Reports</h3>
              <p className="text-xs text-[#4D6655]">
                No reports submitted for suspicious pricing or payment pressure.
              </p>
            </div>
          ) : (
            reports.map(rep => (
              <div
                key={rep.id}
                className={`p-4 bg-white rounded-3xl border shadow-xs space-y-3 ${
                  rep.status === 'pending_review' ? 'border-red-300 bg-red-50/20' : 'border-[#D2E3D8]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 uppercase">
                      {rep.reason.replace('_', ' ')}
                    </span>
                    <h4 className="font-bold text-sm text-[#143823]">{rep.listingTitle}</h4>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    rep.status === 'pending_review' ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {rep.status.toUpperCase()}
                  </span>
                </div>

                <p className="text-xs text-[#2A4736] bg-[#FAF9F5] p-3 rounded-xl border border-[#E8F0EC]">
                  <strong>Report Details:</strong> {rep.details}
                </p>

                {rep.adminDecisionNote && (
                  <div className="p-2.5 bg-gray-50 rounded-xl text-xs text-[#4D6655]">
                    <strong>Resolution Note:</strong> {rep.adminDecisionNote}
                  </div>
                )}

                {rep.status === 'pending_review' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleResolveReport(rep.id, 'dismiss')}
                      className="py-1.5 px-3 bg-gray-100 hover:bg-gray-200 text-[#4D6655] rounded-xl text-xs font-bold"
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
              className="p-4 bg-white rounded-3xl border border-[#D2E3D8] shadow-xs flex items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-[#143823] truncate">{listing.title}</h4>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    listing.status === 'approved' ? 'bg-[#E8F0EC] text-[#15803D]' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {listing.status}
                  </span>
                </div>
                <p className="text-[#4D6655] truncate">
                  {listing.barangay}, {listing.city} · Host: {listing.hostName} · ₱{listing.minMonthlyRent.toLocaleString()}/mo
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onSelectListing(listing)}
                  className="py-1.5 px-3 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl font-bold hover:bg-[#E8F0EC]"
                >
                  View
                </button>
                {listing.status === 'approved' ? (
                  <button
                    onClick={() => {
                      const reason = prompt('Reason for suspending listing:');
                      if (reason) {
                        storageService.adminToggleSuspension(listing.id, true, reason, currentUser);
                        onRefresh();
                      }
                    }}
                    className="py-1.5 px-3 bg-red-100 text-red-700 rounded-xl font-bold hover:bg-red-200"
                  >
                    Suspend
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      storageService.adminToggleSuspension(listing.id, false, 'Un-suspended by admin', currentUser);
                      onRefresh();
                    }}
                    className="py-1.5 px-3 bg-[#E8F0EC] text-[#15803D] rounded-xl font-bold hover:bg-[#D6E5DC]"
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
          <div className="p-3 bg-[#FAF9F5] rounded-2xl border border-[#D2E3D8] text-xs text-[#4D6655] flex items-center gap-2">
            <History className="w-4 h-4 text-[#15803D]" />
            <span>Chronological record of all administrative verifications, reports, and bed count updates.</span>
          </div>

          <div className="space-y-2">
            {auditLogs.map(log => (
              <div
                key={log.id}
                className="p-3 bg-white rounded-2xl border border-[#E8F0EC] text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-[#8C9E92] text-[11px]">
                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                  <span className="font-bold text-[#143823]">{log.action}</span>
                </div>
                <p className="text-[#2A4736]">{log.details}</p>
                <div className="text-[10px] text-[#4D6655]">
                  Actor: <strong>{log.actorName}</strong> ({log.actorRole}) · Target: {log.targetType} #{log.targetId}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
