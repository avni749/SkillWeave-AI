import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { 
  Users, FolderSync, CheckSquare, MessageSquare, 
  ChevronRight, ArrowRight, Loader2, Star, 
  Activity, CheckCircle, GitBranch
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

    api.get('/collaborations')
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

  return (
    <div className="flex flex-col gap-8 pb-12 pt-4">
      
      {/* Hero */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-2">
        <div className="relative z-10">
          <h1 className="text-4xl font-semibold text-[var(--color-text-main)] mb-2 tracking-tight leading-tight">Good morning, {user?.name?.split(' ')[0]} <span className="inline-block hover:animate-bounce">🌿</span></h1>
          <p className="text-[var(--color-text-muted)] text-base">Here's what's happening today.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[var(--color-card)] rounded-[16px] border border-[var(--color-border)] p-6 shadow-[0_4px_20px_rgba(20,40,35,0.02)] relative overflow-hidden group">
          <div className="absolute inset-0 bg-[var(--color-info-bg)] opacity-30"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-full bg-[var(--color-info)]/10 flex items-center justify-center mb-4 border border-[var(--color-info)]/20">
              <Users className="w-5 h-5 text-[var(--color-info)]" />
            </div>
            <p className="text-[var(--color-text-muted)] text-sm font-medium mb-1">Collaboration Requests</p>
            <div className="flex items-end justify-between">
              <h2 className="text-3xl font-semibold text-[var(--color-text-main)]">{statsLoading ? "-" : stats.pendingRequests}</h2>
              <Link to="/collaborations" className="text-[var(--color-info)] hover:bg-[var(--color-info)]/10 p-1.5 rounded-full transition-colors">
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-[var(--color-card)] rounded-[16px] border border-[var(--color-border)] p-6 shadow-[0_4px_20px_rgba(20,40,35,0.02)] relative overflow-hidden group">
          <div className="absolute inset-0 bg-[var(--color-success-bg)] opacity-30"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-full bg-[var(--color-success)]/10 flex items-center justify-center mb-4 border border-[var(--color-success)]/20">
              <FolderSync className="w-5 h-5 text-[var(--color-success)]" />
            </div>
            <p className="text-[var(--color-text-muted)] text-sm font-medium mb-1">Active Rooms</p>
            <div className="flex items-end justify-between">
              <h2 className="text-3xl font-semibold text-[var(--color-text-main)]">{statsLoading ? "-" : stats.activeCollaborations}</h2>
              <Link to="/collaborations" className="text-[var(--color-success)] hover:bg-[var(--color-success)]/10 p-1.5 rounded-full transition-colors">
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-[var(--color-card)] rounded-[16px] border border-[var(--color-border)] p-6 shadow-[0_4px_20px_rgba(20,40,35,0.02)] relative overflow-hidden group">
          <div className="absolute inset-0 bg-[var(--color-warning-bg)] opacity-30"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-full bg-[var(--color-warning)]/10 flex items-center justify-center mb-4 border border-[var(--color-warning)]/20">
              <CheckSquare className="w-5 h-5 text-[var(--color-warning)]" />
            </div>
            <p className="text-[var(--color-text-muted)] text-sm font-medium mb-1">Open Tasks</p>
            <div className="flex items-end justify-between">
              <h2 className="text-3xl font-semibold text-[var(--color-text-main)]">{statsLoading ? "-" : stats.openTasks}</h2>
              <Link to="/collaborations" className="text-[var(--color-warning)] hover:bg-[var(--color-warning)]/10 p-1.5 rounded-full transition-colors">
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-[var(--color-card)] rounded-[16px] border border-[var(--color-border)] p-6 shadow-[0_4px_20px_rgba(20,40,35,0.02)] relative overflow-hidden group">
          <div className="absolute inset-0 bg-[var(--color-error-bg)] opacity-30"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-full bg-[var(--color-error)]/10 flex items-center justify-center mb-4 border border-[var(--color-error)]/20">
              <MessageSquare className="w-5 h-5 text-[var(--color-error)]" />
            </div>
            <p className="text-[var(--color-text-muted)] text-sm font-medium mb-1">Unread Messages</p>
            <div className="flex items-end justify-between">
              <h2 className="text-3xl font-semibold text-[var(--color-text-main)]">{statsLoading ? "-" : stats.unreadMessages}</h2>
              <Link to="/messages" className="text-[var(--color-error)] hover:bg-[var(--color-error)]/10 p-1.5 rounded-full transition-colors">
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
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
                            {collab.projectIdea.substring(0, 60)}{collab.projectIdea.length > 60 ? '...' : ''}
                          </Link>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-[var(--color-text-muted)] mb-5">
                          <div className="flex items-center gap-1.5">
                            <Users className="w-4 h-4" /> {collab.members?.length || 2} members
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckSquare className="w-4 h-4" /> {completed}/{tasks.length} tasks
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs mb-1.5 font-medium text-[var(--color-text-main)]">
                            <span>Progress</span>
                            <span>{progressPct}% complete</span>
                          </div>
                          <div className="h-1.5 w-full bg-[var(--color-card-hover)] rounded-full overflow-hidden">
                            <div className="h-full bg-[var(--color-primary-500)] rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }}></div>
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
                recommendations.map(rec => (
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
                      
                      {rec.profile?.skills && rec.profile.skills.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-5">
                          {rec.profile.skills.slice(0, 4).map(s => (
                            <span key={s} className="px-2.5 py-1 bg-[var(--color-card-hover)] text-[var(--color-text-secondary)] text-xs rounded-md border border-[var(--color-border)] font-medium">
                              {s}
                            </span>
                          ))}
                          {rec.profile.skills.length > 4 && (
                            <span className="px-2.5 py-1 bg-[var(--color-card-hover)] text-[var(--color-text-secondary)] text-xs rounded-md border border-[var(--color-border)] font-medium">
                              +{rec.profile.skills.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="bg-[var(--color-card-hover)] p-4 rounded-xl border border-[var(--color-border)]/50 relative">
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
                ))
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
