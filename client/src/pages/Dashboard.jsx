import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  EnvelopeSimple,
  Handshake,
  CheckSquare,
  ChatsCircle,
  Check,
  Bell,
} from '@phosphor-icons/react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    pendingRequests: 0,
    activeCollaborations: 0,
    openTasks: 0,
    unreadMessages: 0,
  });
  const [recommendations, setRecommendations] = useState([]);
  const [collaborations, setCollaborations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profileData, setProfileData] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [statsError, setStatsError] = useState(false);

  const [statsLoading, setStatsLoading] = useState(true);
  const [matchLoading, setMatchLoading] = useState(true);
  const [collabLoading, setCollabLoading] = useState(true);
  const [notifLoading, setNotifLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => setStats(res.data?.data || res.data))
      .catch((err) => {
        console.error('Stats error:', err);
        setStatsError(true);
      })
      .finally(() => setStatsLoading(false));

    api
      .get('/profiles/me')
      .then((res) => setProfileData(res.data?.profile || null))
      .catch((err) => {
        if (err.response?.status !== 404) {
          console.error('Profile error:', err);
        }
      })
      .finally(() => setProfileLoaded(true));

    api
      .get('/matching/recommendations')
      .then((res) => {
        const matches = res.data?.data || res.data || [];
        setRecommendations(Array.isArray(matches) ? matches.slice(0, 4) : []);
      })
      .catch((err) => console.error('Matching error:', err))
      .finally(() => setMatchLoading(false));

    Promise.all([
      api.get('/collaborations').catch(() => ({ data: [] })),
      api.get('/matching/requests/accepted').catch(() => ({ data: { data: [] } })),
    ])
      .then(([roomsRes, acceptedRes]) => {
        const rooms = Array.isArray(roomsRes.data) ? roomsRes.data : roomsRes.data?.data || [];
        const accepted = Array.isArray(acceptedRes.data?.data) ? acceptedRes.data.data : [];
        const normalizedAccepted = accepted.map((ws) => {
          const partner = ws.senderId === user?.id ? ws.receiver : ws.sender;
          return {
            ...ws,
            name: partner?.name ? `Collaboration with ${partner.name}` : 'Untitled project',
            members: [ws.sender, ws.receiver].filter(Boolean).map((m) => ({ user: m })),
          };
        });
        setCollaborations([...rooms, ...normalizedAccepted].slice(0, 4));
      })
      .catch((err) => console.error('Collaborations error:', err))
      .finally(() => setCollabLoading(false));

    api
      .get('/notifications')
      .then((res) => {
        const raw = res.data?.data || res.data || [];
        const list = Array.isArray(raw) ? raw : [];
        const grouped = [];
        const indexByKey = new Map();
        for (const item of list) {
          const key = `${item.type || ''}:${(item.content || '').trim()}`;
          if (indexByKey.has(key)) {
            const existing = grouped[indexByKey.get(key)];
            existing.count += 1;
          } else {
            indexByKey.set(key, grouped.length);
            grouped.push({ ...item, count: 1 });
          }
        }
        setNotifications(grouped.slice(0, 4));
      })
      .catch((err) => console.error('Notifications error:', err))
      .finally(() => setNotifLoading(false));
  }, [user?.id]);

  const hasSkills =
    (profileData?.user?.userSkills?.length || user?.userSkills?.length || 0) > 0;
  const hasGithub = Boolean(profileData?.githubUsername || user?.profile?.githubUsername);
  const hasProject =
    Boolean(profileData?.portfolioUrl || user?.profile?.portfolioUrl) ||
    collaborations.length > 0;

  const calculateProgress = () => {
    if (!user) return 0;
    const activeProfile = profileData || user.profile;
    if (!activeProfile) return 20;
    let score = 20;
    if (activeProfile.bio) score += 10;
    if (activeProfile.location) score += 10;
    if (hasSkills) score += 30;
    if (hasGithub) score += 15;
    if (hasProject) score += 15;
    return Math.min(100, score);
  };

  const progress = calculateProgress();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || 'Developer';

  const statCards = [
    {
      label: 'Requests',
      value: statsLoading ? '–' : statsError ? '0' : stats.pendingRequests,
      actionLabel: 'Review',
      to: '/collaborations?tab=incoming',
      icon: EnvelopeSimple,
      tone: 'rose',
    },
    {
      label: 'Active Rooms',
      value: statsLoading
        ? '–'
        : statsError
        ? collaborations.length
        : stats.activeCollaborations,
      actionLabel: 'Open workspaces',
      to: '/collaborations',
      icon: Handshake,
      tone: 'teal',
    },
    {
      label: 'Open Tasks',
      value: statsLoading ? '–' : statsError ? '0' : stats.openTasks,
      actionLabel: 'View tasks',
      to: '/collaborations',
      icon: CheckSquare,
      tone: 'teal',
    },
    {
      label: 'Unread Chats',
      value: statsLoading ? '–' : statsError ? '0' : stats.unreadMessages,
      actionLabel: 'Open messages',
      to: '/messages',
      icon: ChatsCircle,
      tone: 'teal',
    },
  ];

  const hasAttentionItems = stats.pendingRequests > 0 || stats.unreadMessages > 0;

  return (
    <div className="space-y-6 pb-10">
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold text-[var(--color-text-main)] tracking-tight">
            {greeting}, {firstName}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Here&apos;s what&apos;s happening in your developer community.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/ai-analyzer"
            className="inline-flex items-center px-4 py-2 rounded-lg border border-[var(--color-border-strong)] bg-transparent hover:border-[var(--color-accent-400)]/60 hover:bg-[var(--color-card-hover)] text-sm font-medium text-[var(--color-text-main)] transition-colors"
          >
            Analyze Profile
          </Link>
          <Link
            to="/collaborators"
            className="inline-flex items-center px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
          >
            Find Collaborators
          </Link>
        </div>
      </div>

      {/* Overview Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const isRose = card.tone === 'rose';
          return (
            <Link
              key={card.label}
              to={card.to}
              className={`bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-4 sm:p-5 transition-colors flex items-start justify-between gap-3 ${
                isRose
                  ? 'hover:border-[var(--color-accent-400)]/50'
                  : 'hover:border-[var(--color-primary-500)]/50'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--color-text-muted)]">{card.label}</p>
                <p className="font-display text-2xl font-bold text-[var(--color-text-main)] leading-tight mt-1">
                  {card.value}
                </p>
                <span
                  className={`inline-block text-xs font-medium mt-1.5 ${
                    isRose ? 'text-[var(--color-accent-400)]' : 'text-[var(--color-primary-500)]'
                  }`}
                >
                  {card.actionLabel}
                </span>
              </div>

              <Icon
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isRose ? 'text-[var(--color-accent-400)]' : 'text-[var(--color-primary-500)]'
                }`}
              />
            </Link>
          );
        })}
      </div>

      {/* Profile Completion Reminder (shown only when incomplete) */}
      {profileLoaded && progress < 100 && (
        <div className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-semibold font-mono text-[var(--color-primary-500)] shrink-0">
              {progress}%
            </span>
            <div className="h-1.5 w-24 rounded-full bg-[var(--color-card-hover)] overflow-hidden shrink-0">
              <div
                className="h-full rounded-full bg-[var(--color-primary-500)] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-sm text-[var(--color-text-secondary)] truncate">
              Complete your profile to get better matches.
            </p>
          </div>

          <Link
            to="/profile/edit"
            className="self-start sm:self-center px-3.5 py-1.5 rounded-lg border border-[var(--color-border-strong)] text-xs font-semibold text-[var(--color-text-main)] hover:border-[var(--color-accent-400)]/60 hover:text-[var(--color-accent-400)] transition-colors shrink-0"
          >
            {hasSkills ? 'Complete profile' : 'Add skills'}
          </Link>
        </div>
      )}

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Your Collaborations */}
          <section className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-semibold text-[var(--color-text-main)]">
                Your Collaborations
              </h2>
              <Link
                to="/collaborations"
                className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors"
              >
                View all
              </Link>
            </div>

            {collabLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-12 rounded-lg bg-[var(--color-card-hover)] animate-pulse"
                  />
                ))}
              </div>
            ) : collaborations.length > 0 ? (
              <div className="divide-y divide-[var(--color-border)]">
                {collaborations.map((collab) => {
                  const tasks = collab.tasks || [];
                  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
                  const memberCount = collab.members?.length || 2;
                  const projectTitle = collab.name || collab.projectIdea || 'Untitled project';

                  return (
                    <div
                      key={collab.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[var(--color-success-bg)] text-[var(--color-success)] flex items-center justify-center shrink-0">
                          <Handshake size={16} weight="regular" />
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/collaborations/${collab.id}`}
                            className="text-sm font-semibold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] truncate block transition-colors"
                          >
                            {projectTitle}
                          </Link>
                          <p className="text-xs text-[var(--color-text-muted)]">
                            {memberCount} member{memberCount === 1 ? '' : 's'} ·{' '}
                            {tasks.length === 0
                              ? 'No tasks yet'
                              : `${completed}/${tasks.length} tasks done`}
                          </p>
                        </div>
                      </div>

                      <Link
                        to={`/collaborations/${collab.id}`}
                        className="self-start sm:self-center px-3.5 py-1.5 rounded-lg border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors shrink-0"
                      >
                        Open
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-6 text-center">
                <p className="text-sm font-medium text-[var(--color-text-main)]">
                  No active collaborations yet
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">
                  Connect with developers in Match to start a shared workspace.
                </p>
              </div>
            )}
          </section>

          {/* Suggested Developers */}
          <section className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-semibold text-[var(--color-text-main)]">
                Suggested Developers
              </h2>
              <Link
                to="/collaborators"
                className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors"
              >
                See all
              </Link>
            </div>

            {matchLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-12 rounded-lg bg-[var(--color-card-hover)] animate-pulse"
                  />
                ))}
              </div>
            ) : recommendations.length > 0 ? (
              <div className="divide-y divide-[var(--color-border)]">
                {recommendations.map((rec) => {
                  const recSkills = rec.skills || rec.profile?.skills || [];
                  const matchPct =
                    typeof rec.matchScore === 'number' && rec.matchScore > 0
                      ? Math.min(100, Math.round(rec.matchScore))
                      : null;

                  return (
                    <div
                      key={rec.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[var(--color-card-hover)] border border-[var(--color-border)] flex items-center justify-center text-xs font-semibold text-[var(--color-text-main)] shrink-0 overflow-hidden">
                          {rec.profile?.profilePicture ? (
                            <img
                              src={rec.profile.profilePicture}
                              alt={rec.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            rec.name?.charAt(0)?.toUpperCase() || 'D'
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/profile/${rec.id}`}
                              className="text-sm font-semibold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] truncate transition-colors"
                            >
                              {rec.name}
                            </Link>
                            {matchPct && (
                              <span className="text-[11px] font-mono font-medium text-[var(--color-primary-500)] shrink-0">
                                {matchPct}% match
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--color-text-muted)] truncate">
                            {rec.profile?.targetRole || recSkills[0] || 'Developer'}
                            {rec.profile?.targetRole && recSkills.length > 0
                              ? ` · ${recSkills.slice(0, 2).join(', ')}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <Link
                        to={`/profile/${rec.id}`}
                        className="self-start sm:self-center px-3 py-1.5 rounded-lg border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors shrink-0"
                      >
                        View Profile
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)] py-4">
                No developer suggestions available yet.
              </p>
            )}
          </section>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* Needs Your Attention */}
          <section className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[var(--color-text-main)] mb-4">
              Needs Your Attention
            </h2>

            {hasAttentionItems ? (
              <div className="space-y-3 text-xs">
                {stats.pendingRequests > 0 && (
                  <Link
                    to="/collaborations?tab=incoming"
                    className="flex items-center justify-between p-3 rounded-lg bg-[var(--color-accent-tint)] hover:border-[var(--color-accent-400)]/40 border border-transparent transition-colors"
                  >
                    <span className="text-[var(--color-text-main)] font-medium">
                      {stats.pendingRequests} pending collaboration request
                      {stats.pendingRequests === 1 ? '' : 's'}
                    </span>
                    <span className="font-semibold text-[var(--color-accent-400)]">Review</span>
                  </Link>
                )}
                {stats.unreadMessages > 0 && (
                  <Link
                    to="/messages"
                    className="flex items-center justify-between p-3 rounded-lg bg-[var(--color-card-hover)] hover:border-[var(--color-border-strong)] border border-transparent transition-colors"
                  >
                    <span className="text-[var(--color-text-main)] font-medium">
                      {stats.unreadMessages} unread message{stats.unreadMessages === 1 ? '' : 's'}
                    </span>
                    <span className="font-semibold text-[var(--color-primary-500)]">Open</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--color-success-bg)] text-[var(--color-success)] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" />
                </div>
                <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                  You&apos;re all caught up.
                </p>
              </div>
            )}
          </section>

          {/* Recent Activity */}
          <section className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-semibold text-[var(--color-text-main)]">
                Recent Activity
              </h2>
              <Link
                to="/collaborations"
                className="px-3 py-1 rounded-lg border border-[var(--color-border)] text-xs font-medium text-[var(--color-accent-400)] hover:bg-[var(--color-accent-tint)] transition-colors"
              >
                View all
              </Link>
            </div>

            {notifLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-10 rounded-lg bg-[var(--color-card-hover)] animate-pulse"
                  />
                ))}
              </div>
            ) : notifications.length > 0 ? (
              <div className="divide-y divide-[var(--color-border)]">
                {notifications.map((notif) => (
                  <div key={notif.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                    <Bell className="w-3.5 h-3.5 text-[var(--color-accent-400)] shrink-0 mt-1" />
                    <div className="min-w-0">
                      <p className="text-xs text-[var(--color-text-secondary)] leading-snug">
                        {notif.content}
                        {notif.count > 1 && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[var(--color-accent-tint)] text-[var(--color-accent-400)]">
                            ×{notif.count}
                          </span>
                        )}
                      </p>
                      <time className="block text-[11px] text-[var(--color-text-light)] mt-1">
                        {new Date(notif.createdAt).toLocaleDateString(undefined, {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--color-text-muted)]">No recent activity yet.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
