import { useState, useEffect, useRef, useCallback } from 'react';
import { Send } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../hooks/useAuth';

export default function TeamChat({ roomId }) {
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [typingUsers, setTypingUsers] = useState(new Set());
  const { socket } = useSocket();
  const { user } = useAuth();
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get(`/collaborations/${roomId}/messages`);
        if (!active) return;
        setMessages(data);
        scrollToBottom();
      } catch (err) {
        console.error(err);
      }
    })();

    if (socket) {
      socket.emit('join_team_room', roomId);

      const handleReceive = (message) => {
        if (message.roomId === roomId) {
          setMessages(prev => (prev.some(m => m.id === message.id) ? prev : [...prev, message]));
          scrollToBottom();
        }
      };

      const handleTyping = ({ roomId: rId, userId }) => {
        if (rId === roomId && userId !== user?.id) {
          setTypingUsers(prev => {
            const next = new Set(prev);
            next.add(userId);
            return next;
          });
        }
      };

      const handleStopTyping = ({ roomId: rId, userId }) => {
        if (rId === roomId) {
          setTypingUsers(prev => {
            const next = new Set(prev);
            next.delete(userId);
            return next;
          });
        }
      };

      socket.on('receive_team_message', handleReceive);
      socket.on('team_typing', handleTyping);
      socket.on('team_stop_typing', handleStopTyping);

      return () => {
        active = false;
        socket.emit('leave_team_room', roomId);
        socket.off('receive_team_message', handleReceive);
        socket.off('team_typing', handleTyping);
        socket.off('team_stop_typing', handleStopTyping);
      };
    }

    return () => {
      active = false;
    };
  }, [roomId, socket, user?.id, scrollToBottom]);

  const handleTyping = () => {
    if (socket) {
      if (!typingTimeoutRef.current) {
        socket.emit('team_typing', roomId);
      }
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('team_stop_typing', roomId);
        typingTimeoutRef.current = null;
      }, 2000);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (socket) {
      socket.emit('send_team_message', { roomId, content });
      socket.emit('team_stop_typing', roomId);
      setContent('');
    }
  };

  return (
    <div className="flex flex-col h-[500px] bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
      <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-base)]">
        <h3 className="font-bold text-[var(--color-text-main)]">Team Chat</h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => {
          const isOwn = msg.senderId === user?.id;
          const showAvatar = !isOwn && (i === 0 || messages[i - 1].senderId !== msg.senderId);
          
          return (
            <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} gap-2`}>
              {!isOwn && (
                <div className="w-8 shrink-0">
                  {showAvatar && (
                    msg.sender?.profile?.profilePicture ? (
                      <img src={msg.sender.profile.profilePicture} alt="" className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[var(--color-primary-600)] flex items-center justify-center text-xs font-bold text-white">
                        {msg.sender?.name?.charAt(0) || 'U'}
                      </div>
                    )
                  )}
                </div>
              )}
              
              <div className={`max-w-[70%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
                {!isOwn && showAvatar && <span className="text-[10px] text-[var(--color-text-muted)] ml-1 mb-1">{msg.sender?.name || 'Member'}</span>}
                <div 
                  className={`px-4 py-2 rounded-2xl text-sm ${
                    isOwn 
                      ? 'bg-[var(--color-primary-600)] text-white rounded-tr-sm' 
                      : 'bg-[var(--color-base)] text-[var(--color-text-main)] border border-[var(--color-border)] rounded-tl-sm'
                  }`}
                >
                  {msg.content}
                </div>
                <span className="text-[10px] text-[var(--color-text-muted)] mt-1 mx-1">
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}
        {typingUsers.size > 0 && (
          <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)] ml-10">
             <span className="inline-block animate-pulse">...</span>
             Someone is typing
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-3 border-t border-[var(--color-border)] bg-[var(--color-base)] flex items-center gap-2">
        <input 
          type="text" 
          placeholder="Type a message..."
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            handleTyping();
          }}
          className="flex-1 bg-[var(--color-card)] border border-[var(--color-border)] rounded-full px-4 py-2 text-sm text-[var(--color-text-main)] placeholder-[var(--color-text-light)] focus:outline-none focus:border-[var(--color-primary-500)]"
        />
        <button 
          type="submit"
          disabled={!content.trim()}
          className="w-10 h-10 rounded-full bg-[var(--color-primary-600)] flex items-center justify-center text-white hover:bg-[var(--color-primary-500)] disabled:opacity-50 transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
