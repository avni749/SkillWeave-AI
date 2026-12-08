import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, Shield, UserPlus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

export default function TeamMembers({ members, creatorId, onlineUsers, roomId, onMemberAdded }) {
  const [showAdd, setShowAdd] = useState(false);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const { user: currentUser } = useAuth();
  
  const isOwner = currentUser?.id === creatorId;

  const fetchConnections = async () => {
    try {
      // Assuming developers list or outgoing/incoming accepted requests can be used. 
      // For simplicity, we just fetch developers and filter out current members
      const { data } = await api.get('/users'); 
      const memberIds = new Set(members.map(m => m.userId));
      setAvailableUsers(data.filter(u => !memberIds.has(u.id)));
    } catch (err) {}
  };

  const handleAddMember = async () => {
    if (!selectedUserId) return;
    try {
      const { data } = await api.post(`/collaborations/${roomId}/members`, { userId: selectedUserId });
      onMemberAdded(data);
      setShowAdd(false);
      setSelectedUserId('');
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding member');
    }
  };

  return (
    <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-[var(--color-text-main)]">Team Members</h3>
        {isOwner && (
          <button 
            onClick={() => {
              setShowAdd(!showAdd);
              if (!showAdd) fetchConnections();
            }}
            className="p-1.5 text-[var(--color-primary-500)] hover:bg-[var(--color-primary-600)] hover:text-white rounded-lg transition-colors"
          >
            <UserPlus className="w-4 h-4" />
          </button>
        )}
      </div>

      {showAdd && (
        <div className="mb-4 p-3 bg-[var(--color-base)] rounded-xl border border-[var(--color-border)] flex gap-2">
          <select 
            className="flex-1 bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-main)] text-sm rounded-lg px-2 py-1 focus:outline-none focus:border-[var(--color-primary-500)]"
            value={selectedUserId}
            onChange={e => setSelectedUserId(e.target.value)}
          >
            <option value="">Select Developer</option>
            {availableUsers.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
          <button 
            onClick={handleAddMember}
            className="px-3 py-1 bg-[var(--color-primary-600)] text-white text-xs rounded-lg"
          >
            Add
          </button>
        </div>
      )}

      <div className="space-y-4">
        {members.map(member => {
          const isOnline = onlineUsers?.has(member.userId);
          const isRoomOwner = member.userId === creatorId;
          
          return (
            <Link 
              key={member.id} 
              to={`/profile/${member.userId}`}
              className="flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--color-base)] transition-colors group"
            >
              <div className="relative">
                {member.user.profile?.profilePicture ? (
                  <img src={member.user.profile.profilePicture} alt={member.user.name} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 bg-[var(--color-primary-600)] rounded-full flex items-center justify-center text-white font-bold">
                    {member.user.name.charAt(0)}
                  </div>
                )}
                {isOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-[var(--color-card)] rounded-full animate-pulse-slow"></span>
                )}
              </div>
              <div className="flex-grow min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-[var(--color-text-main)] truncate group-hover:text-[var(--color-primary-500)] transition-colors">
                    {member.user.name}
                  </p>
                  {isRoomOwner && <Shield className="w-3.5 h-3.5 text-[var(--color-primary-500)]" title="Room Owner" />}
                </div>
                <p className="text-xs text-[var(--color-text-muted)] truncate">
                  {member.user.profile?.targetRole || 'Developer'}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
