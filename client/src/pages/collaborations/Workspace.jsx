import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  FolderOpen,
  Pulse,
  CaretRight,
  UserCircle,
  PaperPlaneTilt,
} from '@phosphor-icons/react';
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
  const [error, setError] = useState('');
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

  useEffect(() => {
    fetchWorkspace();
  }, [id]);

  useEffect(() => {
    if (activeTab === 'chat' && workspace) {
      if (workspace.isProjectRoom) {
        initTeamChat(workspace.id || id);
      } else {
        const partner = workspace.senderId === user.id ? workspace.receiver : workspace.sender;
        initChat(partner.id);
      }
    }
  }, [activeTab, workspace]);

  useEffect(() => {
    if (!socket || !conversationId) return;

    if (workspace?.isProjectRoom) {
      socket.emit('join_team_room', conversationId);

      const handleTeamMessage = (msg) => {
        if (msg.roomId === conversationId) {
          setMessages((prev) => [...prev, msg]);
          scrollToBottom();
        }
      };

      const handleTeamTyping = ({ roomId: rId, userId: typistId }) => {
        if (rId === conversationId) {
          setTypingUsers((prev) => {
            const newSet = new Set(prev);
            newSet.add(typistId);
            return newSet;
          });
        }
      };

      const handleTeamStopTyping = ({ roomId: rId, userId: typistId }) => {
        if (rId === conversationId) {
          setTypingUsers((prev) => {
            const newSet = new Set(prev);
            newSet.delete(typistId);
            return newSet;
          });
        }
      };

      socket.on('receive_team_message', handleTeamMessage);
      socket.on('team_typing', handleTeamTyping);
      socket.on('team_stop_typing', handleTeamStopTyping);

      return () => {
        socket.off('receive_team_message', handleTeamMessage);
        socket.off('team_typing', handleTeamTyping);
        socket.off('team_stop_typing', handleTeamStopTyping);
        socket.emit('leave_team_room', conversationId);
      };
    }

    socket.emit('join_conversation', conversationId);

    const handleNewMessage = (msg) => {
      if (msg.conversationId === conversationId) {
        setMessages((prev) => [...prev, msg]);
        socket.emit('mark_read', conversationId);
        scrollToBottom();
      }
    };

    const handleTyping = ({ userId: typistId }) => {
      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        newSet.add(typistId);
        return newSet;
      });
    };

    const handleStopTyping = ({ userId: typistId }) => {
      setTypingUsers((prev) => {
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
  }, [socket, conversationId, workspace?.isProjectRoom]);

  const fetchWorkspace = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/matching/workspace/${id}`);
      setWorkspace(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Workspace not found or you do not have access.');
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  };

  const initTeamChat = async (roomId) => {
    try {
      setConversationId(roomId);
      const msgRes = await api.get(`/collaborations/${roomId}/messages`);
      const loadedMessages = Array.isArray(msgRes.data?.data)
        ? msgRes.data.data
        : Array.isArray(msgRes.data)
        ? msgRes.data
        : [];
      setMessages(loadedMessages);
      scrollToBottom();
    } catch (err) {
      console.error('Error init team chat:', err);
    }
  };

  const initChat = async (partnerId) => {
    try {
      const convRes = await api.get(`/chat/conversations/${partnerId}`);
      const cId = convRes.data.conversationId;
      setConversationId(cId);
      
      const msgRes = await api.get(`/chat/messages/${cId}`);
      const loadedMessages = Array.isArray(msgRes.data?.messages)
        ? msgRes.data.messages
        : (Array.isArray(msgRes.data?.data) ? [...msgRes.data.data].reverse() : []);
      setMessages(loadedMessages);
      scrollToBottom();
    } catch (err) {
      console.error('Error init chat:', err);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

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

    try {
      const content = newMessage.trim();
      setNewMessage('');
      if (workspace?.isProjectRoom) {
        socket.emit('team_stop_typing', conversationId);
        socket.emit('send_team_message', { roomId: conversationId, content });
      } else {
        const partner = getPartner();
        socket.emit('stop_typing', conversationId);
        socket.emit('send_message', {
          conversationId,
          receiverId: partner.id,
          content,
        });
      }
    } catch (err) {
      console.error('Send message error:', err);
    }
  };

  const getPartner = () => {
    if (!workspace) return null;
    return workspace.senderId === user.id ? workspace.receiver : workspace.sender;
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]"></div>
        <div className="h-[500px] bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]"></div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] text-center py-16 px-6 max-w-xl mx-auto mt-8 space-y-4">
        <h3 className="text-xl font-bold text-[var(--color-text-main)]">Workspace unavailable</h3>
        <p className="text-sm text-[var(--color-text-muted)]">
          {error || 'Workspace not found or you are not authorized to view it.'}
        </p>
        <Link
          to="/collaborations"
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
        >
          Return to Collaborations
        </Link>
      </div>
    );
  }

  const partner = getPartner();
  const isRoom = Boolean(workspace.isProjectRoom);
  const workspaceTitle = isRoom
    ? workspace.name || 'Project Workspace'
    : partner?.name
    ? `Collaboration with ${partner.name}`
    : 'Collaboration Workspace';
  const membersList = isRoom && Array.isArray(workspace.members) && workspace.members.length > 0
    ? workspace.members
    : [user, partner].filter(Boolean);

  return (
    <div className="space-y-6">
      
      {/* Workspace Header */}
      <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 text-xs font-medium text-[var(--color-text-muted)]">
            <Link to="/collaborations" className="hover:text-[var(--color-text-main)] transition-colors">Collaborations</Link>
            <CaretRight size={14} />
            <span className="text-[var(--color-primary-500)]">Workspace</span>
          </div>
          <h1 className="text-2xl font-bold text-[var(--color-text-main)] flex items-center gap-3 mt-1.5">
            {workspaceTitle}
          </h1>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <p className="text-sm font-bold text-[var(--color-text-main)]">Members</p>
              <p className="text-xs text-[var(--color-text-muted)]">{membersList.length} Active</p>
            </div>
            <div className="flex -space-x-2">
              {membersList.slice(0, 4).map((member, idx) => (
                <div
                  key={member?.id || idx}
                  className="w-10 h-10 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-primary-500)]/15 flex items-center justify-center text-sm font-bold text-[var(--color-primary-500)] overflow-hidden"
                >
                  {member?.profile?.profilePicture ? (
                    <img src={member.profile.profilePicture} alt={member?.name || 'Member'} className="w-full h-full object-cover" />
                  ) : (
                    member?.name?.charAt(0)?.toUpperCase() || 'M'
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="h-10 w-px bg-[var(--color-border)] hidden md:block"></div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[var(--color-success-bg)] text-[var(--color-success)] rounded-lg font-medium text-xs">
            <Pulse size={14} />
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
                ? 'border-[var(--color-accent)] text-[var(--color-text-main)] font-semibold' 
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
              <p className="text-[var(--color-text-muted)] text-sm sm:text-base">
                {isRoom
                  ? `Shared project workspace for ${workspaceTitle}. Manage tasks, track issues, and build together.`
                  : `This is your shared workspace with ${partner?.name || 'your collaborator'}. Manage tasks, track issues, and ship together.`}
              </p>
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
                    <p className="text-sm text-[var(--color-text-main)] font-medium">{isRoom ? 'Project Room' : '1-to-1 Match'}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-[var(--color-base)] rounded-xl border border-[var(--color-border)]">
                <h3 className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-4">Partner Quick Info</h3>
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-center overflow-hidden">
                    {partner?.profile?.profilePicture ? (
                      <img src={partner.profile.profilePicture} alt={partner?.name || 'Collaborator'} className="w-full h-full object-cover" />
                    ) : (
                      <UserCircle size={32} className="text-[var(--color-text-muted)]" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-[var(--color-text-main)]">{partner?.name || 'Collaborator'}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{partner?.profile?.targetRole || 'Developer'}</p>
                  </div>
                </div>
                <Link to={`/profile/${partner?.userId || partner?.id || partner?._id}`} className="block text-center w-full py-2 bg-[var(--color-card)] text-[var(--color-text-main)] rounded-lg border border-[var(--color-border)] hover:border-[var(--color-primary-500)] transition-colors text-sm font-medium">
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
            <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-6">
              Workspace Members ({membersList.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {membersList.map((member) => {
                const isMemberOnline =
                  member.id === user?.id ||
                  (onlineUsers instanceof Set
                    ? onlineUsers.has(member.id)
                    : onlineUsers?.includes?.(member.id));
                return (
                <div key={member.id} className="p-6 bg-[var(--color-base)] rounded-xl border border-[var(--color-border)] flex flex-col items-center text-center">
                  <div className="relative mb-4">
                    <div className="w-20 h-20 rounded-full border-4 border-[var(--color-card)] bg-[var(--color-card)] flex items-center justify-center overflow-hidden">
                      {member?.profile?.profilePicture ? (
                        <img src={member.profile.profilePicture} alt={member?.name || 'Member'} className="w-full h-full object-cover" />
                      ) : (
                        <UserCircle size={48} className="text-[var(--color-text-muted)]" />
                      )}
                    </div>
                    {isMemberOnline && (
                      <div className="absolute bottom-1 right-1 w-4 h-4 bg-[var(--color-success)] border-2 border-[var(--color-base)] rounded-full"></div>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-[var(--color-text-main)]">{member?.name || 'Developer'} {member.id === user?.id && '(You)'}</h3>
                  <p className="text-sm text-[var(--color-text-muted)] mb-4">{member?.profile?.targetRole || 'Developer'}</p>
                  
                  {member.userSkills && member.userSkills.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 mt-auto">
                      {member.userSkills.slice(0, 3).map(skill => (
                        <span key={skill.skill.name} className="px-2 py-1 bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-secondary)] rounded text-xs">
                          {skill.skill.name}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  <Link to={`/profile/${member?.userId || member?.id || member?._id}`} className="mt-6 text-sm font-medium text-[var(--color-primary-500)] hover:underline">
                    View Profile
                  </Link>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="flex flex-col h-[600px]">
            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-[var(--color-text-muted)]">
                  <FolderOpen size={48} className="mb-3 opacity-20" />
                  <p>No messages yet. Say hello to {partner?.name || 'your team'}!</p>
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
                          {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              {partner?.id && typingUsers.has(partner.id) && (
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
                  placeholder={`Message ${partner?.name || 'team'}...`}
                  className="flex-1 bg-[var(--color-base)] border border-[var(--color-border)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] px-4 py-3 rounded-lg focus:outline-none focus:border-[var(--color-primary-500)]"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="px-6 py-3 bg-[var(--color-primary-600)] text-white rounded-lg hover:bg-[var(--color-primary-500)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <PaperPlaneTilt size={20} />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
