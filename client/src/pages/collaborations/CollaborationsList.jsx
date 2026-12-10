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
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/matching/requests/accepted');
        if (active) setWorkspaces(data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto pb-12 space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--color-primary-500)] uppercase tracking-wider mb-1.5">
            Shared Engineering
          </p>
          <h1 className="text-3xl font-bold text-[var(--color-text-main)] flex items-center gap-3 tracking-tight">
            <FolderSync className="w-7 h-7 text-[var(--color-primary-500)]" />
            My Workspaces
          </h1>
          <p className="text-[var(--color-text-muted)] text-sm sm:text-base mt-1.5">
            Manage your active collaboration workspaces, tasks, issues, and GitHub activity.
          </p>
        </div>
        <Link
          to="/collaborators"
          className="px-4 py-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold rounded-lg transition-colors"
        >
          Find Collaborators
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-48 bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] animate-pulse"
            />
          ))}
        </div>
      ) : workspaces.length === 0 ? (
        <div className="text-center py-20 bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)]">
          <FolderSync className="w-12 h-12 text-[var(--color-text-muted)] mx-auto mb-4" />
          <h3 className="text-xl font-bold text-[var(--color-text-main)] mb-2">
            No active collaborations yet
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto mb-6">
            Connect with developers in the Match section to unlock a shared workspace.
          </p>
          <Link
            to="/collaborators"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Discover Developers
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {workspaces.map((workspace) => {
            const partner =
              workspace.senderId === user.id ? workspace.receiver : workspace.sender;
            return (
              <div
                key={workspace.id}
                className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] hover:border-[var(--color-primary-500)]/60 transition-colors flex flex-col group overflow-hidden"
              >
                <div className="p-6 border-b border-[var(--color-border)] bg-[var(--color-base)]/40">
                  <div className="flex justify-between items-start gap-3 mb-2">
                    <h3 className="text-lg font-bold text-[var(--color-text-main)] group-hover:text-[var(--color-primary-500)] transition-colors truncate">
                      Collaboration with {partner?.name}
                    </h3>
                    <span className="bg-[var(--color-success-bg)] text-[var(--color-success)] text-xs font-mono font-semibold px-2.5 py-1 rounded-md flex items-center gap-1.5 shrink-0">
                      <Activity className="w-3 h-3" /> Active
                    </span>
                  </div>
                  <p className="text-[var(--color-text-muted)] font-mono text-xs">
                    Created {new Date(workspace.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      <div className="w-9 h-9 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-primary-500)]/15 flex items-center justify-center text-xs font-bold text-[var(--color-primary-500)] overflow-hidden z-10">
                        {user?.profile?.profilePicture ? (
                          <img
                            src={user.profile.profilePicture}
                            alt="You"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          user?.name?.charAt(0) || 'U'
                        )}
                      </div>
                      <div className="w-9 h-9 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-primary-500)]/15 flex items-center justify-center text-xs font-bold text-[var(--color-primary-500)] overflow-hidden z-0">
                        {partner?.profile?.profilePicture ? (
                          <img
                            src={partner.profile.profilePicture}
                            alt={partner?.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          partner?.name?.charAt(0) || 'P'
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-medium text-[var(--color-text-muted)]">
                      2 members
                    </span>
                  </div>

                  <Link
                    to={`/collaborations/${workspace.id}`}
                    className="w-full flex items-center justify-center gap-2 bg-[var(--color-base)] border border-[var(--color-border)] text-[var(--color-text-main)] py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-600)] hover:text-white hover:border-[var(--color-primary-600)] transition-colors"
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
