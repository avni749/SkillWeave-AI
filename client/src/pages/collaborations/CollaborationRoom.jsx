import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Users, Settings, Activity, FolderSync, MessageSquare, CheckCircle, Clock } from 'lucide-react';
import api from '../../services/api';
import TeamChat from '../../components/collaborations/TeamChat';
import TeamTasks from '../../components/collaborations/TeamTasks';
import TeamMembers from '../../components/collaborations/TeamMembers';
import { useSocket } from '../../context/SocketContext';

export default function CollaborationRoom() {
  const { roomId } = useParams();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { onlineUsers, socket } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get(`/collaborations/${roomId}`);
        if (!active) return;
        setRoom(data);
        if (socket) {
          socket.emit('check_online', data.members.map(m => m.userId));
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Error loading room');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [roomId, socket]);

  useEffect(() => {
    if (!room || !socket) return;
    const memberIds = room.members.map(m => m.userId);
    const interval = setInterval(() => {
      socket.emit('check_online', memberIds);
    }, 15000);
    return () => clearInterval(interval);
  }, [socket, room]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 animate-pulse">
        <div className="h-20 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]"></div>
        <div className="h-[500px] bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]"></div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-center">
        <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-4 rounded-xl border border-[var(--color-error)] mb-4 inline-block">
          {error}
        </div>
        <div><Link to="/collaborations" className="text-[var(--color-primary-500)] hover:underline">Back to Collaborations</Link></div>
      </div>
    );
  }

  const progress = parseInt(roomId.replace(/\D/g, '').substring(0, 4)) % 100 || 62;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 sm:px-8">
        <Link to="/collaborations" className="inline-flex items-center text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Collaborations
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[var(--color-text-main)] tracking-tight">{room.name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-sm font-medium text-[var(--color-text-muted)] flex items-center gap-1.5">
                <Users className="w-4 h-4" /> {room.members.length} members
              </span>
              <span className="w-1 h-1 rounded-full bg-[var(--color-border)]"></span>
              <span className="bg-[var(--color-success-bg)] text-[var(--color-success)] text-xs font-mono font-semibold px-2.5 py-0.5 rounded flex items-center gap-1 shrink-0">
                <Activity className="w-3 h-3" /> Active
              </span>
            </div>
          </div>
          <button className="p-2 border border-[var(--color-border)] rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors" aria-label="Room settings">
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto mt-8 border-b border-[var(--color-border)]">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-5 py-3 font-medium whitespace-nowrap transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'overview' ? 'border-[var(--color-primary-500)] text-[var(--color-primary-500)]' : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'}`}
          >
            <FolderSync className="w-4 h-4" /> Overview
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-5 py-3 font-medium whitespace-nowrap transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'chat' ? 'border-[var(--color-primary-500)] text-[var(--color-primary-500)]' : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'}`}
          >
            <MessageSquare className="w-4 h-4" /> Team Chat
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`px-5 py-3 font-medium whitespace-nowrap transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'tasks' ? 'border-[var(--color-primary-500)] text-[var(--color-primary-500)]' : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'}`}
          >
            <CheckCircle className="w-4 h-4" /> Tasks
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`px-5 py-3 font-medium whitespace-nowrap transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'members' ? 'border-[var(--color-primary-500)] text-[var(--color-primary-500)]' : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'}`}
          >
            <Users className="w-4 h-4" /> Members
          </button>
        </div>
      </div>

      <div>
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up">
            <div className="lg:col-span-2 space-y-6">
              {room.description && (
                <div className="bg-[var(--color-card)] p-6 rounded-xl border border-[var(--color-border)]">
                  <h3 className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-3">Project Description</h3>
                  <p className="text-sm text-[var(--color-text-main)] leading-relaxed">{room.description}</p>
                </div>
              )}
              
              <div className="bg-[var(--color-card)] p-6 rounded-xl border border-[var(--color-border)]">
                <div className="flex justify-between items-end mb-4">
                  <h3 className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase tracking-wider">Progress</h3>
                  <span className="font-display text-2xl font-bold text-[var(--color-text-main)]">{progress}%</span>
                </div>
                <div className="h-2.5 w-full bg-[var(--color-base)] rounded-full overflow-hidden">
                  <div className="h-full bg-[var(--color-primary-500)] rounded-full" style={{ width: `${progress}%` }}></div>
                </div>
              </div>

              <div className="bg-[var(--color-card)] p-6 rounded-xl border border-[var(--color-border)]">
                <h3 className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-4">Recent Activity</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[var(--color-base)] flex items-center justify-center text-[var(--color-primary-500)] shrink-0 border border-[var(--color-border)]">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm text-[var(--color-text-main)]"><span className="font-bold">{room.creator?.name || 'Unknown'}</span> created the collaboration space.</p>
                      <span className="text-xs text-[var(--color-text-muted)]">A while ago</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-[var(--color-card)] p-6 rounded-xl border border-[var(--color-border)]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase tracking-wider">Members ({room.members.length})</h3>
                  <button onClick={() => setActiveTab('members')} className="text-xs font-semibold text-[var(--color-primary-500)] hover:underline">View all</button>
                </div>
                <div className="space-y-3">
                  {room.members.slice(0, 5).map(m => {
                    const isOnline = onlineUsers.has(m.userId);
                    return (
                      <div key={m.id} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-[var(--color-primary-500)] overflow-hidden bg-[var(--color-primary-500)]/15 border border-[var(--color-border)] relative shrink-0">
                          {m.user?.profile?.profilePicture ? (
                            <img src={m.user.profile.profilePicture} alt="" className="w-full h-full object-cover" />
                          ) : (
                            m.user?.name?.charAt(0) || 'U'
                          )}
                          {isOnline && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[var(--color-success)] border-2 border-[var(--color-card)] rounded-full"></span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[var(--color-text-main)] truncate">{m.user?.name || 'Member'}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[var(--color-card)] p-6 rounded-xl border border-[var(--color-border)]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-[var(--color-text-muted)] uppercase tracking-wider">Active Tasks</h3>
                  <button onClick={() => setActiveTab('tasks')} className="text-xs text-[var(--color-primary-500)] hover:underline">View all</button>
                </div>
                <div className="text-sm text-[var(--color-text-muted)]">
                  {room._count?.tasks > 0 ? (
                    <p>{room._count.tasks} active tasks in progress.</p>
                  ) : (
                    <p>No tasks created yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="animate-fade-in-up h-[600px] flex flex-col bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] overflow-hidden">
            <TeamChat roomId={roomId} />
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="animate-fade-in-up">
            <TeamTasks roomId={roomId} members={room.members} />
          </div>
        )}

        {activeTab === 'members' && (
          <div className="animate-fade-in-up">
            <TeamMembers 
              roomId={roomId}
              members={room.members} 
              creatorId={room.creatorId} 
              onlineUsers={onlineUsers} 
              onMemberAdded={(newMember) => setRoom({ ...room, members: [...room.members, newMember] })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
