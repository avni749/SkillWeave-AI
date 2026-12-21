import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { SpinnerGap, UserPlus, Check, Funnel, MagnifyingGlass } from '@phosphor-icons/react';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';

const MatchExplanation = ({ userId, initialAiAvailable }) => {
  const [explanation, setExplanation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!initialAiAvailable) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const fetchExplanation = async () => {
      try {
        const { data } = await api.get(`/matching/explanation/${userId}`);
        if (!cancelled) {
          setExplanation(data?.explanation || null);
        }
      } catch {
        if (!cancelled) {
          setExplanation(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchExplanation();
    return () => {
      cancelled = true;
    };
  }, [userId, initialAiAvailable]);

  if (loading) {
    return (
      <div className="pt-2 border-t border-[var(--color-border)] mt-2 flex items-center gap-2 text-[var(--color-text-muted)] text-xs">
        <SpinnerGap size={14} className="animate-spin" /> Loading match details...
      </div>
    );
  }

  if (!explanation) return null;

  const points = explanation
    .split('.')
    .map((e) => e.trim())
    .filter((e) => e.length > 5)
    .slice(0, 3);

  return (
    <div className="pt-2.5 border-t border-[var(--color-border)] mt-2">
      <ul className="space-y-1.5 text-xs text-[var(--color-text-secondary)]">
        {points.length > 0 ? (
          points.map((exp, i) => (
            <li key={i} className="flex gap-2 items-start">
              <Check size={14} weight="bold" className="text-[var(--color-success)] mt-0.5 shrink-0" />
              <span>{exp}.</span>
            </li>
          ))
        ) : (
          <li className="flex gap-2 items-start">
            <Check size={14} weight="bold" className="text-[var(--color-success)] mt-0.5 shrink-0" />
            <span>{explanation}</span>
          </li>
        )}
      </ul>
    </div>
  );
};

const Collaborators = () => {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aiAvailable, setAiAvailable] = useState(true);

  const [filterSkill, setFilterSkill] = useState('');
  const [filterInterest, setFilterInterest] = useState('');
  const [filterTopic, setFilterTopic] = useState('');
  const [filterDomain, setFilterDomain] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    skill: '',
    interest: '',
    topic: '',
    domain: '',
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [requestLoading, setRequestLoading] = useState({});

  const fetchRecommendations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (appliedFilters.skill) params.append('skill', appliedFilters.skill);
      if (appliedFilters.interest) params.append('interest', appliedFilters.interest);
      if (appliedFilters.topic) params.append('topic', appliedFilters.topic);
      if (appliedFilters.domain) params.append('domain', appliedFilters.domain);

      const { data } = await api.get(`/matching/recommendations?${params.toString()}`);
      setRecommendations(Array.isArray(data?.data) ? data.data : []);
      if (data?.aiAvailable === false) setAiAvailable(false);
      setTotalPages(data?.totalPages || 1);
    } catch {
      setError('Failed to load recommendations.');
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  const handleSendRequest = async (receiverId) => {
    setRequestLoading((prev) => ({ ...prev, [receiverId]: true }));
    try {
      await api.post(`/matching/requests/${receiverId}`);
      toast.success('Collaboration request sent!');
      setRecommendations((prev) => prev.filter((r) => r.id !== receiverId));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request');
    } finally {
      setRequestLoading((prev) => ({ ...prev, [receiverId]: false }));
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedFilters({
      skill: filterSkill.trim(),
      interest: filterInterest.trim(),
      topic: filterTopic.trim(),
      domain: filterDomain.trim(),
    });
  };

  const handleClearFilters = () => {
    setFilterSkill('');
    setFilterInterest('');
    setFilterTopic('');
    setFilterDomain('');
    setPage(1);
    setAppliedFilters({ skill: '', interest: '', topic: '', domain: '' });
  };

  const visibleRecommendations = useMemo(() => {
    const seen = new Set();
    return recommendations.filter((rec) => {
      if (!rec?.id || rec.id === user?.id || rec.isDemo === true) return false;
      if (seen.has(rec.id)) return false;
      seen.add(rec.id);
      return true;
    });
  }, [recommendations, user?.id]);

  const hasFilters = Boolean(
    appliedFilters.skill ||
      appliedFilters.interest ||
      appliedFilters.topic ||
      appliedFilters.domain
  );

  return (
    <div className="pb-12 space-y-6">
      <PageHeader
        title="Your Matches"
        description="Discover developers whose skills, topics, and domains complement yours."
        actions={
          <Link
            to="/collaborations?tab=incoming"
            className="inline-flex items-center px-4 py-2 rounded-lg border border-[var(--color-border-strong)] bg-transparent hover:bg-[var(--color-card-hover)] text-sm font-medium text-[var(--color-text-main)] transition-colors"
          >
            Manage Requests
          </Link>
        }
      />

      {error && (
        <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-4 rounded-xl border border-[var(--color-error)]/30 text-sm">
          {error}
        </div>
      )}

      {!aiAvailable && (
        <div className="bg-[var(--color-warning-bg)] text-[var(--color-warning)] p-4 rounded-xl border border-[var(--color-warning)]/30 text-sm">
          AI explanations are temporarily unavailable. Matching recommendations are still available.
        </div>
      )}

      <form
        onSubmit={handleFilterSubmit}
        className="bg-[var(--color-card)] p-4 rounded-xl border border-[var(--color-border)] flex flex-col gap-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="w-full">
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1.5">
              Skill
            </label>
            <input
              type="text"
              value={filterSkill}
              onChange={(e) => setFilterSkill(e.target.value)}
              placeholder="e.g. React"
              className="w-full px-3.5 py-2 border border-[var(--color-input-border)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)] text-sm"
            />
          </div>

          <div className="w-full">
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1.5">
              Project Interest
            </label>
            <input
              type="text"
              value={filterInterest}
              onChange={(e) => setFilterInterest(e.target.value)}
              placeholder="e.g. Open Source"
              className="w-full px-3.5 py-2 border border-[var(--color-input-border)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)] text-sm"
            />
          </div>

          <div className="w-full">
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1.5">
              Topic
            </label>
            <input
              type="text"
              value={filterTopic}
              onChange={(e) => setFilterTopic(e.target.value)}
              placeholder="e.g. Machine Learning"
              className="w-full px-3.5 py-2 border border-[var(--color-input-border)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)] text-sm"
            />
          </div>

          <div className="w-full">
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1.5">
              Domain
            </label>
            <input
              type="text"
              value={filterDomain}
              onChange={(e) => setFilterDomain(e.target.value)}
              placeholder="e.g. FinTech"
              className="w-full px-3.5 py-2 border border-[var(--color-input-border)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)] text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-4 py-2 rounded-lg border border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors"
            >
              Clear
            </button>
          )}
          <button
            type="submit"
            className="bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2"
          >
            <Funnel size={16} weight="regular" /> Filter
          </button>
        </div>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-6 h-60 animate-pulse flex flex-col sm:flex-row gap-6"
            >
              <div className="sm:w-2/5 flex flex-col items-center sm:items-start space-y-3">
                <div className="h-16 w-16 rounded-full bg-[var(--color-card-hover)]" />
                <div className="h-4 w-28 rounded bg-[var(--color-card-hover)]" />
                <div className="h-3 w-20 rounded bg-[var(--color-card-hover)]" />
              </div>
              <div className="flex-1 space-y-3">
                <div className="h-4 w-32 rounded bg-[var(--color-card-hover)]" />
                <div className="h-24 w-full rounded-lg bg-[var(--color-card-hover)]" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleRecommendations.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {visibleRecommendations.map((rec) => {
            const recSkills = rec.skills || rec.profile?.skills || [];
            const hasRealMatchData = Boolean(
              rec.matchData?.complementarySkills?.length ||
                rec.matchData?.sharedSkills?.length ||
                rec.matchData?.sharedTopics?.length ||
                rec.matchData?.sharedDomains?.length
            );
            const showWhyYouMatch = rec.matchScore > 0 || hasRealMatchData;

            return (
              <div
                key={rec.id}
                className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl flex flex-col sm:flex-row hover:border-[var(--color-primary-500)]/60 transition-colors overflow-hidden"
              >
                {/* Left: Avatar & Actions */}
                <div className="flex flex-col items-center sm:items-start text-center sm:text-left p-6 sm:w-2/5 border-b sm:border-b-0 sm:border-r border-[var(--color-border)] bg-[var(--color-sidebar)]">
                  <div className="h-16 w-16 rounded-full flex items-center justify-center text-2xl font-bold overflow-hidden bg-[var(--color-card-hover)] text-[var(--color-primary-500)] border border-[var(--color-border-strong)] mb-3.5 shrink-0">
                    {rec.profile?.profilePicture ? (
                      <img
                        src={rec.profile.profilePicture}
                        alt={rec.name || 'Developer'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      rec.name?.charAt(0)?.toUpperCase() || 'D'
                    )}
                  </div>

                  <Link
                    to={`/profile/${rec.id}`}
                    className="text-base font-bold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors block mb-1"
                  >
                    {rec.name}
                  </Link>
                  <p className="text-xs text-[var(--color-text-muted)] mb-5 font-medium">
                    {rec.profile?.targetRole || 'Developer'}
                  </p>

                  <div className="w-full mt-auto space-y-2">
                    <button
                      type="button"
                      onClick={() => handleSendRequest(rec.id)}
                      disabled={requestLoading[rec.id]}
                      className="w-full flex items-center justify-center gap-2 bg-[var(--color-primary-600)] text-white py-2 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-500)] transition-colors disabled:opacity-50"
                    >
                      {requestLoading[rec.id] ? (
                        <SpinnerGap size={16} className="animate-spin" />
                      ) : (
                        <UserPlus size={16} weight="regular" />
                      )}
                      Collaborate
                    </button>
                    <Link
                      to={`/profile/${rec.id}`}
                      className="w-full flex items-center justify-center bg-transparent border border-[var(--color-border-strong)] text-[var(--color-text-main)] py-2 rounded-lg text-sm font-medium hover:bg-[var(--color-card-hover)] transition-colors"
                    >
                      View Profile
                    </Link>
                  </div>
                </div>

                {/* Right: Skills & Compatibility */}
                <div className="flex-1 p-6 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between mb-3 gap-2">
                    <h3 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
                      Skills
                    </h3>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shrink-0 ${
                        rec.matchScore > 0
                          ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]'
                          : 'bg-[var(--color-card-hover)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {rec.matchScore > 0 && <Check size={12} weight="bold" />}
                      {rec.matchScore}% Match
                    </span>
                  </div>

                  {recSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mb-5">
                      {recSkills.slice(0, 6).map((skill, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-[var(--color-card-hover)] text-[var(--color-text-secondary)] text-xs font-medium rounded border border-[var(--color-border)]"
                        >
                          {skill}
                        </span>
                      ))}
                      {recSkills.length > 6 && (
                        <span className="px-2 py-0.5 bg-[var(--color-card-hover)] text-[var(--color-text-muted)] text-xs font-medium rounded border border-[var(--color-border)]">
                          +{recSkills.length - 6}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--color-text-muted)] mb-5">
                      No skills listed yet.
                    </p>
                  )}

                  {showWhyYouMatch ? (
                    <div className="mt-auto bg-[var(--color-base)] p-4 rounded-xl border border-[var(--color-border)]">
                      <h4 className="text-[11px] font-semibold text-[var(--color-accent-400)] uppercase tracking-wider mb-2.5">
                        Why You Match
                      </h4>
                      <div className="space-y-3 text-xs text-[var(--color-text-main)]">
                        {rec.matchData?.complementarySkills?.length > 0 && (
                          <div>
                            <strong className="text-[var(--color-text-secondary)] block mb-1">
                              Complementary Skills
                            </strong>
                            <div className="flex flex-wrap gap-1">
                              {rec.matchData.complementarySkills.map((s, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 bg-[var(--color-success-bg)] text-[var(--color-success)] rounded"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {rec.matchData?.sharedSkills?.length > 0 && (
                          <div>
                            <strong className="text-[var(--color-text-secondary)] block mb-1">
                              Shared Skills
                            </strong>
                            <div className="flex flex-wrap gap-1">
                              {rec.matchData.sharedSkills.map((s, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 bg-[var(--color-accent-tint)] text-[var(--color-accent-400)] rounded"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {rec.matchData?.sharedTopics?.length > 0 && (
                          <div>
                            <strong className="text-[var(--color-text-secondary)] block mb-1">
                              Shared Topics
                            </strong>
                            <div className="flex flex-wrap gap-1">
                              {rec.matchData.sharedTopics.map((s, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 bg-[var(--color-success-bg)] text-[var(--color-success)] rounded"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {rec.matchData?.sharedDomains?.length > 0 && (
                          <div>
                            <strong className="text-[var(--color-text-secondary)] block mb-1">
                              Shared Domains
                            </strong>
                            <div className="flex flex-wrap gap-1">
                              {rec.matchData.sharedDomains.map((s, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 bg-[var(--color-warning-bg)] text-[var(--color-warning)] rounded"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {rec.matchScore > 0 && (
                          <MatchExplanation userId={rec.id} initialAiAvailable={aiAvailable} />
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-auto text-xs text-[var(--color-text-muted)]">
                      No shared skills, topics, or domains yet.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-[var(--color-card)] rounded-xl border border-[var(--color-border)]">
          <MagnifyingGlass
            size={40}
            weight="regular"
            className="text-[var(--color-text-muted)] mx-auto mb-3"
          />
          <h3 className="text-base font-semibold text-[var(--color-text-main)]">No matches found</h3>
          <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
            {hasFilters
              ? 'Try adjusting or clearing your matching filters.'
              : 'Complete your profile skills and preferences to discover compatible developers.'}
          </p>
          {hasFilters && (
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

      {totalPages > 1 && !loading && (
        <div className="flex justify-center items-center gap-4 pt-4">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 border border-[var(--color-border-strong)] rounded-lg disabled:opacity-50 hover:bg-[var(--color-card-hover)] text-sm font-medium text-[var(--color-text-main)] transition-colors"
          >
            Previous
          </button>
          <span className="text-xs font-mono text-[var(--color-text-muted)]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 border border-[var(--color-border-strong)] rounded-lg disabled:opacity-50 hover:bg-[var(--color-card-hover)] text-sm font-medium text-[var(--color-text-main)] transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Collaborators;
