import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import PageHeader from '../components/PageHeader';
import { MagnifyingGlass, MapPin, WarningCircle, Code, Briefcase } from '@phosphor-icons/react';

const Developers = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlName = searchParams.get('name') || '';
  const urlRole = searchParams.get('targetRole') || '';
  const urlSkill = searchParams.get('skills') || '';

  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(urlName);
  const [targetRole, setTargetRole] = useState(urlRole);
  const [skillFilter, setSkillFilter] = useState(urlSkill);

  const fetchProfiles = useCallback(async (query = '') => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get(`/profiles/search${query}`);
      setProfiles(Array.isArray(data?.profiles) ? data.profiles : []);
    } catch (err) {
      console.error('Error fetching profiles', err);
      setError('Failed to load developer directory.');
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSearch(urlName);
    setTargetRole(urlRole);
    setSkillFilter(urlSkill);

    const params = new URLSearchParams();
    if (urlName.trim()) params.append('name', urlName.trim());
    if (urlRole.trim()) params.append('targetRole', urlRole.trim());
    if (urlSkill.trim()) params.append('skills', urlSkill.trim());

    const qs = params.toString();
    fetchProfiles(qs ? `?${qs}` : '');
  }, [urlName, urlRole, urlSkill, fetchProfiles]);

  const handleSearch = (e) => {
    e.preventDefault();
    const nextParams = {};
    if (search.trim()) nextParams.name = search.trim();
    if (targetRole.trim()) nextParams.targetRole = targetRole.trim();
    if (skillFilter.trim()) nextParams.skills = skillFilter.trim();
    setSearchParams(nextParams);
  };

  const handleClearFilters = () => {
    setSearch('');
    setTargetRole('');
    setSkillFilter('');
    setSearchParams({});
  };

  const visibleProfiles = useMemo(
    () =>
      profiles.filter(
        (profile) => profile.userId !== user?.id && profile.user?.isDemo !== true
      ),
    [profiles, user?.id]
  );

  const hasActiveFilters = Boolean(urlName || urlRole || urlSkill);

  return (
    <div className="pb-12">
      <PageHeader
        title="Developer Directory"
        description="Discover engineers, inspect their stacks, and start building together."
        actions={
          !loading ? (
            <span className="font-mono text-xs text-[var(--color-text-muted)]">
              {visibleProfiles.length} developer{visibleProfiles.length === 1 ? '' : 's'}
            </span>
          ) : null
        }
      />

      <div className="bg-[var(--color-card)] p-4 rounded-xl border border-[var(--color-border)] mb-8">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by developer name..."
              aria-label="Search by developer name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[var(--color-input-bg)] text-[var(--color-input-text)] border border-[var(--color-input-border)] rounded-lg text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors placeholder-[var(--color-input-placeholder)]"
            />
          </div>
          <div className="flex-1">
            <input
              type="text"
              placeholder="Filter by role (e.g., Frontend, Backend)..."
              aria-label="Filter by role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[var(--color-input-bg)] text-[var(--color-input-text)] border border-[var(--color-input-border)] rounded-lg text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors placeholder-[var(--color-input-placeholder)]"
            />
          </div>
          <div className="flex-1">
            <input
              type="text"
              placeholder="Filter by skill (e.g., React, Node.js)..."
              aria-label="Filter by skill"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[var(--color-input-bg)] text-[var(--color-input-text)] border border-[var(--color-input-border)] rounded-lg text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors placeholder-[var(--color-input-placeholder)]"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MagnifyingGlass size={16} weight="regular" /> Search
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-3.5 py-2.5 rounded-lg border border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 text-[var(--color-error)] text-sm flex items-center gap-2">
          <WarningCircle size={16} weight="regular" className="shrink-0" />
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
      ) : visibleProfiles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleProfiles.map((profile) => {
            const devName = profile.user?.name || 'Developer';
            const skills = profile.user?.userSkills || [];

            return (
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
                        alt={devName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      devName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[var(--color-text-main)] group-hover:text-[var(--color-primary-500)] transition-colors truncate">
                      {devName}
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] font-medium truncate">
                      {profile.targetRole || 'Developer'}
                    </p>
                  </div>
                </div>

                {profile.bio && (
                  <p className="text-[var(--color-text-secondary)] text-sm mb-4 line-clamp-2 leading-relaxed">
                    {profile.bio}
                  </p>
                )}

                <div className="mt-auto space-y-2 pt-3 border-t border-[var(--color-border)]">
                  {profile.location && (
                    <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                      <MapPin size={14} weight="regular" className="shrink-0" />
                      <span className="truncate">{profile.location}</span>
                    </div>
                  )}
                  {profile.experience && (
                    <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                      <Briefcase size={14} weight="regular" className="shrink-0" />
                      <span className="truncate">{profile.experience}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                    <Code size={14} weight="regular" className="shrink-0 text-[var(--color-primary-500)]" />
                    <span className="font-mono truncate">
                      {skills.length > 0
                        ? skills
                            .slice(0, 3)
                            .map((us) => us.skill.name)
                            .join(' · ') +
                          (skills.length > 3 ? ` +${skills.length - 3}` : '')
                        : 'No skills listed'}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]">
          <p className="text-[var(--color-text-main)] font-medium">
            {hasActiveFilters
              ? 'No developers found matching your search.'
              : 'No developers available yet.'}
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            {hasActiveFilters
              ? 'Try clearing a filter or searching with another keyword.'
              : 'Check back soon as more developers complete their profiles.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 px-4 py-2 rounded-lg border border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default Developers;
