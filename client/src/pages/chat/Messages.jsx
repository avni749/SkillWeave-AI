import { useState, useEffect, useRef } from 'react';
import { Send, Check, CheckCheck, UserCircle, Loader2 } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';

const Messages = () => {
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    fetchConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (socket) {
      const handleNewMessage = (msg) => {
        setConversations(prev => {
          const newConvs = [...prev];
          const idx = newConvs.findIndex(c => c.id === msg.conversationId);
          
          if (idx !== -1) {
            newConvs[idx].lastMessage = msg;
            if (activeConversation?.id !== msg.conversationId) {
              newConvs[idx].unreadCount = (newConvs[idx].unreadCount || 0) + 1;
            }
            const [movedConv] = newConvs.splice(idx, 1);
            newConvs.unshift(movedConv);
          } else {
            fetchConversations();
          }
          return newConvs;
        });

        if (activeConversation?.id === msg.conversationId) {
          setMessages(prev => [...prev, msg]);
          socket.emit('mark_read', { conversationId: msg.conversationId });
        }
      };

      const handleTyping = ({ userId }) => {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          newSet.add(userId);
          return newSet;
        });
      };

      const handleStopTyping = ({ userId }) => {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(userId);
          return newSet;
        });
      };

      socket.on('new_message', handleNewMessage);
      socket.on('user_typing', handleTyping);
      socket.on('user_stop_typing', handleStopTyping);

      return () => {
        socket.off('new_message', handleNewMessage);
        socket.off('user_typing', handleTyping);
        socket.off('user_stop_typing', handleStopTyping);
      };
    }
  }, [socket, activeConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const fetchConversations = async () => {
    try {
      const { data } = await api.get('/chat/conversations');
      setConversations(data);
      if (data.length > 0 && !activeConversation) {
        selectConversation(data[0]);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const selectConversation = async (conv) => {
    setActiveConversation(conv);
    try {
      const { data } = await api.get(`/chat/conversations/${conv.id}/messages`);
      setMessages(data);
      if (conv.unreadCount > 0) {
        if (socket) socket.emit('mark_read', { conversationId: conv.id });
        setConversations(prev => prev.map(c => 
          c.id === conv.id ? { ...c, unreadCount: 0 } : c
        ));
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation || !socket) return;

    socket.emit('send_message', {
      conversationId: activeConversation.id,
      content: newMessage.trim()
    });

    socket.emit('stop_typing', activeConversation.id);
    setNewMessage('');
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    
    if (activeConversation) {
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

  const renderAvatar = (u, size = "w-10 h-10") => (
    <div className={`${size} rounded-full flex items-center justify-center font-bold text-lg overflow-hidden bg-[var(--color-sidebar)] text-[var(--color-primary-400)] shrink-0 border border-[var(--color-border)] relative`}>
      {u?.profile?.profilePicture ? (
        <img src={u.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
      ) : (
        u?.name?.charAt(0) || 'U'
      )}
      {onlineUsers.has(u?.id) && (
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[var(--color-success)] border-2 border-[var(--color-sidebar)] rounded-full"></span>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8 flex">
      <div className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] shadow-sm w-full h-full flex overflow-hidden">
        
        {/* Conversations Sidebar */}
        <div className="w-1/3 border-r border-[var(--color-border)] flex flex-col bg-[var(--color-sidebar)]/30 min-w-[280px]">
          <div className="p-5 border-b border-[var(--color-border)] bg-[var(--color-card)]">
            <h2 className="text-xl font-bold text-white">Messages</h2>
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-[var(--color-primary-500)]" /></div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center">
                <UserCircle className="w-12 h-12 text-[var(--color-text-muted)] mx-auto mb-3" />
                <p className="text-[var(--color-text-main)] font-medium">No messages yet</p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">Connect with developers to start chatting.</p>
              </div>
            ) : (
              conversations.map(conv => (
                <button
                  key={conv.id}
                  onClick={() => selectConversation(conv)}
                  className={`w-full text-left p-4 flex items-start gap-3 border-b border-[var(--color-border)] hover:bg-[var(--color-card)] transition-colors ${activeConversation?.id === conv.id ? 'bg-[var(--color-card)] border-l-2 border-l-[var(--color-primary-500)] pl-[14px]' : 'border-l-2 border-l-transparent'}`}
                >
                  {renderAvatar(conv.otherUser)}
                  <div className="flex-1 min-w-0 mt-0.5">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <p className="font-bold text-white truncate text-sm">{conv.otherUser.name}</p>
                      {conv.lastMessage && (
                        <p className="text-[10px] text-[var(--color-text-muted)] font-medium">
                          {new Date(conv.lastMessage.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                        </p>
                      )}
                    </div>
                    <p className={`text-xs truncate ${conv.unreadCount > 0 ? 'font-bold text-[var(--color-text-main)]' : 'text-[var(--color-text-muted)]'}`}>
                      {conv.lastMessage?.content || 'Start a conversation'}
                    </p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <div className="bg-[var(--color-primary-600)] text-white text-[10px] font-bold min-w-[20px] h-5 px-1.5 flex items-center justify-center rounded-full">
                      {conv.unreadCount}
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Active Chat Area */}
        <div className="flex-1 flex flex-col bg-[var(--color-base)]">
          {activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="p-5 border-b border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {renderAvatar(activeConversation.otherUser)}
                  <div>
                    <h3 className="font-bold text-white">{activeConversation.otherUser.name}</h3>
                    <p className="text-[10px] text-[var(--color-text-muted)] font-bold uppercase tracking-wider">
                      {onlineUsers.has(activeConversation.otherUser.id) ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages History */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {messages.map((msg, idx) => {
                  const isMine = msg.senderId === user.id;
                  return (
                    <div key={msg.id || idx} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div className={`px-4 py-2.5 text-sm ${isMine ? 'bg-[var(--color-primary-600)] text-white rounded-2xl rounded-tr-sm' : 'bg-[var(--color-sidebar)] border border-[var(--color-border)] text-[var(--color-text-main)] rounded-2xl rounded-tl-sm shadow-sm'}`}>
                          {msg.content}
                        </div>
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-[var(--color-text-muted)] px-1">
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {isMine && (
                            msg.isRead ? <CheckCheck className="w-3 h-3 text-[var(--color-primary-500)]" /> : <Check className="w-3 h-3" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                
                {/* Typing Indicator */}
                {typingUsers.has(activeConversation.otherUser.id) && (
                  <div className="flex justify-start">
                    <div className="bg-[var(--color-sidebar)] border border-[var(--color-border)] rounded-2xl rounded-tl-sm px-4 py-2 text-sm text-[var(--color-text-muted)] flex items-center gap-1 shadow-sm">
                      <span className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 bg-[var(--color-card)] border-t border-[var(--color-border)]">
                <form onSubmit={handleSendMessage} className="flex gap-2 relative">
                  <input
                    type="text"
                    placeholder="Message..."
                    className="flex-1 bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg pl-4 pr-12 py-3 text-sm text-white placeholder-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-primary-500)] transition-colors"
                    value={newMessage}
                    onChange={handleTyping}
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-[var(--color-primary-600)] text-white p-1.5 rounded-md hover:bg-[var(--color-primary-500)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[var(--color-text-muted)]">
              <div className="w-16 h-16 rounded-full bg-[var(--color-sidebar)] border border-[var(--color-border)] flex items-center justify-center mb-4">
                <Send className="w-6 h-6 text-[var(--color-primary-500)] ml-1" />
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
