import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FolderSync, ChevronRight, Activity } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

export default function CollaborationsList() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const fetchWorkspaces = async () => {
    try {
      const { data } = await api.get('/matching/requests/accepted');
      setWorkspaces(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <FolderSync className="w-8 h-8 text-[var(--color-primary-500)]" />
            My Workspaces
          </h1>
          <p className="text-[var(--color-text-muted)] text-lg mt-2">Manage your active collaboration workspaces.</p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-48 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] animate-pulse"></div>)}
        </div>
      ) : workspaces.length === 0 ? (
        <div className="text-center py-20 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]">
          <FolderSync className="w-16 h-16 text-[var(--color-text-muted)] mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No active collaborations yet</h3>
          <p className="text-[var(--color-text-muted)] max-w-md mx-auto mb-6">Find developers and start building together.</p>
          <Link to="/collaborators" className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[var(--color-sidebar)] text-white font-medium rounded-lg hover:bg-[var(--color-border)] transition-colors border border-[var(--color-border)]">
            Discover Developers
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {workspaces.map(workspace => {
            const partner = workspace.senderId === user.id ? workspace.receiver : workspace.sender;
            return (
              <div key={workspace.id} className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary-500)] transition-colors flex flex-col group overflow-hidden">
                <div className="p-6 border-b border-[var(--color-border)] bg-[var(--color-sidebar)]/30">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-bold text-white group-hover:text-[var(--color-primary-400)] transition-colors truncate">
                      Collaboration with {partner.name}
                    </h3>
                    <span className="bg-[var(--color-sidebar)] text-[var(--color-text-muted)] border border-[var(--color-border)] text-xs font-bold px-2 py-1 rounded flex items-center gap-1 shrink-0">
                      <Activity className="w-3 h-3 text-[var(--color-success)]" /> Active
                    </span>
                  </div>
                  <p className="text-[var(--color-text-muted)] text-sm line-clamp-2 min-h-[40px]">
                    Workspace created on {new Date(workspace.createdAt).toLocaleDateString()}
                  </p>
                </div>
                
                <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        <div className="w-10 h-10 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-sidebar)] flex items-center justify-center text-sm font-bold text-white overflow-hidden z-10">
                          {user?.profile?.profilePicture ? (
                            <img src={user.profile.profilePicture} alt="You" className="w-full h-full object-cover" />
                          ) : (
                            user?.name?.charAt(0) || 'U'
                          )}
                        </div>
                        <div className="w-10 h-10 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-sidebar)] flex items-center justify-center text-sm font-bold text-white overflow-hidden z-0">
                          {partner?.profile?.profilePicture ? (
                            <img src={partner.profile.profilePicture} alt={partner.name} className="w-full h-full object-cover" />
                          ) : (
                            partner?.name?.charAt(0) || 'P'
                          )}
                        </div>
                      </div>
                      <span className="text-sm font-medium text-[var(--color-text-muted)] ml-2">2 members</span>
                    </div>
                  </div>

                  <Link 
                    to={`/collaborations/${workspace.id}`}
                    className="w-full flex items-center justify-center gap-2 bg-[var(--color-sidebar)] border border-[var(--color-border)] text-white py-2.5 rounded-lg text-sm font-medium hover:bg-[var(--color-primary-600)] hover:border-[var(--color-primary-500)] transition-colors"
                  >
                    Open Workspace <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
