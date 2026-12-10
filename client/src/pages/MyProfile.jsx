import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import GithubRepos from '../components/profile/GithubRepos';
import {
  GraduationCap,
  MapPin,
  Edit,
  GitBranch,
  Users,
  Link as LinkIcon,
  Building2,
} from 'lucide-react';

const MyProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await api.get('/profiles/me');
        setProfile(data.profile);
      } catch (error) {
        if (error.response?.status === 404) {
          navigate('/profile/edit');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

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

  if (!profile) return null;

  return (
    <div className="max-w-6xl mx-auto pb-16">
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
              <p className="text-sm text-[var(--color-primary-500)] font-medium mt-1 mb-3">
                {profile.targetRole || 'Developer'}
              </p>
              <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap leading-relaxed mb-5">
                {profile.bio || 'Building cool things.'}
              </p>

              <Link
                to="/profile/edit"
                className="w-full flex justify-center items-center gap-2 bg-[var(--color-base)] border border-[var(--color-border)] text-[var(--color-text-main)] px-4 py-2 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors text-sm font-semibold"
              >
                <Edit className="w-4 h-4" /> Edit Profile
              </Link>
            </div>

            <div className="space-y-2.5 pt-5 border-t border-[var(--color-border)] text-sm">
              {profile.location && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <MapPin className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
                  <span className="truncate">{profile.location}</span>
                </div>
              )}
              {profile.experience && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <Building2 className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
                  <span className="truncate">{profile.experience}</span>
                </div>
              )}
              {profile.education && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <GraduationCap className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
                  <span className="truncate">{profile.education}</span>
                </div>
              )}
              {profile.portfolioUrl && (
                <div className="flex items-center gap-2.5 text-[var(--color-text-secondary)]">
                  <LinkIcon className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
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
                  <GitBranch className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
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
                  <Users className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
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
              <h2 className="text-lg font-bold text-[var(--color-text-main)]">Top Skills</h2>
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
                    <span>{us.skill?.name || 'Skill'}</span>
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
          </section>

          {profile.githubUsername ? (
            <section className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--color-border)]">
                <h2 className="text-lg font-bold text-[var(--color-text-main)] flex items-center gap-2">
                  <GitBranch className="w-5 h-5 text-[var(--color-primary-500)]" /> Recent Projects
                </h2>
              </div>
              <GithubRepos username={profile.githubUsername} />
            </section>
          ) : (
            <section className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--color-border)]">
                <h2 className="text-lg font-bold text-[var(--color-text-main)]">
                  Recent Projects
                </h2>
              </div>
              <div className="bg-[var(--color-base)] border border-[var(--color-border)] border-dashed rounded-xl p-8 text-center">
                <GitBranch className="w-9 h-9 text-[var(--color-text-muted)] mx-auto mb-3" />
                <p className="text-[var(--color-text-main)] font-medium">
                  No GitHub account linked
                </p>
                <p className="text-sm text-[var(--color-text-muted)] mt-1 mb-4">
                  Connect your GitHub username to showcase your public repositories.
                </p>
                <Link
                  to="/profile/edit"
                  className="inline-block bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-main)] px-4 py-2 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors text-sm font-semibold"
                >
                  Edit Profile
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
