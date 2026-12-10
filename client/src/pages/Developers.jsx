import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Code2, MapPin, AlertCircle } from 'lucide-react';
import api from '../services/api';

const Developers = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialName = searchParams.get('name') || '';

  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(initialName);
  const [targetRole, setTargetRole] = useState('');

  const fetchProfiles = useCallback(async (query = '') => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get(`/profiles/search${query}`);
      setProfiles(data.profiles || []);
    } catch (err) {
      console.error('Error fetching profiles', err);
      setError('Failed to load developer directory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const nameFromUrl = searchParams.get('name') || '';
    const params = new URLSearchParams();
    if (nameFromUrl) params.append('name', nameFromUrl);
    const qs = params.toString();
    (async () => {
      try {
        const { data } = await api.get(`/profiles/search${qs ? `?${qs}` : ''}`);
        if (!active) return;
        setProfiles(data.profiles || []);
        setError('');
      } catch (err) {
        console.error('Error fetching profiles', err);
        if (active) setError('Failed to load developer directory.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.append('name', search.trim());
    if (targetRole.trim()) params.append('targetRole', targetRole.trim());
    if (search.trim()) {
      setSearchParams({ name: search.trim() });
    } else {
      setSearchParams({});
    }
    const qs = params.toString();
    setLoading(true);
    fetchProfiles(qs ? `?${qs}` : '');
  };

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--color-primary-500)] uppercase tracking-wider mb-1.5">
            Community
          </p>
          <h1 className="text-3xl font-bold text-[var(--color-text-main)] tracking-tight">
            Developer Directory
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[var(--color-text-muted)]">
            Discover engineers, inspect their stacks, and start building together.
          </p>
        </div>
        <span className="font-mono text-xs text-[var(--color-text-muted)]">
          {!loading ? `${profiles.length} developer${profiles.length === 1 ? '' : 's'}` : ''}
        </span>
      </div>

      <div className="bg-[var(--color-card)] p-4 rounded-xl border border-[var(--color-border)] mb-8">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by developer name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[var(--color-base)] text-[var(--color-text-main)] border border-[var(--color-border-strong)] rounded-lg text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors placeholder-[var(--color-text-light)]"
            />
          </div>
          <div className="flex-1">
            <input
              type="text"
              placeholder="Filter by role (e.g., Frontend, Backend)..."
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[var(--color-base)] text-[var(--color-text-main)] border border-[var(--color-border-strong)] rounded-lg text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors placeholder-[var(--color-text-light)]"
            />
          </div>
          <button
            type="submit"
            className="bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <Search className="w-4 h-4" /> Search
          </button>
        </form>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 text-[var(--color-error)] text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 animate-pulse space-y-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-full bg-[var(--color-card-hover)] shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-32 rounded bg-[var(--color-card-hover)]" />
                  <div className="h-3 w-24 rounded bg-[var(--color-card-hover)]" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 w-full rounded bg-[var(--color-card-hover)]" />
                <div className="h-3 w-4/5 rounded bg-[var(--color-card-hover)]" />
              </div>
              <div className="pt-2 flex gap-2">
                <div className="h-3 w-28 rounded bg-[var(--color-card-hover)]" />
              </div>
            </div>
          ))}
        </div>
      ) : profiles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {profiles.map((profile) => (
            <Link
              key={profile.id}
              to={`/profile/${profile.userId}`}
              className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary-500)]/60 hover:bg-[var(--color-card-hover)]/40 transition-colors p-5 flex flex-col group"
            >
              <div className="flex items-center gap-3.5 mb-3.5">
                <div className="h-12 w-12 rounded-full flex items-center justify-center text-base font-bold overflow-hidden bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] border border-[var(--color-border)] shrink-0">
                  {profile.profilePicture ? (
                    <img
                      src={profile.profilePicture}
                      alt={profile.user?.name || 'Profile'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    profile.user?.name?.charAt(0) || 'D'
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-[var(--color-text-main)] group-hover:text-[var(--color-primary-500)] transition-colors truncate">
                    {profile.user?.name}
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)] font-medium truncate">
                    {profile.targetRole || 'Developer'}
                  </p>
                </div>
              </div>

              <p className="text-[var(--color-text-secondary)] text-sm mb-4 line-clamp-2 leading-relaxed">
                {profile.bio || 'No bio provided yet.'}
              </p>

              <div className="mt-auto space-y-2 pt-3 border-t border-[var(--color-border)]">
                {profile.location && (
                  <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{profile.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                  <Code2 className="w-3.5 h-3.5 shrink-0 text-[var(--color-primary-500)]" />
                  <span className="font-mono truncate">
                    {profile.user?.userSkills?.length > 0
                      ? profile.user.userSkills
                          .slice(0, 3)
                          .map((us) => us.skill?.name)
                          .filter(Boolean)
                          .join(' · ') +
                        (profile.user.userSkills.length > 3
                          ? ` +${profile.user.userSkills.length - 3}`
                          : '')
                      : 'No skills listed'}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]">
          <p className="text-[var(--color-text-main)] font-medium">
            No developers found matching your search.
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            Try clearing a filter or searching with another keyword.
          </p>
        </div>
      )}
    </div>
  );
};

export default Developers;
