import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import GithubRepos from '../components/profile/GithubRepos';
import { Briefcase, GraduationCap, MapPin, Loader2, Code2, Edit, GitBranch, Users, Globe, Link as LinkIcon, Building2, MessageSquare, Plus, Check } from 'lucide-react';

const PublicProfile = () => {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/profiles/${id}`);
        setProfile(data.profile);
        
        if (user) {
          const followersData = await api.get(`/users/${data.profile.userId}/followers`);
          const followers = followersData.data.followers;
          setIsFollowing(followers.some(f => f.id === user.id));
        }
      } catch (err) {
        setError('Profile not found.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [id, user]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--color-primary-500)]" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)]">
        <Code2 className="w-16 h-16 text-[var(--color-text-muted)] mb-4" />
        <h2 className="text-xl font-semibold text-[var(--color-text-main)]">Developer Not Found</h2>
        <Link to="/developers" className="mt-4 text-[var(--color-primary-500)] hover:underline">Back to Developers</Link>
      </div>
    );
  }

  const isOwnProfile = user?.id === profile.userId;

  const handleFollowToggle = async () => {
    if (!user) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await api.delete(`/users/${profile.userId}/follow`);
        setIsFollowing(false);
      } else {
        await api.post(`/users/${profile.userId}/follow`);
        setIsFollowing(true);
      }
    } catch (err) {
      console.error('Follow toggle error', err);
    } finally {
      setFollowLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
        
        {/* Left Sidebar (GitHub style) */}
        <div className="w-full md:w-1/3 lg:w-1/4 shrink-0">
          <div className="relative mb-6">
            <div className="w-64 h-64 mx-auto md:mx-0 rounded-full border border-[var(--color-border)] shadow-xl overflow-hidden bg-[var(--color-sidebar)] text-[var(--color-primary-500)] flex items-center justify-center text-7xl font-bold">
              {profile.profilePicture ? (
                <img src={profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                profile.user.name.charAt(0)
              )}
            </div>
            {/* Mock online status for now */}
            <div className="absolute bottom-4 right-[calc(50%-8rem)] md:right-4 bg-[var(--color-card)] p-2 rounded-full border border-[var(--color-border)] shadow-md">
              <span className="w-4 h-4 block bg-[var(--color-success)] rounded-full border-2 border-[var(--color-card)]"></span>
            </div>
          </div>

          <div className="text-center md:text-left mb-6">
            <h1 className="text-2xl font-bold text-white leading-tight">{profile.user.name}</h1>
            <p className="text-xl text-[var(--color-text-muted)] font-medium mb-4">{profile.targetRole || 'Developer'}</p>
            <p className="text-sm text-[var(--color-text-main)] mb-6 whitespace-pre-wrap">{profile.bio || 'Building cool things.'}</p>
            
            <div className="flex flex-col gap-2">
              {!isOwnProfile && user && (
                <>
                  <button
                    onClick={handleFollowToggle}
                    disabled={followLoading}
                    className={`w-full flex justify-center items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                      isFollowing 
                        ? 'bg-[var(--color-sidebar)] border border-[var(--color-border)] text-white hover:bg-[var(--color-border)]' 
                        : 'bg-[var(--color-primary-600)] text-white border border-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)]'
                    }`}
                  >
                    {followLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (isFollowing ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />)}
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                  <Link
                    to={`/messages`}
                    className="w-full flex justify-center items-center gap-2 bg-[var(--color-sidebar)] border border-[var(--color-border)] text-white px-4 py-2 rounded-lg hover:bg-[var(--color-border)] transition-colors text-sm font-bold"
                  >
                    <MessageSquare className="w-4 h-4" /> Message
                  </Link>
                </>
              )}
              {isOwnProfile && (
                <Link 
                  to="/profile/edit" 
                  className="w-full flex justify-center items-center gap-2 bg-[var(--color-sidebar)] border border-[var(--color-border)] text-white px-4 py-2 rounded-lg hover:bg-[var(--color-border)] transition-colors text-sm font-bold"
                >
                  <Edit className="w-4 h-4" /> Edit Profile
                </Link>
              )}
            </div>
          </div>

          <div className="space-y-3 pt-6 border-t border-[var(--color-border)] text-sm">
            {profile.location && (
              <div className="flex items-center gap-2 text-[var(--color-text-main)]">
                <MapPin className="w-4 h-4 text-[var(--color-text-muted)]" /> {profile.location}
              </div>
            )}
            {profile.experience && (
              <div className="flex items-center gap-2 text-[var(--color-text-main)]">
                <Building2 className="w-4 h-4 text-[var(--color-text-muted)]" /> {profile.experience}
              </div>
            )}
            {profile.education && (
              <div className="flex items-center gap-2 text-[var(--color-text-main)]">
                <GraduationCap className="w-4 h-4 text-[var(--color-text-muted)]" /> {profile.education}
              </div>
            )}
            {profile.portfolioUrl && (
              <div className="flex items-center gap-2 text-[var(--color-text-main)]">
                <LinkIcon className="w-4 h-4 text-[var(--color-text-muted)]" /> 
                <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--color-primary-500)] hover:underline truncate">{profile.portfolioUrl.replace(/^https?:\/\//, '')}</a>
              </div>
            )}
            {profile.githubUsername && (
              <div className="flex items-center gap-2 text-[var(--color-text-main)]">
                <GitBranch className="w-4 h-4 text-[var(--color-text-muted)]" /> 
                <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--color-primary-500)] hover:underline truncate">@{profile.githubUsername}</a>
              </div>
            )}
            {profile.linkedinUrl && (
              <div className="flex items-center gap-2 text-[var(--color-text-main)]">
                <Users className="w-4 h-4 text-[var(--color-text-muted)]" /> 
                <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--color-primary-500)] hover:underline truncate">LinkedIn</a>
              </div>
            )}
          </div>
        </div>

        {/* Right Content Area */}
        <div className="flex-1 space-y-8">
          
          <section>
            <div className="flex items-center justify-between mb-4 border-b border-[var(--color-border)] pb-2">
              <h2 className="text-xl font-bold text-white">Top Skills</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.user.userSkills?.length > 0 ? (
                profile.user.userSkills.map(us => (
                  <span key={us.skillId} className="px-3 py-1.5 bg-[var(--color-sidebar)] text-[var(--color-primary-400)] rounded-lg text-sm font-bold border border-[var(--color-border)] flex items-center gap-2">
                    {us.skill.name}
                    <span className="bg-[var(--color-base)] text-[var(--color-text-muted)] px-1.5 py-0.5 rounded text-[10px] uppercase border border-[var(--color-border)]/50">{us.level}</span>
                  </span>
                ))
              ) : (
                <span className="text-[var(--color-text-muted)] text-sm italic">No skills added yet.</span>
              )}
            </div>
          </section>

          {profile.githubUsername ? (
            <section>
              <div className="flex items-center justify-between mb-4 border-b border-[var(--color-border)] pb-2 mt-10">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <GitBranch className="w-5 h-5 text-[var(--color-text-muted)]" /> Recent Projects
                </h2>
              </div>
              <GithubRepos username={profile.githubUsername} />
            </section>
          ) : (
            <section>
              <div className="flex items-center justify-between mb-4 border-b border-[var(--color-border)] pb-2 mt-10">
                <h2 className="text-xl font-bold text-white">Recent Projects</h2>
              </div>
              <div className="bg-[var(--color-card)] border border-[var(--color-border)] border-dashed rounded-xl p-8 text-center">
                <GitBranch className="w-10 h-10 text-[var(--color-text-muted)] mx-auto mb-3" />
                <p className="text-[var(--color-text-main)] font-medium">No GitHub account linked</p>
                <p className="text-sm text-[var(--color-text-muted)] mt-1 mb-4">Connect GitHub to show off recent repositories.</p>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default PublicProfile;
