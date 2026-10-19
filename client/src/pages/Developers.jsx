import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Search, Loader2, Code2, MapPin } from 'lucide-react';

const Developers = () => {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [targetRole, setTargetRole] = useState('');

  const fetchProfiles = async (query = '') => {
    try {
      setLoading(true);
      const { data } = await api.get(`/profiles/search${query}`);
      setProfiles(data.profiles);
    } catch (error) {
      console.error('Error fetching profiles', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.append('name', search);
    if (targetRole) params.append('targetRole', targetRole);
    fetchProfiles(`?${params.toString()}`);
  };

  return (
    <div className="max-w-7xl mx-auto py-6">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-white">Developer Directory</h1>
        <p className="mt-2 text-[var(--color-text-muted)]">Find and connect with other developers.</p>
      </div>

      <div className="bg-[var(--color-card)] p-4 rounded-xl shadow-sm border border-[var(--color-border)] mb-8">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-2 bg-[var(--color-base)] text-white border border-[var(--color-border)] rounded-lg focus:ring-1 focus:ring-[var(--color-primary-500)] focus:border-[var(--color-primary-500)] outline-none transition-all placeholder-[var(--color-text-muted)]"
            />
          </div>
          <div className="flex-1">
            <input
              type="text"
              placeholder="Filter by role (e.g., Frontend)..."
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-4 py-2 bg-[var(--color-base)] text-white border border-[var(--color-border)] rounded-lg focus:ring-1 focus:ring-[var(--color-primary-500)] focus:border-[var(--color-primary-500)] outline-none transition-all placeholder-[var(--color-text-muted)]"
            />
          </div>
          <button
            type="submit"
            className="bg-[var(--color-primary-600)] text-white px-6 py-2 rounded-lg font-medium hover:bg-[var(--color-primary-500)] flex items-center justify-center gap-2 transition-colors"
          >
            <Search className="w-4 h-4" /> Search
          </button>
        </form>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-[var(--color-primary-500)]" />
        </div>
      ) : profiles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {profiles.map((profile) => (
            <Link 
              key={profile.id} 
              to={`/profile/${profile.userId}`}
              className="bg-[var(--color-card)] rounded-xl shadow-sm border border-[var(--color-border)] hover:border-[var(--color-primary-500)] hover:bg-[var(--color-card-hover)] hover:-translate-y-[2px] hover:shadow-md transition-all duration-200 p-6 block group"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="h-12 w-12 rounded-full flex items-center justify-center text-lg font-bold group-hover:scale-105 transition-transform overflow-hidden bg-indigo-500/10 text-[var(--color-primary-500)] shrink-0">
                  {profile.profilePicture ? (
                    <img src={profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    profile.user.name.charAt(0)
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white group-hover:text-[var(--color-primary-400)] transition-colors">{profile.user.name}</h3>
                  <p className="text-sm text-[var(--color-text-muted)] font-medium">{profile.targetRole || 'Developer'}</p>
                </div>
              </div>

              <p className="text-[var(--color-text-muted)] text-sm mb-4 line-clamp-2">
                {profile.bio || 'No bio provided.'}
              </p>

              <div className="space-y-2">
                {profile.location && (
                  <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
                    <MapPin className="w-4 h-4" /> {profile.location}
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
                  <Code2 className="w-4 h-4" /> 
                  {profile.user.userSkills?.length > 0 
                    ? profile.user.userSkills.slice(0, 3).map(us => us.skill.name).join(', ') + (profile.user.userSkills.length > 3 ? '...' : '')
                    : 'No skills listed'}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]">
          <p className="text-[var(--color-text-muted)]">No developers found matching your search.</p>
        </div>
      )}
    </div>
  );
};

export default Developers;
