import React, { useState, useEffect } from 'react';
import { 
  X, MessageSquare, Calendar, Clock, MapPin, 
  User, Phone, CheckCircle2, AlertCircle, 
  Send, Bed, Check, Loader2
} from 'lucide-react';
import { Inquiry, ChatMessage } from '../types';
import { getMessagesForProperty } from '../services/messageService';
import { isValidUuid } from '../services/mappers';

interface Props {
  isOpen: boolean;
  inquiry: Inquiry | null;
  isHost?: boolean;
  currentUserId?: string;
  onClose: () => void;
  onReply?: (inquiryId: string, replyText: string) => Promise<void> | void;
  onConfirmStay?: (inquiry: Inquiry) => void;
  onCancelRequest?: (inquiry: Inquiry, action: 'cancel_stay' | 'decline' | 'inquire_again') => void;
}

export const InquiryMessageModal: React.FC<Props> = ({
  isOpen,
  inquiry,
  isHost = false,
  currentUserId,
  onClose,
  onReply,
  onConfirmStay,
  onCancelRequest,
}) => {
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [replySuccess, setReplySuccess] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  useEffect(() => {
    if (!isOpen || !inquiry) {
      setThreadMessages([]);
      setReplyError(null);
      return;
    }

    let isMounted = true;
    const participantId = isValidUuid(currentUserId)
      ? currentUserId
      : isHost
      ? inquiry.hostId
      : inquiry.renterId;

    if (!isValidUuid(inquiry.listingId)) {
      setThreadMessages([]);
      return;
    }

    setIsLoadingMessages(true);
    getMessagesForProperty(inquiry.listingId, isValidUuid(participantId) ? participantId : undefined)
      .then((msgs) => {
        if (!isMounted) return;
        // Narrow to conversation involving this renter/host when UUIDs are known
        const filtered = msgs.filter((m) => {
          if (isValidUuid(inquiry.renterId) && isValidUuid(inquiry.hostId)) {
            return (
              (m.senderId === inquiry.renterId && m.receiverId === inquiry.hostId) ||
              (m.senderId === inquiry.hostId && m.receiverId === inquiry.renterId)
            );
          }
          return true;
        });
        setThreadMessages(filtered);
      })
      .catch((err) => {
        console.warn('Could not load conversation messages:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingMessages(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, inquiry?.id, inquiry?.listingId, inquiry?.renterId, inquiry?.hostId, currentUserId, isHost]);

  if (!isOpen || !inquiry) return null;

  const isConfirmed = inquiry.status === 'stay_confirmed';
  const isDeclined = inquiry.status === 'declined';
  const isCancelled = inquiry.status === 'cancelled_by_renter';
  const isViewing = inquiry.type === 'schedule_viewing';
  const hasPhone = Boolean(inquiry.renterPhone && inquiry.renterPhone.trim());
  const hasEmail = Boolean(inquiry.renterEmail && inquiry.renterEmail.trim());

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = replyText.trim();
    if (!cleanText || !onReply) return;
    setIsSending(true);
    setReplyError(null);
    try {
      await onReply(inquiry.id, cleanText);
      setThreadMessages((prev) => [
        ...prev,
        {
          id: `local-${Date.now()}`,
          senderId: currentUserId || inquiry.hostId,
          receiverId: inquiry.renterId,
          propertyId: inquiry.listingId,
          content: cleanText,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      ]);
      setReplySuccess(true);
      setReplyText('');
      setTimeout(() => setReplySuccess(false), 3000);
    } catch (err: any) {
      setReplyError(err?.message || 'Could not send reply. Please check your connection and try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#CFDEEA] flex flex-col max-h-[90dvh] animate-in zoom-in-95 duration-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-[#F6F9FB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#1B365D] text-white flex items-center justify-center shrink-0 shadow-xs">
              <MessageSquare className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-sm sm:text-base text-[#1B365D]">
                  {isHost ? `Message from ${inquiry.renterName}` : 'Conversation with Host'}
                </h3>
              </div>
              <p className="text-[11px] text-[#4A6B82]">
                {new Date(inquiry.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            title="Close message"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs">
          
          {/* Status & Segment Badge */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {isConfirmed ? (
                <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Confirmed Stay</span>
                </span>
              ) : isCancelled || isDeclined ? (
                <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-rose-100 text-rose-900 border border-rose-300 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>{isDeclined ? 'Declined Request' : 'Cancelled by Renter'}</span>
                </span>
              ) : isViewing ? (
                <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-sky-100 text-[#1B365D] border border-sky-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#4682B4]" />
                  <span>Scheduled Viewing Visit</span>
                </span>
              ) : (
                <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Direct Message / Inquiry</span>
                </span>
              )}

              {(inquiry.hostReply || threadMessages.length > 0) && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  ✓ Replied
                </span>
              )}
            </div>

            {inquiry.roomName && (
              <span className="text-[11px] font-bold text-[#1B365D] bg-[#EAF2F8] px-2.5 py-1 rounded-xl border border-[#CFDEEA] flex items-center gap-1">
                <Bed className="w-3.5 h-3.5 text-[#4682B4]" />
                <span>{inquiry.roomName}</span>
              </span>
            )}
          </div>

          {/* Property Context Strip */}
          <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-[#1B365D]">
              <MapPin className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
              <span>{inquiry.listingTitle}</span>
            </div>
            {inquiry.listingAddress && (
              <p className="text-[11px] text-[#4A6B82] pl-5">{inquiry.listingAddress}</p>
            )}

            {(inquiry.preferredViewingDate || inquiry.targetMoveInDate) && (
              <div className="pt-2 mt-1 border-t border-[#CFDEEA]/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                {inquiry.preferredViewingDate && (
                  <div className="flex items-center gap-1.5 text-[#1B365D]">
                    <Calendar className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
                    <span><strong>Viewing:</strong> {inquiry.preferredViewingDate} {inquiry.preferredViewingTime ? `at ${inquiry.preferredViewingTime}` : ''}</span>
                  </div>
                )}
                {inquiry.targetMoveInDate && (
                  <div className="flex items-center gap-1.5 text-[#1B365D]">
                    <Clock className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
                    <span><strong>Target Move-In:</strong> {inquiry.targetMoveInDate}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Renter Contact Info (If Host Viewing) */}
          {isHost && (
            <div className="flex items-center justify-between gap-3 p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#1B365D] text-white font-black text-xs flex items-center justify-center shrink-0">
                  {inquiry.renterName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-[#1B365D] block truncate">{inquiry.renterName}</span>
                  {(hasPhone || hasEmail) && (
                    <div className="flex items-center gap-2 text-[11px] text-[#4A6B82] flex-wrap">
                      {hasPhone && <span>{inquiry.renterPhone}</span>}
                      {hasPhone && hasEmail && <span>·</span>}
                      {hasEmail && <span className="truncate">{inquiry.renterEmail}</span>}
                    </div>
                  )}
                </div>
              </div>

              {hasPhone && (
                <a
                  href={`tel:${inquiry.renterPhone}`}
                  className="py-1.5 px-3 bg-[#EAF2F8] hover:bg-[#CFDEEA] text-[#1B365D] rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-[#CFDEEA] shrink-0"
                  title="Call Renter"
                >
                  <Phone className="w-3.5 h-3.5 text-[#4682B4]" />
                  <span className="hidden sm:inline">Call</span>
                </a>
              )}
            </div>
          )}

          {/* Cancellation Notice if Cancelled */}
          {(isCancelled || isDeclined) && inquiry.renterStatusNote && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl space-y-1 text-rose-950">
              <span className="font-bold block text-rose-900">Cancellation Reason:</span>
              <p className="italic text-[11px] leading-relaxed">"{inquiry.renterStatusNote}"</p>
            </div>
          )}

          {/* Message Thread */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#4A6B82]">
                Message Thread
              </h4>
              {isLoadingMessages && (
                <span className="inline-flex items-center gap-1 text-[10px] text-[#4A6B82]">
                  <Loader2 className="w-3 h-3 animate-spin" /> Loading...
                </span>
              )}
            </div>

            {/* Tenant Initial Request Note */}
            {inquiry.message && (
              <div className="p-4 bg-white rounded-2xl border border-[#CFDEEA] shadow-2xs space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="font-bold text-[#1B365D] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#4682B4]" />
                    <span>{inquiry.renterName}</span>
                  </span>
                  <span className="text-[10px] text-[#8C9E92]">Original Request</span>
                </div>
                <p className="text-xs text-[#2A4736] leading-relaxed whitespace-pre-line font-medium">
                  "{inquiry.message}"
                </p>
              </div>
            )}

            {/* Real public.messages rows */}
            {threadMessages.map((msg) => {
              const isFromHost = isValidUuid(inquiry.hostId)
                ? msg.senderId === inquiry.hostId
                : currentUserId
                ? (isHost ? msg.senderId === currentUserId : msg.senderId !== currentUserId)
                : false;

              return (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-2xl border shadow-2xs space-y-1.5 ${
                    isFromHost
                      ? 'bg-[#EAF2F8] border-[#4682B4]/40 ml-4'
                      : 'bg-white border-[#CFDEEA] mr-4'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 pb-1.5">
                    <span className="font-bold text-[#1B365D] flex items-center gap-1.5">
                      {isFromHost ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-[#4682B4]" />
                      )}
                      <span>{isFromHost ? 'Host Response' : inquiry.renterName}</span>
                    </span>
                    <span className="text-[10px] text-[#4A6B82]">
                      {new Date(msg.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-[#1B365D] leading-relaxed whitespace-pre-line">
                    {msg.content}
                  </p>
                </div>
              );
            })}

            {/* Legacy cached hostReply fallback when no DB message rows loaded */}
            {threadMessages.length === 0 && inquiry.hostReply && (
              <div className="p-4 bg-[#EAF2F8] rounded-2xl border border-[#4682B4]/40 shadow-2xs space-y-2 ml-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#CFDEEA] pb-2">
                  <span className="font-bold text-[#1B365D] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Host Response</span>
                  </span>
                  <span className="text-[10px] text-[#4682B4]">Property Host</span>
                </div>
                <p className="text-xs text-[#1B365D] leading-relaxed whitespace-pre-line">
                  {inquiry.hostReply}
                </p>
              </div>
            )}
          </div>

          {/* Host Reply Form (if host viewing and onReply provided) */}
          {isHost && onReply && (
            <form onSubmit={handleSendReply} className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold text-[#1B365D]">
                {inquiry.hostReply || threadMessages.length > 0 ? 'Send another reply:' : `Reply to ${inquiry.renterName}:`}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  placeholder={
                    isViewing
                      ? 'e.g. Viewing is confirmed! Please look for Ate Nena at the gate...'
                      : 'e.g. Yes, fiber wifi is available and visitors are allowed until 9 PM...'
                  }
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1 text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4]"
                />
                <button
                  type="submit"
                  disabled={isSending || !replyText.trim()}
                  className="py-2.5 px-4 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-50 text-white rounded-xl font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 shadow-2xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSending ? 'Sending...' : 'Send Reply'}</span>
                </button>
              </div>
              {replySuccess && (
                <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Reply sent successfully!</span>
                </p>
              )}
              {replyError && (
                <p className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{replyError}</span>
                </p>
              )}
            </form>
          )}

          {/* Host Stay Confirmation Prompt */}
          {isHost && onConfirmStay && !isConfirmed && !isDeclined && !isCancelled && (
            <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div className="space-y-0.5">
                <span className="font-extrabold text-[#1B365D] block">Accept Renter &amp; Reserve Bed</span>
                <p className="text-[11px] text-emerald-800">
                  Deducts 1 bed from vacancy inventory and confirms reservation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConfirmStay(inquiry);
                }}
                className="py-2 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm Stay</span>
              </button>
            </div>
          )}

          {/* Renter Actions (if Renter viewing and onCancelRequest provided) */}
          {!isHost && onCancelRequest && !isDeclined && !isCancelled && (
            <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
              <span className="text-[11px] text-[#4A6B82]">Need to adjust or cancel this request?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onCancelRequest(inquiry, isConfirmed ? 'decline' : 'cancel_stay');
                  }}
                  className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  {isConfirmed ? 'Decline Confirmed Stay' : 'Cancel Request'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 sm:p-4 border-t border-slate-100 bg-[#F6F9FB] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-4 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
