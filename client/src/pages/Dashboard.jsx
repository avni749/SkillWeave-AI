import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { 
  Users, FolderSync, CheckSquare, MessageSquare, 
  ArrowRight, CheckCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    pendingRequests: 0,
    activeCollaborations: 0,
    openTasks: 0,
    unreadMessages: 0
  });
  const [recommendations, setRecommendations] = useState([]);
  const [collaborations, setCollaborations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  
  const [statsLoading, setStatsLoading] = useState(true);
  const [matchLoading, setMatchLoading] = useState(true);
  const [collabLoading, setCollabLoading] = useState(true);
  const [notifLoading, setNotifLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(res => setStats(res.data?.data || res.data))
      .catch(err => console.error('Stats error:', err))
      .finally(() => setStatsLoading(false));

    api.get('/matching/recommendations')
      .then(res => {
        const matches = res.data?.data || res.data || [];
        setRecommendations(Array.isArray(matches) ? matches.slice(0, 3) : []);
      })
      .catch(err => console.error('Matching error:', err))
      .finally(() => setMatchLoading(false));

    api.get('/matching/requests/accepted')
      .then(res => {
        const collabs = res.data?.data || res.data || [];
        setCollaborations(Array.isArray(collabs) ? collabs.slice(0, 3) : []);
      })
      .catch(err => console.error('Collaborations error:', err))
      .finally(() => setCollabLoading(false));

    api.get('/notifications')
      .then(res => {
        const notifs = res.data?.data || res.data || [];
        setNotifications(Array.isArray(notifs) ? notifs.slice(0, 4) : []);
      })
      .catch(err => console.error('Notifications error:', err))
      .finally(() => setNotifLoading(false));
  }, []);

  const renderAvatar = (u, sizeClass = "h-12 w-12", textClass = "text-xl") => (
    <div className={`${sizeClass} rounded-full flex items-center justify-center font-semibold ${textClass} overflow-hidden bg-[var(--color-card-hover)] text-[var(--color-primary-500)] shrink-0 border border-[var(--color-border)] shadow-sm`}>
      {u?.profile?.profilePicture ? (
        <img src={u.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
      ) : (
        u?.name?.charAt(0) || 'U'
      )}
    </div>
  );

  const calculateProgress = () => {
    if (!user || !user.profile) return 0;
    let score = 20; // base score for registering
    if (user.profile.bio) score += 10;
    if (user.profile.location) score += 10;
    if (user.userSkills && user.userSkills.length > 0) score += 30;
    if (user.profile.githubUsername) score += 15;
    if (user.profile.portfolioUrl) score += 15;
    return Math.min(100, score);
  };

  const progress = calculateProgress();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="flex flex-col gap-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--color-primary-500)] uppercase tracking-wider mb-1.5">
            Developer Overview
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--color-text-main)] tracking-tight leading-tight">
            {greeting}, {user?.name?.split(' ')[0] || 'Developer'}
          </h1>
          <p className="text-[var(--color-text-muted)] text-sm sm:text-base mt-1">
            Track your active rooms, skill matches, and unread conversations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/ai-analyzer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] text-sm font-medium text-[var(--color-text-main)] transition-colors"
          >
            Analyze Profile
          </Link>
          <Link
            to="/collaborators"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
          >
            Find Collaborators <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/collaborators"
          className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 hover:border-[var(--color-primary-500)]/50 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs text-[var(--color-text-muted)] uppercase tracking-wider">
              Requests
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--color-info-bg)] flex items-center justify-center">
              <Users className="w-4 h-4 text-[var(--color-info)]" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-3xl font-bold text-[var(--color-text-main)]">
              {statsLoading ? '–' : stats.pendingRequests}
            </h2>
            <span className="text-xs font-medium text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-500)] flex items-center gap-1 transition-colors">
              Review <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        <Link
          to="/collaborations"
          className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 hover:border-[var(--color-primary-500)]/50 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs text-[var(--color-text-muted)] uppercase tracking-wider">
              Active Rooms
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--color-success-bg)] flex items-center justify-center">
              <FolderSync className="w-4 h-4 text-[var(--color-success)]" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-3xl font-bold text-[var(--color-text-main)]">
              {statsLoading ? '–' : stats.activeCollaborations}
            </h2>
            <span className="text-xs font-medium text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-500)] flex items-center gap-1 transition-colors">
              Open <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        <Link
          to="/collaborations"
          className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 hover:border-[var(--color-primary-500)]/50 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs text-[var(--color-text-muted)] uppercase tracking-wider">
              Open Tasks
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--color-warning-bg)] flex items-center justify-center">
              <CheckSquare className="w-4 h-4 text-[var(--color-warning)]" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-3xl font-bold text-[var(--color-text-main)]">
              {statsLoading ? '–' : stats.openTasks}
            </h2>
            <span className="text-xs font-medium text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-500)] flex items-center gap-1 transition-colors">
              Board <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        <Link
          to="/messages"
          className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 hover:border-[var(--color-primary-500)]/50 transition-colors group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs text-[var(--color-text-muted)] uppercase tracking-wider">
              Unread Chats
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--color-error-bg)] flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-[var(--color-error)]" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-3xl font-bold text-[var(--color-text-main)]">
              {statsLoading ? '–' : stats.unreadMessages}
            </h2>
            <span className="text-xs font-medium text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-500)] flex items-center gap-1 transition-colors">
              Inbox <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Main Content */}
        <div className="lg:col-span-2 space-y-10">
          
          {/* Active Collaborations */}
          <section>
            <div className="flex items-center justify-between mb-5 px-1">
              <h2 className="text-xl font-semibold text-[var(--color-text-main)]">Active Collaborations</h2>
              <Link to="/collaborations" className="text-sm font-medium text-[var(--color-primary-500)] hover:text-[var(--color-primary-600)] transition-colors flex items-center">
                View all <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </div>
            
            <div className="grid gap-5">
              {collabLoading ? (
                <div className="h-32 bg-[var(--color-card)] rounded-[16px] border border-[var(--color-border)] animate-pulse"></div>
              ) : collaborations.length > 0 ? (
                collaborations.map(collab => {
                  const partner = collab.senderId === user?.id ? collab.receiver : collab.sender;
                  const title = partner?.name
                    ? `Collaboration with ${partner.name}`
                    : (collab.projectIdea || collab.name || 'Collaboration Workspace');
                  const tasks = collab.tasks || [];
                  const completed = tasks.filter(t => t.status === 'COMPLETED').length;
                  const progressPct = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

                  return (
                    <div key={collab.id} className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[16px] p-6 shadow-[0_4px_20px_rgba(20,40,35,0.02)] hover:shadow-md hover:border-[var(--color-primary-400)] transition-all flex flex-col sm:flex-row gap-6">
                      
                      {/* Project Abstract Icon/Banner */}
                      <div className="hidden sm:flex w-16 h-16 rounded-xl bg-[var(--color-card-hover)] border border-[var(--color-border)] items-center justify-center shrink-0">
                        <FolderSync className="w-8 h-8 text-[var(--color-primary-500)] opacity-70" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-2">
                          <Link to={`/collaborations/${collab.id}`} className="font-semibold text-lg text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] truncate">
                            {title.substring(0, 60)}
                            {title.length > 60 ? '...' : ''}
                          </Link>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-[var(--color-text-muted)] mb-5">
                          <div className="flex items-center gap-1.5">
                            <Users className="w-4 h-4" /> {collab.members?.length || 2} members
                          </div>
                          {tasks.length > 0 ? (
                            <div className="flex items-center gap-1.5">
                              <CheckSquare className="w-4 h-4" /> {completed}/{tasks.length} tasks
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {partner?.profile?.targetRole || 'Active Workspace'}
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex justify-between text-xs mb-1.5 font-medium text-[var(--color-text-main)]">
                            <span>{tasks.length > 0 ? 'Progress' : 'Status'}</span>
                            <span>{tasks.length > 0 ? `${progressPct}% complete` : 'Active'}</span>
                          </div>
                          <div className="h-1.5 w-full bg-[var(--color-card-hover)] rounded-full overflow-hidden">
                            <div className="h-full bg-[var(--color-primary-500)] rounded-full transition-all duration-500" style={{ width: `${tasks.length > 0 ? progressPct : 100}%` }}></div>
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col gap-3 justify-center border-t sm:border-t-0 sm:border-l border-[var(--color-border)] pt-4 sm:pt-0 sm:pl-6 shrink-0">
                        <Link to={`/collaborations/${collab.id}`} className="text-sm font-medium text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] flex items-center gap-2">
                          <MessageSquare className="w-4 h-4" /> Chat
                        </Link>
                        <Link to={`/collaborations/${collab.id}`} className="text-sm font-medium text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] flex items-center gap-2">
                          <CheckSquare className="w-4 h-4" /> Tasks
                        </Link>
                      </div>

                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-[var(--color-card)] border border-[var(--color-border)] rounded-[16px] shadow-[0_4px_20px_rgba(20,40,35,0.02)]">
                  <FolderSync className="w-10 h-10 text-[var(--color-text-muted)] mx-auto mb-3 opacity-50" />
                  <p className="text-[var(--color-text-main)] font-medium text-lg">No active collaborations yet</p>
                  <p className="text-sm text-[var(--color-text-muted)] mt-1 mb-5">Find developers with complementary skills and start building together.</p>
                  <Link to="/collaborators" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--color-primary-600)] text-white rounded-lg hover:bg-[var(--color-primary-500)] transition-colors text-sm font-medium shadow-sm">
                    Discover Developers <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* Recommended Developers */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 px-1 gap-2">
              <div>
                <h2 className="text-xl font-semibold text-[var(--color-text-main)]">Recommended Developers</h2>
                <p className="text-sm text-[var(--color-text-muted)] mt-1">Developers who could complement your skills.</p>
              </div>
              <Link to="/collaborators" className="text-sm font-medium text-[var(--color-primary-500)] hover:text-[var(--color-primary-600)] transition-colors flex items-center">
                View all matches <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </div>
            
            <div className="grid gap-5">
              {matchLoading ? (
                [1,2,3].map(i => <div key={i} className="h-40 bg-[var(--color-card)] rounded-[16px] border border-[var(--color-border)] animate-pulse"></div>)
              ) : recommendations.length > 0 ? (
                recommendations.map(rec => {
                  const recSkills = rec.skills || rec.profile?.skills || [];
                  return (
                  <div key={rec.id} className="bg-[var(--color-card)] border border-[var(--color-border)] p-6 rounded-[16px] shadow-[0_4px_20px_rgba(20,40,35,0.02)] flex flex-col md:flex-row gap-6 hover:border-[var(--color-primary-400)] transition-all">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                          {renderAvatar(rec, "h-14 w-14", "text-2xl")}
                          <div>
                            <Link to={`/profile/${rec.id}`} className="font-semibold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors text-lg block">
                              {rec.name}
                            </Link>
                            <p className="text-sm text-[var(--color-text-muted)]">{rec.profile?.targetRole || 'Developer'}</p>
                          </div>
                        </div>
                        <div className="bg-[var(--color-success-bg)] text-[var(--color-success)] px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5" /> {rec.matchScore}% Match
                        </div>
                      </div>
                      
                      {recSkills.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-5">
                          {recSkills.slice(0, 4).map(s => (
                            <span key={s} className="px-2.5 py-1 bg-[var(--color-card-hover)] text-[var(--color-text-secondary)] text-xs rounded-md border border-[var(--color-border)] font-medium">
                              {s}
                            </span>
                          ))}
                          {recSkills.length > 4 && (
                            <span className="px-2.5 py-1 bg-[var(--color-card-hover)] text-[var(--color-text-secondary)] text-xs rounded-md border border-[var(--color-border)] font-medium">
                              +{recSkills.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="bg-[var(--color-base)] p-4 rounded-xl relative">
                        <div className="text-[10px] font-semibold text-[var(--color-text-muted)] mb-1 uppercase tracking-wider">Why you match</div>
                        <p className="text-sm text-[var(--color-text-main)]">"{rec.explanation || 'These developers share complementary technical skills or project interests that align for potential collaboration.'}"</p>
                      </div>
                    </div>
                    
                    <div className="flex md:flex-col justify-end md:justify-center md:pl-6 md:border-l border-[var(--color-border)] shrink-0">
                      <Link to={`/profile/${rec.id}`} className="flex items-center gap-2 px-5 py-2.5 bg-transparent border border-[var(--color-border)] text-[var(--color-text-main)] text-sm rounded-lg hover:bg-[var(--color-card-hover)] font-medium transition-colors">
                        View Profile <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-[var(--color-card)] border border-[var(--color-border)] rounded-[16px] shadow-[0_4px_20px_rgba(20,40,35,0.02)]">
                  <Users className="w-10 h-10 text-[var(--color-text-muted)] mx-auto mb-3 opacity-50" />
                  <p className="text-[var(--color-text-main)] font-medium text-lg">No matches available</p>
                  <p className="text-sm text-[var(--color-text-muted)] mt-1 mb-5">Complete your profile to get intelligent matching recommendations.</p>
                  <Link to="/profile/edit" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--color-card-hover)] text-[var(--color-text-main)] border border-[var(--color-border)] rounded-lg hover:border-[var(--color-primary-400)] transition-colors text-sm font-medium">
                    Complete Profile
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column - Secondary Content */}
        <div className="space-y-8">
          
          {/* Your Progress */}
          <div className="bg-[var(--color-card)] rounded-[16px] border border-[var(--color-border)] p-6 shadow-[0_4px_20px_rgba(20,40,35,0.02)]">
            <h3 className="text-lg font-semibold text-[var(--color-text-main)] mb-6">Your Progress</h3>
            
            <div className="flex items-center gap-5 mb-6">
              <div className="relative w-16 h-16 shrink-0">
                <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="var(--color-card-hover)"
                    strokeWidth="3"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="var(--color-primary-500)"
                    strokeWidth="3"
                    strokeDasharray={`${progress}, 100`}
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-sm font-bold text-[var(--color-text-main)]">{progress}%</span>
                </div>
              </div>
              <div>
                <p className="font-semibold text-[var(--color-text-main)]">Profile Strength</p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">Complete your profile to increase visibility.</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--color-text-secondary)]">Profile Information</span>
                {user?.profile?.bio ? <CheckCircle className="w-4 h-4 text-[var(--color-success)]" /> : <Link to="/profile/edit" className="text-xs font-medium text-[var(--color-primary-500)] hover:underline">Add bio</Link>}
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--color-text-secondary)]">Skills</span>
                {(user?.userSkills?.length || 0) > 0 ? <CheckCircle className="w-4 h-4 text-[var(--color-success)]" /> : <Link to="/profile/edit" className="text-xs font-medium text-[var(--color-primary-500)] hover:underline">Add skills</Link>}
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--color-text-secondary)]">Projects (GitHub)</span>
                {user?.profile?.githubUsername ? <CheckCircle className="w-4 h-4 text-[var(--color-success)]" /> : <Link to="/profile/edit" className="text-xs font-medium text-[var(--color-primary-500)] hover:underline">Link GitHub</Link>}
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-[var(--color-card)] rounded-[16px] border border-[var(--color-border)] p-6 shadow-[0_4px_20px_rgba(20,40,35,0.02)]">
            <h3 className="text-lg font-semibold text-[var(--color-text-main)] mb-6">Recent Activity</h3>
            
            <div className="space-y-0 relative before:absolute before:inset-0 before:ml-[11px] before:h-full before:w-[2px] before:bg-[var(--color-border)]/50">
              {notifLoading ? (
                [1,2,3].map(i => <div key={i} className="h-10 bg-[var(--color-card)] rounded mb-4 animate-pulse"></div>)
              ) : notifications.length > 0 ? (
                notifications.map((notif, index) => (
                  <div key={notif.id} className={`relative flex items-start gap-4 pb-6 ${index === notifications.length - 1 ? 'pb-0' : ''}`}>
                    <div className="w-6 h-6 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-card-hover)] flex items-center justify-center shrink-0 z-10 mt-0.5">
                      <div className="w-2 h-2 rounded-full bg-[var(--color-primary-400)]"></div>
                    </div>
                    <div>
                      <p className="text-sm text-[var(--color-text-main)] leading-snug">{notif.content}</p>
                      <time className="block text-xs text-[var(--color-text-muted)] mt-1.5">{new Date(notif.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' })}</time>
                    </div>
                  </div>
                ))
              ) : (
                <>
                  <div className="relative flex items-start gap-4 pb-6">
                    <div className="w-6 h-6 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-success-bg)] flex items-center justify-center shrink-0 z-10 mt-0.5">
                      <div className="w-2 h-2 rounded-full bg-[var(--color-success)]"></div>
                    </div>
                    <div>
                      <p className="text-sm text-[var(--color-text-main)] leading-snug">You joined SkillWeave AI</p>
                      <time className="block text-xs text-[var(--color-text-muted)] mt-1.5">Recently</time>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;
