import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import GithubRepos from '../components/profile/GithubRepos';
import ContributorAchievements from '../components/profile/ContributorAchievements';
import { formatExperience } from '../utils/formatExperience';
import {
  GraduationCap,
  MapPin,
  PencilSimple,
  GitBranch,
  Users,
  Buildings,
  ShareNetwork,
  X,
  ArrowClockwise,
} from '@phosphor-icons/react';

const MyProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [listModal, setListModal] = useState(null); // 'followers' | 'following' | null
  const navigate = useNavigate();

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/profiles/me');
      setProfile(data.profile);
      if (data.profile?.userId) {
        const [fRes, gRes] = await Promise.all([
          api.get(`/users/${data.profile.userId}/followers`).catch(() => ({ data: { followers: [] } })),
          api.get(`/users/${data.profile.userId}/following`).catch(() => ({ data: { following: [] } })),
        ]);
        setFollowers(fRes.data?.followers || []);
        setFollowing(gRes.data?.following || []);
      }
    } catch (err) {
      if (err.response?.status === 404) {
        navigate('/profile/edit');
      } else {
        setError(err.response?.data?.message || 'Unable to load your profile right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleShareProfile = async () => {
    if (!profile?.userId) return;
    const url = `${window.location.origin}/profile/${profile.userId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Public profile link copied!');
    } catch {
      toast.error('Could not copy link.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto pb-16">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12 animate-pulse">
          <div className="w-full md:w-1/3 lg:w-72 shrink-0">
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 space-y-5">
              <div className="w-32 h-32 mx-auto md:mx-0 rounded-full bg-[var(--color-card-hover)]" />
              <div className="space-y-2">
                <div className="h-6 w-40 rounded bg-[var(--color-card-hover)]" />
                <div className="h-4 w-28 rounded bg-[var(--color-card-hover)]" />
                <div className="h-14 w-full rounded bg-[var(--color-card-hover)] mt-3" />
              </div>
              <div className="h-9 w-full rounded-lg bg-[var(--color-card-hover)]" />
            </div>
          </div>
          <div className="flex-1 space-y-6">
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 space-y-4">
              <div className="h-5 w-28 rounded bg-[var(--color-card-hover)]" />
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-8 w-24 rounded-lg bg-[var(--color-card-hover)]" />
                ))}
              </div>
            </div>
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 space-y-4">
              <div className="h-5 w-36 rounded bg-[var(--color-card-hover)]" />
              <div className="h-24 w-full rounded-xl bg-[var(--color-card-hover)]" />
              <div className="h-24 w-full rounded-xl bg-[var(--color-card-hover)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-10 text-center max-w-lg mx-auto mt-8 space-y-4">
        <p className="text-sm text-[var(--color-text-muted)]">{error}</p>
        <button
          type="button"
          onClick={fetchProfile}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
        >
          <ArrowClockwise size={16} /> Retry
        </button>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="pb-16">
      <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
        {/* Left Sidebar */}
        <div className="w-full md:w-1/3 lg:w-72 shrink-0">
          <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6">
            <div className="relative w-32 h-32 mx-auto md:mx-0 mb-5">
              <div className="w-32 h-32 rounded-full border border-[var(--color-border)] overflow-hidden bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] flex items-center justify-center text-4xl font-bold">
                {profile.profilePicture ? (
                  <img
                    src={profile.profilePicture}
                    alt={profile.user?.name || 'Profile'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  profile.user?.name?.charAt(0) || 'U'
                )}
              </div>
              <span
                className="absolute bottom-1.5 right-1.5 w-4 h-4 bg-[var(--color-success)] rounded-full border-2 border-[var(--color-card)]"
                title="Active"
              />
            </div>

            <div className="text-center md:text-left mb-5">
              <h1 className="text-2xl font-bold text-[var(--color-text-main)] leading-tight">
                {profile.user?.name}
              </h1>
              <p className="text-sm text-[var(--color-primary-500)] font-medium mt-1 mb-2">
                {profile.targetRole || 'Developer'}
              </p>

              <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-[var(--color-text-muted)] mb-3">
                <Users size={14} className="text-[var(--color-primary-500)] shrink-0" />
                <button
                  type="button"
                  onClick={() => setListModal('followers')}
                  className="hover:text-[var(--color-primary-500)] transition-colors"
                >
                  <strong className="text-[var(--color-text-main)]">{followers.length}</strong> followers
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setListModal('following')}
                  className="hover:text-[var(--color-primary-500)] transition-colors"
                >
                  <strong className="text-[var(--color-text-main)]">{following.length}</strong> following
                </button>
              </div>

              <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap leading-relaxed mb-5">
                {profile.bio || 'Building cool things.'}
              </p>

              <div className="flex items-center gap-2">
                <Link
                  to="/profile/edit"
                  className="flex-1 flex justify-center items-center gap-2 bg-transparent border border-[var(--color-accent)] text-[var(--color-accent-hover)] px-3 py-2 rounded-lg hover:bg-[var(--color-accent-tint)] transition-colors text-sm font-semibold"
                >
                  <PencilSimple size={16} /> Edit Profile
                </Link>
                <button
                  type="button"
                  onClick={handleShareProfile}
                  title="Copy public profile link"
                  aria-label="Share Profile"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-base)] hover:border-[var(--color-primary-500)] text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors text-sm font-medium"
                >
                  <ShareNetwork size={16} />
                  <span className="hidden sm:inline">Share</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-5 border-t border-[var(--color-border)] text-sm">
              {profile.location && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <MapPin size={16} className="text-[#B8AEBB] shrink-0" />
                  <span className="truncate">{profile.location}</span>
                </div>
              )}
              {profile.experience && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <Buildings size={16} className="text-[#B8AEBB] shrink-0" />
                  <span className="truncate">{formatExperience(profile.experience)}</span>
                </div>
              )}
              {profile.education && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <GraduationCap size={16} className="text-[#B8AEBB] shrink-0" />
                  <span className="truncate">{profile.education}</span>
                </div>
              )}
              {profile.portfolioUrl && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-4 h-4 text-[#24B99A] shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <rect x="3" y="7" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M3 12.5c3.5 1.3 6.5 2 9 2s5.5-.7 9-2" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                  <a
                    href={profile.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--color-primary-500)] hover:underline truncate"
                  >
                    {profile.portfolioUrl.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              {profile.githubUsername && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4 text-[#B8AEBB] shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                  </svg>
                  <a
                    href={`https://github.com/${profile.githubUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs hover:text-[var(--color-primary-500)] hover:underline truncate"
                  >
                    @{profile.githubUsername}
                  </a>
                </div>
              )}
              {profile.linkedinUrl && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-4 h-4 text-[#24B99A] shrink-0"
                    aria-hidden="true"
                  >
                    <rect x="2.5" y="2.5" width="19" height="19" rx="4" stroke="currentColor" strokeWidth="1.8" />
                    <circle cx="8" cy="8.2" r="1.2" fill="currentColor" />
                    <path d="M8 11.2v5.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path
                      d="M12 17v-5.8m0 2.2c.5-1.3 1.5-2.2 2.8-2.2 1.6 0 2.7 1.1 2.7 3V17"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--color-primary-500)] hover:underline truncate"
                  >
                    LinkedIn
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Content Area */}
        <div className="flex-1 space-y-8 min-w-0">
          <section className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--color-border)]">
              <h2 className="text-lg font-bold text-[var(--color-text-main)] border-b-2 border-[var(--color-accent)] pb-1 inline-block">Top Skills</h2>
              <span className="font-mono text-xs text-[var(--color-text-muted)]">
                {profile.user?.userSkills?.length || 0} listed
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.user?.userSkills?.length > 0 ? (
                profile.user.userSkills.map((us) => (
                  <span
                    key={us.skillId}
                    className="px-3 py-1.5 bg-[var(--color-base)] text-[var(--color-text-main)] rounded-lg text-sm font-medium border border-[var(--color-border)] flex items-center gap-2"
                  >
                    <span>{us.skill.name}</span>
                    <span className="font-mono bg-[var(--color-card)] text-[var(--color-primary-500)] px-1.5 py-0.5 rounded text-[10px] uppercase border border-[var(--color-border)]">
                      {us.level}
                    </span>
                  </span>
                ))
              ) : (
                <span className="text-[var(--color-text-muted)] text-sm">
                  No skills added yet.
                </span>
              )}
            </div>
            <ContributorAchievements userId={profile?.userId} />
          </section>

          {profile.githubUsername ? (
            <section className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--color-border)]">
                <h2 className="text-lg font-bold text-[var(--color-text-main)] flex items-center gap-2">
                  <GitBranch size={18} className="text-[var(--color-primary-500)]" /> Recent Projects
                </h2>
              </div>
              <GithubRepos username={profile.githubUsername} />
            </section>
          ) : (
            <section className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--color-border)]">
                <h2 className="text-lg font-bold text-[var(--color-text-main)] border-b-2 border-[var(--color-accent)] pb-1 inline-block">
                  Recent Projects
                </h2>
              </div>
              <div className="bg-[var(--color-base)] border border-[var(--color-border)] border-dashed rounded-xl p-8 text-center">
                <GitBranch size={36} className="text-[var(--color-text-muted)] mx-auto mb-3" />
                <p className="text-[var(--color-text-main)] font-medium">
                  No GitHub account linked
                </p>
                <p className="text-sm text-[var(--color-text-muted)] mt-1 mb-4">
                  Connect your GitHub username to showcase your public repositories.
                </p>
                <Link
                  to="/profile/edit"
                  className="inline-block bg-transparent border border-[var(--color-accent)] text-[var(--color-accent-hover)] px-4 py-2 rounded-lg hover:bg-[var(--color-accent-tint)] transition-colors text-sm font-semibold"
                >
                  Edit Profile
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
      {listModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl w-full max-w-md max-h-[75vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
              <h3 className="font-bold text-[var(--color-text-main)] capitalize">{listModal}</h3>
              <button
                type="button"
                onClick={() => setListModal(null)}
                aria-label="Close list"
                className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {(listModal === 'followers' ? followers : following).length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)] text-center py-6">
                  No {listModal} yet.
                </p>
              ) : (
                (listModal === 'followers' ? followers : following).map((u) => (
                  <Link
                    key={u.id || u._id}
                    to={`/profile/${u.id || u._id}`}
                    onClick={() => setListModal(null)}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--color-base)] border border-transparent hover:border-[var(--color-border)] transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                      {u.profile?.profilePicture ? (
                        <img src={u.profile.profilePicture} alt={u.name || 'Developer'} className="w-full h-full object-cover" />
                      ) : (
                        u.name?.charAt(0) || 'D'
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-[var(--color-text-main)] block truncate">{u.name || 'Developer'}</span>
                      {u.profile?.targetRole && (
                        <span className="text-xs text-[var(--color-text-muted)] block truncate">{u.profile.targetRole}</span>
                      )}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyProfile;
