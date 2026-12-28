import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  MessageSquare,
  Send,
  RefreshCw,
  Search,
  Loader2,
  ArrowLeft,
  Building,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { BoardingHouseListing, ChatMessage, Inquiry, UserProfile } from '../types';
import { getMessagesForUser, sendMessage, markMessagesRead } from '../services/messageService';
import { supabase } from '../lib/supabaseClient';
import { isValidUuid } from '../services/mappers';
import { formatCapitalizedName } from '../utils/nameFormatter';
import { toFriendlyErrorMessage } from '../utils/friendlyError';
import { useOnlineUserIds } from '../services/presenceService';

interface Props {
  currentUser: UserProfile;
  hostListings: BoardingHouseListing[];
  inquiries: Inquiry[];
  viewerRole?: 'host' | 'renter';
  onUnreadChange?: (count: number) => void;
  onOpenInquiries?: () => void;
}

interface ParticipantInfo {
  name: string;
  email?: string;
}

interface Conversation {
  key: string;
  otherUserId: string;
  otherUserName: string;
  otherUserEmail?: string;
  propertyId?: string;
  propertyTitle: string;
  messages: ChatMessage[];
  lastMessage: ChatMessage;
  unreadCount: number;
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const HostMessagesPanel: React.FC<Props> = ({
  currentUser,
  hostListings,
  inquiries,
  viewerRole = 'host',
  onUnreadChange,
  onOpenInquiries,
}) => {
  const isRenterView = viewerRole === 'renter';
  const fallbackOtherLabel = isRenterView ? 'Host' : 'Renter';
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [participants, setParticipants] = useState<Record<string, ParticipantInfo>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const onlineUserIds = useOnlineUserIds();

  const loadMessages = useCallback(async () => {
    if (!isValidUuid(currentUser.id)) {
      setMessages([]);
      onUnreadChange?.(0);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const rows = await getMessagesForUser(currentUser.id);
      setMessages(rows);

      const otherIds = Array.from(
        new Set(
          rows
            .map((m) => (m.senderId === currentUser.id ? m.receiverId : m.senderId))
            .filter((id): id is string => Boolean(id && isValidUuid(id) && id !== currentUser.id))
        )
      );

      if (otherIds.length > 0) {
        const { data: profileRows } = await supabase
          .from('user_profiles')
          .select('user_id, name, email_ad')
          .in('user_id', otherIds);

        if (profileRows && profileRows.length > 0) {
          const map: Record<string, ParticipantInfo> = {};
          profileRows.forEach((p: any) => {
            if (p.user_id) {
              map[p.user_id] = {
                name: p.name ? formatCapitalizedName(p.name) : fallbackOtherLabel,
                email: p.email_ad || undefined,
              };
            }
          });
          setParticipants((prev) => ({ ...prev, ...map }));
        }
      }
    } catch (err: any) {
      setErrorMsg(toFriendlyErrorMessage(err?.message || 'Unable to load messages right now.'));
    } finally {
      setIsLoading(false);
    }
  }, [currentUser.id]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const conversations = useMemo<Conversation[]>(() => {
    const listingTitleMap = new Map<string, string>();
    hostListings.forEach((l) => listingTitleMap.set(l.id, l.title));
    inquiries.forEach((inq) => {
      if (inq.listingId && inq.listingTitle && !listingTitleMap.has(inq.listingId)) {
        listingTitleMap.set(inq.listingId, inq.listingTitle);
      }
    });

    const inquiryUserMap = new Map<string, ParticipantInfo>();
    inquiries.forEach((inq) => {
      if (inq.renterId) {
        inquiryUserMap.set(inq.renterId, {
          name: inq.renterName ? formatCapitalizedName(inq.renterName) : 'Renter',
          email: inq.renterEmail || undefined,
        });
      }
    });

    const groups = new Map<string, ChatMessage[]>();
    messages.forEach((msg) => {
      const otherId = msg.senderId === currentUser.id ? msg.receiverId : msg.senderId;
      if (!otherId) return;
      const key = `${msg.propertyId || 'general'}::${otherId}`;
      const list = groups.get(key) || [];
      list.push(msg);
      groups.set(key, list);
    });

    const list: Conversation[] = [];
    groups.forEach((msgs, key) => {
      const sorted = [...msgs].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      const lastMessage = sorted[sorted.length - 1];
      const [propPart, otherUserId] = key.split('::');
      const propertyId = propPart === 'general' ? undefined : propPart;
      const pInfo = participants[otherUserId] || inquiryUserMap.get(otherUserId);
      const unreadCount = sorted.filter((m) => m.receiverId === currentUser.id && !m.isRead).length;

      list.push({
        key,
        otherUserId,
        otherUserName: pInfo?.name || fallbackOtherLabel,
        otherUserEmail: pInfo?.email,
        propertyId,
        propertyTitle: (propertyId && listingTitleMap.get(propertyId)) || 'Property Inquiry',
        messages: sorted,
        lastMessage,
        unreadCount,
      });
    });

    list.sort(
      (a, b) =>
        new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime()
    );

    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.otherUserName.toLowerCase().includes(q) ||
        c.propertyTitle.toLowerCase().includes(q) ||
        c.lastMessage.content.toLowerCase().includes(q)
    );
  }, [messages, currentUser.id, hostListings, inquiries, participants, searchQuery, fallbackOtherLabel]);

  // Auto-select first conversation on desktop when loaded
  useEffect(() => {
    if (!selectedKey && conversations.length > 0) {
      setSelectedKey(conversations[0].key);
    } else if (selectedKey && !conversations.some((c) => c.key === selectedKey) && conversations.length > 0) {
      setSelectedKey(conversations[0].key);
    }
  }, [conversations, selectedKey]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.key === selectedKey) || null,
    [conversations, selectedKey]
  );

  // Sync total unread count to parent cleanly after render (never inside setMessages updater)
  useEffect(() => {
    const unreadTotal = messages.filter((m) => m.receiverId === currentUser.id && !m.isRead).length;
    onUnreadChange?.(unreadTotal);
  }, [messages, currentUser.id, onUnreadChange]);

  // Mark unread incoming messages in the active conversation as read
  useEffect(() => {
    if (!activeConversation) return;
    const unreadIds = activeConversation.messages
      .filter((m) => m.receiverId === currentUser.id && !m.isRead)
      .map((m) => m.id);
    if (unreadIds.length === 0) return;

    setMessages((prev) =>
      prev.map((m) => (unreadIds.includes(m.id) ? { ...m, isRead: true } : m))
    );
    void markMessagesRead(unreadIds);
  }, [activeConversation?.key, activeConversation?.unreadCount, currentUser.id]);

  // Scroll to bottom when active thread messages change
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeConversation?.key, activeConversation?.messages.length]);

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedKey(conv.key);
    setMobileShowThread(true);
    setErrorMsg(null);
    setSentNotice(null);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation) return;
    const clean = replyText.trim();
    if (!clean) return;

    setIsSending(true);
    setErrorMsg(null);
    try {
      const saved = await sendMessage({
        senderId: currentUser.id,
        receiverId: activeConversation.otherUserId,
        propertyId: activeConversation.propertyId,
        content: clean,
      });
      setMessages((prev) => [...prev, saved]);
      setReplyText('');
      setSentNotice('Reply sent');
      setTimeout(() => setSentNotice(null), 2500);
    } catch (err: any) {
      setErrorMsg(toFriendlyErrorMessage(err?.message || 'Unable to send your reply. Please try again.'));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="p-4 bg-white rounded-3xl border border-[#CFDEEA] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div>
          <h3 className="font-bold text-base text-[#1B365D] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#4682B4]" />
            <span>Messages</span>
          </h3>
          <p className="text-xs text-[#4A6B82] mt-0.5">
            {isRenterView
              ? 'View your conversations with property hosts and reply directly here.'
              : 'View renter conversations and reply directly from the web.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadMessages}
          disabled={isLoading}
          className="h-9 px-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#4682B4] ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isLoading && messages.length === 0 ? (
        <div className="p-10 bg-white rounded-3xl border border-[#CFDEEA] text-center space-y-2">
          <Loader2 className="w-6 h-6 text-[#4682B4] animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#4A6B82]">Loading your messages...</p>
        </div>
      ) : conversations.length === 0 && !searchQuery ? (
        <div className="p-10 bg-white rounded-3xl border border-[#CFDEEA] text-center space-y-3">
          <MessageSquare className="w-9 h-9 text-[#8C9E92] mx-auto" />
          <div>
            <h4 className="font-bold text-sm text-[#1B365D]">No messages yet</h4>
            <p className="text-xs text-[#4A6B82] mt-1 max-w-sm mx-auto">
              {isRenterView
                ? 'When you message a host from any listing, your conversation will appear here so you can reply.'
                : 'When renters send you a direct message about one of your properties, it will appear here so you can reply.'}
            </p>
          </div>
          {onOpenInquiries && (
            <button
              type="button"
              onClick={onOpenInquiries}
              className="h-9 px-4 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold transition cursor-pointer"
            >
              {isRenterView ? 'Explore properties' : 'View viewing requests'}
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#CFDEEA] shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[480px]">
          {/* Left: Conversation List */}
          <div
            className={`md:col-span-4 border-b md:border-b-0 md:border-r border-[#EAF2F8] flex flex-col ${
              mobileShowThread ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="p-3 border-b border-[#EAF2F8]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8C9E92] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isRenterView ? 'Search host or property...' : 'Search renter or property...'}
                  className="w-full h-9 pl-8 pr-3 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-xs text-[#1B365D] focus:outline-hidden focus:border-[#4682B4]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#EAF2F8] max-h-[440px]">
              {conversations.length === 0 ? (
                <p className="p-4 text-xs text-[#4A6B82] text-center">No matching conversations.</p>
              ) : (
                conversations.map((conv) => {
                  const isActive = conv.key === activeConversation?.key;
                  return (
                    <button
                      key={conv.key}
                      type="button"
                      onClick={() => handleSelectConversation(conv)}
                      className={`w-full p-3.5 text-left transition cursor-pointer flex items-start gap-2.5 ${
                        isActive ? 'bg-[#EAF2F8]' : 'hover:bg-[#F6F9FB]'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <div className="w-9 h-9 rounded-xl bg-[#1B365D] text-white text-xs font-bold flex items-center justify-center">
                          {conv.otherUserName.charAt(0).toUpperCase()}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                            onlineUserIds.has(conv.otherUserId) ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                          title={onlineUserIds.has(conv.otherUserId) ? 'Online now' : 'Offline'}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1B365D] truncate">
                            {conv.otherUserName}
                          </span>
                          <span className="text-[10px] text-[#8C9E92] shrink-0">
                            {formatMessageTime(conv.lastMessage.createdAt)}
                          </span>
                        </div>
                        <p className="text-[10px] font-semibold text-[#4682B4] truncate flex items-center gap-1">
                          <Building className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{conv.propertyTitle}</span>
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-[11px] truncate ${
                              conv.unreadCount > 0 ? 'font-semibold text-[#1B365D]' : 'text-[#4A6B82]'
                            }`}
                          >
                            {conv.lastMessage.senderId === currentUser.id ? 'You: ' : ''}
                            {conv.lastMessage.content}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#4682B4] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Active Conversation Thread */}
          <div
            className={`md:col-span-8 flex flex-col bg-[#F6F9FB]/50 ${
              mobileShowThread ? 'flex' : 'hidden md:flex'
            }`}
          >
            {!activeConversation ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#4A6B82] space-y-2">
                <MessageSquare className="w-7 h-7 text-[#8C9E92]" />
                <p className="text-xs font-semibold">Select a conversation to view and reply.</p>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="px-4 py-3 bg-white border-b border-[#EAF2F8] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      className="md:hidden p-1.5 rounded-lg hover:bg-[#EAF2F8] text-[#1B365D] cursor-pointer"
                      aria-label="Back to conversations"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="relative shrink-0">
                      <div className="w-9 h-9 rounded-xl bg-[#EAF2F8] text-[#1B365D] text-xs font-bold flex items-center justify-center border border-[#CFDEEA]">
                        {activeConversation.otherUserName.charAt(0).toUpperCase()}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                          onlineUserIds.has(activeConversation.otherUserId) ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h4 className="text-xs font-bold text-[#1B365D] break-words">
                          {activeConversation.otherUserName}
                        </h4>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                            onlineUserIds.has(activeConversation.otherUserId)
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {onlineUserIds.has(activeConversation.otherUserId) ? 'Online now' : 'Offline'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#4682B4] break-words">
                        {activeConversation.propertyTitle}
                      </p>
                    </div>
                  </div>
                  {sentNotice && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{sentNotice}</span>
                    </span>
                  )}
                </div>

                {/* Messages Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[380px]">
                  {activeConversation.messages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words ${
                            isMine
                              ? 'bg-[#1B365D] text-white rounded-br-sm'
                              : 'bg-white text-[#1B365D] border border-[#CFDEEA] rounded-bl-sm'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-[#8C9E92] mt-1 px-1">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })}
                  <div ref={threadEndRef} />
                </div>

                {/* Reply Composer */}
                <form
                  onSubmit={handleSendReply}
                  className="p-3 bg-white border-t border-[#EAF2F8] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${activeConversation.otherUserName}...`}
                    disabled={isSending}
                    className="flex-1 h-10 px-3.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-xs text-[#1B365D] focus:outline-hidden focus:border-[#4682B4] disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !replyText.trim()}
                    className="h-10 px-4 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
                  >
                    {isSending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Send</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
