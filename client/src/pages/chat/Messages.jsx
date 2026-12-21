import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  PaperPlaneTilt,
  Check,
  Checks,
  UserCircle,
  WarningCircle,
  ArrowLeft,
} from '@phosphor-icons/react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';

const formatDateSeparator = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfTarget) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
};

const getDayKey = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const deduplicateConversations = (list) => {
  const seen = new Set();
  const result = [];
  for (const conv of list) {
    if (!conv?.id || seen.has(conv.id)) continue;
    seen.add(conv.id);
    result.push(conv);
  }
  return result;
};

const Messages = () => {
  const { user } = useAuth();
  const { socket, onlineUsers, isConnected } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetUserId = searchParams.get('userId');

  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState(null);
  const [typingUsers, setTypingUsers] = useState(new Set());

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const selectConversation = useCallback(async (conv) => {
    if (!conv?.id) return;

    setActiveConversation(conv);
    setTypingUsers(new Set());
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    setMessagesLoading(true);
    setMessagesError(null);

    try {
      const { data } = await api.get(`/chat/messages/${conv.id}`);
      const fetchedMessages = Array.isArray(data) ? data : (data?.messages || []);
      setMessages(fetchedMessages);

      const hasUnread =
        (conv.unreadCount || 0) > 0 ||
        fetchedMessages.some((m) => !m.isRead && m.senderId !== user?.id);

      if (hasUnread) {
        if (socket) {
          socket.emit('mark_read', conv.id);
        }
        setConversations((prev) =>
          prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch (err) {
      console.error('Error fetching messages:', err);
      setMessagesError(err.response?.data?.message || 'Failed to load messages.');
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  }, [socket, user?.id]);

  const fetchConversations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/chat/conversations');
      let convList = Array.isArray(data) ? data : (data?.conversations || []);

      if (targetUserId && targetUserId !== user?.id) {
        let targetConv = convList.find((c) => c.otherUser?.id === targetUserId);
        if (!targetConv) {
          const res = await api.get(`/chat/conversations/${targetUserId}`);
          if (res.data?.conversation) {
            targetConv = res.data.conversation;
            convList = [targetConv, ...convList.filter((c) => c.id !== targetConv.id)];
          } else if (res.data?.conversationId) {
            const refreshed = await api.get('/chat/conversations');
            convList = Array.isArray(refreshed.data)
              ? refreshed.data
              : (refreshed.data?.conversations || []);
            targetConv = convList.find((c) => c.id === res.data.conversationId);
          }
        }
        setConversations(deduplicateConversations(convList));
        if (targetConv) {
          selectConversation(targetConv);
        }
        setSearchParams({}, { replace: true });
      } else {
        const deduped = deduplicateConversations(convList);
        setConversations(deduped);
        if (deduped.length > 0 && !activeConversation) {
          selectConversation(deduped[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setError(err.response?.data?.message || 'Failed to load conversations.');
    } finally {
      setIsLoading(false);
    }
  }, [targetUserId, user?.id, activeConversation, selectConversation, setSearchParams]);

  useEffect(() => {
    fetchConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUserId]);

  // Join and leave the active conversation Socket.IO room
  useEffect(() => {
    if (!socket || !activeConversation?.id) return;

    socket.emit('join_conversation', activeConversation.id);

    return () => {
      socket.emit('leave_conversation', activeConversation.id);
    };
  }, [socket, isConnected, activeConversation?.id]);

  // Query online statuses for all conversation partners
  useEffect(() => {
    if (!socket || conversations.length === 0) return;

    const partnerIds = conversations
      .map((c) => c.otherUser?.id)
      .filter(Boolean);

    if (partnerIds.length > 0) {
      socket.emit('check_online', partnerIds);
    }
  }, [socket, isConnected, conversations]);

  // Listen for real-time messaging, read receipts, and typing indicators
  useEffect(() => {
    if (!socket) return;

    const updateConversationList = (msg, isActive) => {
      let found = false;
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === msg.conversationId);
        if (idx === -1) return prev;
        found = true;

        const next = [...prev];
        const existing = next[idx];
        const alreadyRecorded = existing.lastMessage?.id === msg.id;
        const shouldIncrementUnread =
          !isActive && !alreadyRecorded && msg.senderId !== user?.id;

        const updated = {
          ...existing,
          lastMessage: msg,
          unreadCount: shouldIncrementUnread
            ? (existing.unreadCount || 0) + 1
            : existing.unreadCount || 0,
        };

        next.splice(idx, 1);
        next.unshift(updated);
        return next;
      });

      if (!found) {
        fetchConversations();
      }
    };

    const handleReceiveMessage = (msg) => {
      const isActive = activeConversation?.id === msg.conversationId;
      updateConversationList(msg, isActive);

      if (isActive) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        if (msg.senderId !== user?.id) {
          socket.emit('mark_read', msg.conversationId);
        }
      }
    };

    const handleNewMessageNotification = (msg) => {
      const isActive = activeConversation?.id === msg.conversationId;
      if (!isActive) {
        updateConversationList(msg, false);
      }
    };

    const handleMessagesRead = ({ conversationId, readBy }) => {
      if (readBy === user?.id) return;

      if (activeConversation?.id === conversationId) {
        setMessages((prev) =>
          prev.map((m) => (m.senderId === user?.id ? { ...m, isRead: true } : m))
        );
      }

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conversationId) return c;
          if (!c.lastMessage || c.lastMessage.senderId !== user?.id) return c;
          return {
            ...c,
            lastMessage: { ...c.lastMessage, isRead: true },
          };
        })
      );
    };

    const handleTyping = ({ conversationId, userId: typingUserId }) => {
      if (conversationId !== activeConversation?.id || typingUserId === user?.id) return;
      setTypingUsers((prev) => {
        const next = new Set(prev);
        next.add(typingUserId);
        return next;
      });
    };

    const handleStopTyping = ({ conversationId, userId: typingUserId }) => {
      if (conversationId !== activeConversation?.id) return;
      setTypingUsers((prev) => {
        const next = new Set(prev);
        next.delete(typingUserId);
        return next;
      });
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('new_message_notification', handleNewMessageNotification);
    socket.on('messages_read', handleMessagesRead);
    socket.on('typing', handleTyping);
    socket.on('stop_typing', handleStopTyping);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('new_message_notification', handleNewMessageNotification);
      socket.off('messages_read', handleMessagesRead);
      socket.off('typing', handleTyping);
      socket.off('stop_typing', handleStopTyping);
    };
  }, [socket, activeConversation?.id, user?.id, fetchConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const handleSendMessage = (e) => {
    e?.preventDefault();
    const trimmed = newMessage.trim();
    if (!trimmed || !activeConversation?.id || !socket || !isConnected) return;

    socket.emit('send_message', {
      conversationId: activeConversation.id,
      content: trimmed,
    });

    socket.emit('stop_typing', activeConversation.id);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    setNewMessage('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    if (socket && activeConversation?.id) {
      if (!typingTimeoutRef.current) {
        socket.emit('typing', activeConversation.id);
      }

      clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop_typing', activeConversation.id);
        typingTimeoutRef.current = null;
      }, 2000);
    }
  };

  const renderAvatar = (u, size = 'w-10 h-10') => (
    <div
      className={`${size} rounded-full flex items-center justify-center font-bold text-lg overflow-hidden bg-[var(--color-sidebar)] text-[var(--color-primary-400)] shrink-0 border border-[var(--color-border)] relative`}
    >
      {u?.profile?.profilePicture ? (
        <img
          src={u.profile.profilePicture}
          alt={u?.name || 'Profile'}
          className="h-full w-full object-cover"
        />
      ) : (
        u?.name?.charAt(0) || 'U'
      )}
      {u?.id && onlineUsers.has(u.id) && (
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[var(--color-success)] border-2 border-[var(--color-sidebar)] rounded-full" />
      )}
    </div>
  );

  return (
    <div className="h-[calc(100vh-8rem)] flex">
      <div className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] shadow-sm w-full h-full flex overflow-hidden">
        {/* Conversations Sidebar */}
        <div
          className={`${
            activeConversation ? 'hidden md:flex' : 'flex'
          } w-full md:w-1/3 border-r border-[var(--color-border)] flex-col bg-[var(--color-sidebar)]/30 md:min-w-[280px]`}
        >
          <div className="p-5 border-b border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-between">
            <h2 className="text-xl font-bold text-[var(--color-text-main)]">Messages</h2>
            {!isConnected && (
              <span className="text-[11px] font-medium text-[var(--color-warning)]">
                Connecting...
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 space-y-3 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <div className="w-10 h-10 rounded-full bg-[var(--color-card-hover)] shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-28 rounded bg-[var(--color-card-hover)]" />
                      <div className="h-3 w-40 rounded bg-[var(--color-card-hover)]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="p-6 text-center">
                <WarningCircle size={40} className="text-[var(--color-error)] mx-auto mb-2" />
                <p className="text-sm text-[var(--color-text-main)] font-medium">{error}</p>
                <button
                  type="button"
                  onClick={fetchConversations}
                  className="mt-3 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[var(--color-primary-600)] text-white hover:bg-[var(--color-primary-500)] transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center">
                <UserCircle size={48} className="text-[var(--color-primary-500)] mx-auto mb-3" />
                <p className="text-[var(--color-text-main)] font-medium">No messages yet</p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">
                  Connect with developers to start chatting.
                </p>
              </div>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => selectConversation(conv)}
                  className={`w-full text-left p-4 flex items-start gap-3 border-b border-[var(--color-border)] hover:bg-[var(--color-card-hover)] transition-colors ${
                    activeConversation?.id === conv.id
                      ? 'bg-[var(--color-card)] border-l-2 border-l-[var(--color-primary-500)] pl-[14px]'
                      : 'border-l-2 border-l-transparent'
                  }`}
                >
                  {renderAvatar(conv.otherUser)}
                  <div className="flex-1 min-w-0 mt-0.5">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <p className="font-bold text-[var(--color-text-main)] truncate text-sm">
                        {conv.otherUser?.name || 'Unknown User'}
                      </p>
                      {conv.lastMessage?.createdAt && (
                        <p className="text-[10px] text-[var(--color-text-muted)] font-medium shrink-0 ml-2">
                          {new Date(conv.lastMessage.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      )}
                    </div>
                    <p
                      className={`text-xs truncate ${
                        conv.unreadCount > 0
                          ? 'font-bold text-[var(--color-text-main)]'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {conv.lastMessage?.content || 'Start a conversation'}
                    </p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <div className="bg-[var(--color-primary-600)] text-white text-[10px] font-bold min-w-[20px] h-5 px-1.5 flex items-center justify-center rounded-full shrink-0">
                      {conv.unreadCount}
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Active Chat Area */}
        <div
          className={`${
            activeConversation ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col bg-[var(--color-base)] min-w-0`}
        >
          {activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="p-4 sm:p-5 border-b border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveConversation(null)}
                    className="md:hidden p-1.5 -ml-1 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  {renderAvatar(activeConversation.otherUser)}
                  <div className="min-w-0">
                    <h3 className="font-bold text-[var(--color-text-main)] truncate">
                      {activeConversation.otherUser?.name || 'Unknown User'}
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] font-medium">
                      {activeConversation.otherUser?.id &&
                      onlineUsers.has(activeConversation.otherUser.id)
                        ? 'Online'
                        : 'Offline'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages History */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {messagesLoading ? (
                  <div className="space-y-4 animate-pulse">
                    <div className="flex justify-start">
                      <div className="h-10 w-56 rounded-2xl bg-[var(--color-card)]" />
                    </div>
                    <div className="flex justify-end">
                      <div className="h-10 w-44 rounded-2xl bg-[var(--color-card)]" />
                    </div>
                    <div className="flex justify-start">
                      <div className="h-12 w-64 rounded-2xl bg-[var(--color-card)]" />
                    </div>
                  </div>
                ) : messagesError ? (
                  <div className="h-full flex flex-col items-center justify-center text-center">
                    <WarningCircle size={40} className="text-[var(--color-error)] mb-2" />
                    <p className="text-sm text-[var(--color-text-main)] font-medium">
                      {messagesError}
                    </p>
                    <button
                      type="button"
                      onClick={() => selectConversation(activeConversation)}
                      className="mt-3 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[var(--color-primary-600)] text-white hover:bg-[var(--color-primary-500)] transition-colors"
                    >
                      Retry
                    </button>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-[var(--color-text-muted)] text-center">
                    <p className="text-[var(--color-text-main)] font-medium">No messages yet</p>
                    <p className="text-sm mt-1">
                      Say hello to {activeConversation.otherUser?.name || 'your teammate'}!
                    </p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMine = msg.senderId === user?.id;
                    const currentDayKey = getDayKey(msg.createdAt);
                    const prevDayKey = idx > 0 ? getDayKey(messages[idx - 1]?.createdAt) : '';
                    const showDateSeparator = Boolean(currentDayKey) && currentDayKey !== prevDayKey;
                    return (
                      <div key={msg.id || idx} className="space-y-4">
                        {showDateSeparator && (
                          <div className="flex items-center gap-3 my-2">
                            <div className="flex-1 h-px bg-[var(--color-border)]" />
                            <span className="text-[11px] font-medium text-[var(--color-text-muted)] px-2.5 py-0.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)]">
                              {formatDateSeparator(msg.createdAt)}
                            </span>
                            <div className="flex-1 h-px bg-[var(--color-border)]" />
                          </div>
                        )}
                        <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[70%] flex flex-col ${
                              isMine ? 'items-end' : 'items-start'
                            }`}
                          >
                            <div
                              className={`px-4 py-2.5 text-sm break-words whitespace-pre-wrap ${
                                isMine
                                  ? 'bg-[var(--color-primary-600)] text-white rounded-2xl rounded-tr-sm'
                                  : 'bg-[var(--color-sidebar)] border border-[var(--color-border)] text-[var(--color-text-main)] rounded-2xl rounded-tl-sm'
                              }`}
                            >
                              {msg.content}
                            </div>
                            <div className="flex items-center gap-1 mt-1 text-[10px] text-[var(--color-text-muted)] px-1">
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {isMine &&
                                (msg.isRead ? (
                                  <Checks size={13} className="text-[var(--color-primary-500)]" />
                                ) : (
                                  <Check size={13} />
                                ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {/* Typing Indicator */}
                {activeConversation.otherUser?.id &&
                  typingUsers.has(activeConversation.otherUser.id) && (
                    <div className="flex justify-start">
                      <div className="bg-[var(--color-sidebar)] border border-[var(--color-border)] rounded-2xl rounded-tl-sm px-4 py-2 text-sm text-[var(--color-text-muted)] flex items-center gap-1 shadow-sm">
                        <span
                          className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce"
                          style={{ animationDelay: '0ms' }}
                        />
                        <span
                          className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce"
                          style={{ animationDelay: '150ms' }}
                        />
                        <span
                          className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce"
                          style={{ animationDelay: '300ms' }}
                        />
                      </div>
                    </div>
                  )}

                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 bg-[var(--color-card)] border-t border-[var(--color-border)]">
                <form onSubmit={handleSendMessage} className="flex items-end gap-2 relative">
                  <textarea
                    rows={1}
                    placeholder={isConnected ? 'Message... (Enter to send, Shift+Enter for new line)' : 'Connecting to chat server...'}
                    disabled={!isConnected}
                    className="flex-1 bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg pl-4 pr-12 py-3 text-sm text-[var(--color-text-main)] placeholder-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-primary-500)] transition-colors disabled:opacity-60 resize-none max-h-32"
                    value={newMessage}
                    onChange={handleTyping}
                    onKeyDown={handleKeyDown}
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    disabled={!newMessage.trim() || !isConnected}
                    className="absolute right-2 bottom-2 bg-[var(--color-primary-600)] text-white p-1.5 rounded-md hover:bg-[var(--color-primary-500)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <PaperPlaneTilt size={16} />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[var(--color-text-muted)]">
              <div className="w-16 h-16 rounded-full bg-[var(--color-accent-tint)] border border-[var(--color-accent)]/40 flex items-center justify-center mb-4">
                <PaperPlaneTilt size={24} className="text-[var(--color-accent-hover)] ml-0.5" />
              </div>
              <p className="text-[var(--color-text-main)] font-medium">Your Messages</p>
              <p className="text-sm mt-1">Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Messages;
