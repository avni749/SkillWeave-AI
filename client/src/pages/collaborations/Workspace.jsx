import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FolderSync, Activity, ChevronRight, UserCircle, Send } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../context/SocketContext';
import TasksTab from './TasksTab';
import IssuesTab from './IssuesTab';
import GitHubTab from './GitHubTab';
import MindMapTab from './MindMapTab';

export default function Workspace() {
  const { id } = useParams(); // CollaborationRequest ID
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Chat state
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [typingUsers, setTypingUsers] = useState(new Set());
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get(`/matching/workspace/${id}`);
        if (active) setWorkspace(data.data);
      } catch (err) {
        console.error('Error fetching workspace:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (socket && workspace?.id) {
      socket.emit('join_workspace', workspace.id);
      return () => {
        socket.emit('leave_workspace', workspace.id);
      };
    }
  }, [socket, workspace?.id]);

  useEffect(() => {
    if (activeTab !== 'chat' || !workspace || !user) return;
    const partner = workspace.senderId === user.id ? workspace.receiver : workspace.sender;
    if (!partner?.id) return;

    let active = true;
    (async () => {
      try {
        const convRes = await api.get(`/chat/conversations/${partner.id}`);
        const cId = convRes.data.conversationId;
        if (!active) return;
        setConversationId(cId);

        const msgRes = await api.get(`/chat/messages/${cId}`);
        if (!active) return;
        const loadedMessages = Array.isArray(msgRes.data?.messages)
          ? msgRes.data.messages
          : (Array.isArray(msgRes.data?.data) ? [...msgRes.data.data].reverse() : []);
        setMessages(loadedMessages);
        scrollToBottom();
      } catch (err) {
        console.error('Error init chat:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeTab, workspace, user, scrollToBottom]);

  useEffect(() => {
    if (socket && conversationId) {
      socket.emit('join_conversation', conversationId);

      const handleNewMessage = (msg) => {
        if (msg.conversationId === conversationId) {
          setMessages(prev => (prev.some(m => m.id === msg.id) ? prev : [...prev, msg]));
          socket?.emit('mark_read', conversationId);
          scrollToBottom();
        }
      };

      const handleTyping = ({ userId: typistId }) => {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          newSet.add(typistId);
          return newSet;
        });
      };

      const handleStopTyping = ({ userId: typistId }) => {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(typistId);
          return newSet;
        });
      };

      socket.on('receive_message', handleNewMessage);
      socket.on('typing', handleTyping);
      socket.on('stop_typing', handleStopTyping);

      return () => {
        socket.off('receive_message', handleNewMessage);
        socket.off('typing', handleTyping);
        socket.off('stop_typing', handleStopTyping);
        socket.emit('leave_conversation', conversationId);
      };
    }
  }, [socket, conversationId, scrollToBottom]);

  const handleTyping = () => {
    if (socket && conversationId) {
      if (!typingTimeoutRef.current) {
        socket.emit('typing', conversationId);
      }
      
      clearTimeout(typingTimeoutRef.current);
      
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop_typing', conversationId);
        typingTimeoutRef.current = null;
      }, 2000);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !conversationId) return;

    const partner = getPartner();
    if (!partner?.id) return;

    const msgData = {
      conversationId,
      receiverId: partner.id, // backend doesn't need this but we can send it
      content: newMessage.trim(),
    };

    try {
      setNewMessage('');
      socket?.emit('stop_typing', conversationId);
      socket?.emit('send_message', msgData);
    } catch (err) {
      console.error('Send message error:', err);
    }
  };

  const getPartner = () => {
    if (!workspace || !user) return null;
    return workspace.senderId === user.id ? workspace.receiver : workspace.sender;
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 animate-pulse">
        <div className="h-20 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]"></div>
        <div className="h-[500px] bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]"></div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="text-center py-20">
        <h3 className="text-2xl font-bold text-[var(--color-text-main)] mb-2">Workspace not found</h3>
        <Link to="/collaborations" className="text-[var(--color-primary-500)] hover:underline">Return to Collaborations</Link>
      </div>
    );
  }

  const partner = getPartner();
  const isOnline = partner?.id
    ? (onlineUsers instanceof Set ? onlineUsers.has(partner.id) : onlineUsers?.includes?.(partner.id))
    : false;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      
      {/* Workspace Header */}
      <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 font-mono text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
            <Link to="/collaborations" className="hover:text-[var(--color-text-main)] transition-colors">Collaborations</Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-[var(--color-primary-500)]">Workspace</span>
          </div>
          <h1 className="text-2xl font-bold text-[var(--color-text-main)] flex items-center gap-3 mt-1.5">
            Collaboration with {partner?.name || 'Collaborator'}
          </h1>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <p className="text-sm font-bold text-[var(--color-text-main)]">Members</p>
              <p className="text-xs text-[var(--color-text-muted)]">2 Active</p>
            </div>
            <div className="flex -space-x-2">
              <div className="w-10 h-10 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-primary-500)]/15 flex items-center justify-center text-sm font-bold text-[var(--color-primary-500)] overflow-hidden z-10">
                {user?.profile?.profilePicture ? (
                  <img src={user.profile.profilePicture} alt="You" className="w-full h-full object-cover" />
                ) : (
                  user?.name?.charAt(0) || 'U'
                )}
              </div>
              <div className="w-10 h-10 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-primary-500)]/15 flex items-center justify-center text-sm font-bold text-[var(--color-primary-500)] overflow-hidden z-0">
                {partner?.profile?.profilePicture ? (
                  <img src={partner.profile.profilePicture} alt={partner.name} className="w-full h-full object-cover" />
                ) : (
                  partner?.name?.charAt(0) || 'P'
                )}
              </div>
            </div>
          </div>
          <div className="h-10 w-px bg-[var(--color-border)] hidden md:block"></div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[var(--color-success-bg)] text-[var(--color-success)] rounded-lg font-mono font-semibold text-xs">
            <Activity className="w-4 h-4" />
            Active
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex border-b border-[var(--color-border)] mb-6 overflow-x-auto no-scrollbar">
        {['overview', 'chat', 'tasks', 'issues', 'github', 'mindmap', 'members'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
              activeTab === tab 
                ? 'border-[var(--color-primary-500)] text-[var(--color-primary-500)] font-semibold' 
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
            }`}
          >
            {tab === 'github' ? 'GitHub' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] min-h-[500px]">
        {activeTab === 'overview' && (
          <div className="p-6 sm:p-8 max-w-4xl space-y-8">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-2">Workspace Overview</h2>
              <p className="text-[var(--color-text-muted)] text-sm sm:text-base">This is your shared workspace with {partner.name}. Manage tasks, track issues, and ship together.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-[var(--color-base)] rounded-xl border border-[var(--color-border)]">
                <h3 className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-4">Collaboration Details</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)] mb-1">Status</p>
                    <p className="text-sm font-medium text-[var(--color-success)] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[var(--color-success)]"></span> Active Collaboration
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)] mb-1">Created</p>
                    <p className="text-sm text-[var(--color-text-main)] font-medium">{new Date(workspace.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)] mb-1">Connection Type</p>
                    <p className="text-sm text-[var(--color-text-main)] font-medium">1-to-1 Match</p>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-[var(--color-base)] rounded-xl border border-[var(--color-border)]">
                <h3 className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-4">Partner Quick Info</h3>
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-center overflow-hidden">
                    {partner?.profile?.profilePicture ? (
                      <img src={partner.profile.profilePicture} alt={partner.name} className="w-full h-full object-cover" />
                    ) : (
                      <UserCircle className="w-8 h-8 text-[var(--color-text-muted)]" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-[var(--color-text-main)]">{partner.name}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{partner.profile?.targetRole || 'Developer'}</p>
                  </div>
                </div>
                <Link to={`/profile/${partner.id}`} className="block text-center w-full py-2 bg-[var(--color-card)] text-[var(--color-text-main)] rounded-lg border border-[var(--color-border)] hover:border-[var(--color-primary-500)] transition-colors text-sm font-medium">
                  View Full Profile
                </Link>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <TasksTab workspaceId={id} partner={partner} />
        )}

        {activeTab === 'issues' && (
          <IssuesTab workspaceId={id} partner={partner} />
        )}

        {activeTab === 'github' && (
          <GitHubTab workspaceId={id} partner={partner} />
        )}

        {activeTab === 'mindmap' && (
          <MindMapTab workspaceId={id} partner={partner} />
        )}

        {activeTab === 'members' && (
          <div className="p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-6">Workspace Members (2)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[user, partner].filter(Boolean).map(member => (
                <div key={member.id} className="p-6 bg-[var(--color-base)] rounded-xl border border-[var(--color-border)] flex flex-col items-center text-center">
                  <div className="relative mb-4">
                    <div className="w-20 h-20 rounded-full border-4 border-[var(--color-card)] bg-[var(--color-card)] flex items-center justify-center overflow-hidden">
                      {member?.profile?.profilePicture ? (
                        <img src={member.profile.profilePicture} alt={member.name || 'Member'} className="w-full h-full object-cover" />
                      ) : (
                        <UserCircle className="w-12 h-12 text-[var(--color-text-muted)]" />
                      )}
                    </div>
                    {(member.id === partner?.id ? isOnline : true) && (
                      <div className="absolute bottom-1 right-1 w-4 h-4 bg-[var(--color-success)] border-2 border-[var(--color-base)] rounded-full"></div>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-[var(--color-text-main)]">{member.name} {member.id === user?.id && '(You)'}</h3>
                  <p className="text-sm text-[var(--color-text-muted)] mb-4">{member.profile?.targetRole || 'Developer'}</p>
                  
                  {member.userSkills && member.userSkills.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 mt-auto">
                      {member.userSkills.slice(0, 3).map((skill, idx) => (
                        <span key={skill.skillId || skill.skill?.name || idx} className="px-2 py-1 bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-secondary)] rounded text-xs">
                          {skill.skill?.name || 'Skill'}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  <Link to={`/profile/${member.id}`} className="mt-6 text-sm font-medium text-[var(--color-primary-500)] hover:underline">
                    View Profile
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="flex flex-col h-[600px]">
            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-[var(--color-text-muted)]">
                  <FolderSync className="w-12 h-12 mb-3 opacity-20" />
                  <p>No messages yet. Say hello to {partner.name}!</p>
                </div>
              ) : (
                messages.map((msg, i) => {
                  const isMe = msg.senderId === user.id;
                  return (
                    <div key={msg.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                        isMe 
                          ? 'bg-[var(--color-primary-600)] text-white rounded-br-none' 
                          : 'bg-[var(--color-sidebar)] border border-[var(--color-border)] text-[var(--color-text-main)] rounded-bl-none'
                      }`}>
                        <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                        <div className={`text-[10px] mt-1 text-right ${isMe ? 'text-[var(--color-primary-200)]' : 'text-[var(--color-text-muted)]'}`}>
                          {msg.createdAt
                            ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : 'Just now'}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              {typingUsers.has(partner.id) && (
                <div className="flex justify-start">
                  <div className="bg-[var(--color-sidebar)] border border-[var(--color-border)] text-[var(--color-text-muted)] rounded-2xl rounded-bl-none px-4 py-2 flex gap-1 items-center">
                    <div className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-1.5 h-1.5 bg-[var(--color-text-muted)] rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Input */}
            <div className="p-4 bg-[var(--color-card)] border-t border-[var(--color-border)] rounded-b-2xl">
              <form onSubmit={sendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => {
                    setNewMessage(e.target.value);
                    handleTyping();
                  }}
                  placeholder={`Message ${partner.name}...`}
                  className="flex-1 bg-[var(--color-base)] border border-[var(--color-border)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] px-4 py-3 rounded-lg focus:outline-none focus:border-[var(--color-primary-500)]"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="px-6 py-3 bg-[var(--color-primary-600)] text-white rounded-lg hover:bg-[var(--color-primary-500)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
