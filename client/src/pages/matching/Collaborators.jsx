import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Users, Search, UserPlus, Check, X, Filter, Sparkles } from 'lucide-react';
import api from '../../services/api';


const MatchExplanation = ({ userId, initialAiAvailable }) => {
  const [explanation, setExplanation] = useState(null);
  const [loading, setLoading] = useState(Boolean(initialAiAvailable));

  useEffect(() => {
    if (!initialAiAvailable) return;
    let active = true;
    const fetchExplanation = async () => {
      try {
        const { data } = await api.get(`/matching/explanation/${userId}`);
        if (active) setExplanation(data.explanation);
      } catch {
        if (active) {
          setExplanation("These developers share complementary technical skills or project interests that align for potential collaboration.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchExplanation();
    return () => {
      active = false;
    };
  }, [userId, initialAiAvailable]);

  if (!initialAiAvailable && !explanation) return null;

  return (
    <div className="pt-2 border-t border-[var(--color-border)]/50 mt-2">
      {loading ? (
        <div className="flex items-center gap-2 text-[var(--color-text-muted)] text-xs italic">
          <Loader2 className="w-3 h-3 animate-spin" /> Generating AI match insights...
        </div>
      ) : explanation ? (
        <ul className="space-y-2 italic opacity-80">
          {(() => {
            const points = explanation.split('.').filter(e => e.trim().length > 5).slice(0, 3);
            if (points.length > 0) {
              return points.map((exp, i) => (
                <li key={i} className="flex gap-3 items-start">
                  <span className="text-[var(--color-success)] not-italic mt-0.5 shrink-0"><Check className="w-4 h-4" /></span>
                  <span>{exp.trim()}.</span>
                </li>
              ));
            }
            return (
              <li className="flex gap-3 items-start">
                <span className="text-[var(--color-success)] not-italic mt-0.5 shrink-0"><Check className="w-4 h-4" /></span>
                <span>{explanation}</span>
              </li>
            );
          })()}
        </ul>
      ) : null}
    </div>
  );
};

const Collaborators = () => {
  const [activeTab, setActiveTab] = useState('recommendations');
  const [recommendations, setRecommendations] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aiAvailable, setAiAvailable] = useState(true);
  
  // Filters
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

  const loadRecommendations = useCallback(async (pageNum, filters) => {
    const params = new URLSearchParams({ page: pageNum, limit: 10 });
    if (filters.skill) params.append('skill', filters.skill);
    if (filters.interest) params.append('interest', filters.interest);
    if (filters.topic) params.append('topic', filters.topic);
    if (filters.domain) params.append('domain', filters.domain);

    const { data } = await api.get(`/matching/recommendations?${params.toString()}`);
    return data;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (activeTab === 'recommendations') {
          const data = await loadRecommendations(page, appliedFilters);
          if (!active) return;
          setRecommendations(data.data);
          setError(null);
          if (data.aiAvailable === false) setAiAvailable(false);
          setTotalPages(data.totalPages);
        } else if (activeTab === 'incoming') {
          const { data } = await api.get('/matching/requests/incoming');
          if (!active) return;
          setIncoming(data.data);
          setError(null);
        } else if (activeTab === 'outgoing') {
          const { data } = await api.get('/matching/requests/outgoing');
          if (!active) return;
          setOutgoing(data.data);
          setError(null);
        }
      } catch {
        if (active) setError('Failed to load collaborator data.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeTab, page, appliedFilters, loadRecommendations]);

  const handleSendRequest = async (receiverId) => {
    setRequestLoading(prev => ({ ...prev, [receiverId]: true }));
    try {
      await api.post(`/matching/requests/${receiverId}`);
      // Remove from recommendations
      setRecommendations(prev => prev.filter(r => r.id !== receiverId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send request');
    } finally {
      setRequestLoading(prev => ({ ...prev, [receiverId]: false }));
    }
  };

  const handleAccept = async (requestId) => {
    setRequestLoading(prev => ({ ...prev, [requestId]: true }));
    try {
      await api.put(`/matching/requests/${requestId}/accept`);
      setIncoming(prev => prev.filter(r => r.id !== requestId));
    } catch {
      alert('Failed to accept request');
    } finally {
      setRequestLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  const handleReject = async (requestId) => {
    setRequestLoading(prev => ({ ...prev, [requestId]: true }));
    try {
      await api.put(`/matching/requests/${requestId}/reject`);
      setIncoming(prev => prev.filter(r => r.id !== requestId));
    } catch {
      alert('Failed to reject request');
    } finally {
      setRequestLoading(prev => ({ ...prev, [requestId]: false }));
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

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="mb-6">
        <p className="font-mono text-xs font-medium text-[var(--color-primary-500)] uppercase tracking-wider mb-1.5">
          Synergy Discovery
        </p>
        <h1 className="text-3xl font-bold text-[var(--color-text-main)] flex items-center gap-3 tracking-tight">
          <Users className="w-7 h-7 text-[var(--color-primary-500)]" />
          Discover Developers
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[var(--color-text-muted)]">Find builders whose skills, topics, and domains complement yours.</p>
      </div>

      <div className="flex gap-4 border-b border-[var(--color-border)] mb-8 overflow-x-auto">
        <button
          onClick={() => { setActiveTab('recommendations'); setPage(1); }}
          className={`px-4 py-3 font-medium whitespace-nowrap transition-colors border-b-2 ${
            activeTab === 'recommendations' ? 'border-[var(--color-primary-600)] text-[var(--color-primary-500)]' : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
          }`}
        >
          Recommended Matches
        </button>
        <button
          onClick={() => { setActiveTab('incoming'); setPage(1); }}
          className={`px-4 py-3 font-medium whitespace-nowrap transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'incoming' ? 'border-[var(--color-primary-600)] text-[var(--color-primary-500)]' : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
          }`}
        >
          Incoming Requests
        </button>
        <button
          onClick={() => { setActiveTab('outgoing'); setPage(1); }}
          className={`px-4 py-3 font-medium whitespace-nowrap transition-colors border-b-2 ${
            activeTab === 'outgoing' ? 'border-[var(--color-primary-600)] text-[var(--color-primary-500)]' : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
          }`}
        >
          Sent Requests
        </button>
      </div>

      {error && (
        <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-4 rounded-xl border border-[var(--color-error)]/30 mb-6 text-sm">
          {error}
        </div>
      )}

      {activeTab === 'recommendations' && (
        <div className="space-y-6">
          {!aiAvailable && (
            <div className="bg-[var(--color-warning-bg)] text-[var(--color-warning)] p-4 rounded-xl border border-[var(--color-warning)]/30 mb-6 text-sm">
              AI explanations are temporarily unavailable. Matching recommendations are still available.
            </div>
          )}
          <form onSubmit={handleFilterSubmit} className="bg-[var(--color-card)] p-4 rounded-xl shadow-sm border border-[var(--color-border)] flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="w-full">
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Skill</label>
                <input
                  type="text"
                  value={filterSkill}
                  onChange={(e) => setFilterSkill(e.target.value)}
                  placeholder="e.g. React"
                  className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
                />
              </div>
              <div className="w-full">
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Interest</label>
                <input
                  type="text"
                  value={filterInterest}
                  onChange={(e) => setFilterInterest(e.target.value)}
                  placeholder="e.g. Open Source"
                  className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
                />
              </div>
              <div className="w-full">
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Topic</label>
                <input
                  type="text"
                  value={filterTopic}
                  onChange={(e) => setFilterTopic(e.target.value)}
                  placeholder="e.g. Backend"
                  className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
                />
              </div>
              <div className="w-full">
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Domain</label>
                <input
                  type="text"
                  value={filterDomain}
                  onChange={(e) => setFilterDomain(e.target.value)}
                  placeholder="e.g. FinTech"
                  className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="bg-[var(--color-card-hover)] text-[var(--color-text-main)] px-6 py-2 rounded-lg font-medium hover:bg-[var(--color-border)] transition-colors flex items-center gap-2">
                <Filter className="w-4 h-4" /> Filter
              </button>
            </div>
          </form>

          {loading ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-6 h-64 animate-pulse flex flex-col sm:flex-row gap-6"
                >
                  <div className="sm:w-2/5 flex flex-col items-center sm:items-start gap-3">
                    <div className="h-20 w-20 rounded-full bg-[var(--color-card-hover)]" />
                    <div className="h-5 w-28 rounded bg-[var(--color-card-hover)]" />
                    <div className="h-3 w-20 rounded bg-[var(--color-card-hover)]" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="h-4 w-24 rounded bg-[var(--color-card-hover)]" />
                    <div className="flex gap-2">
                      <div className="h-6 w-16 rounded bg-[var(--color-card-hover)]" />
                      <div className="h-6 w-16 rounded bg-[var(--color-card-hover)]" />
                    </div>
                    <div className="h-24 w-full rounded-lg bg-[var(--color-card-hover)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : recommendations.length > 0 ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {recommendations.map(rec => {
                const recSkills = rec.skills || rec.profile?.skills || [];
                return (
                <div key={rec.id} className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl flex flex-col sm:flex-row hover:border-[var(--color-primary-500)] transition-colors overflow-hidden group">
                  
                  {/* Left: Avatar & Info */}
                  <div className="flex flex-col items-center sm:items-start text-center sm:text-left p-6 sm:w-2/5 border-b sm:border-b-0 sm:border-r border-[var(--color-border)] bg-[var(--color-sidebar)]/30">
                    <div className="h-20 w-20 rounded-full flex items-center justify-center text-3xl font-bold overflow-hidden bg-[var(--color-sidebar)] text-[var(--color-primary-400)] border border-[var(--color-border)] shadow-sm mb-4 group-hover:scale-105 transition-transform shrink-0">
                      {rec.profile?.profilePicture ? (
                        <img src={rec.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        rec.name.charAt(0)
                      )}
                    </div>
                    <Link to={`/profile/${rec.id}`} className="text-lg font-bold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors block mb-1">
                      {rec.name}
                    </Link>
                    <p className="text-xs text-[var(--color-text-muted)] mb-5 font-medium">{rec.profile?.targetRole || 'Developer'}</p>
                    
                    <div className="w-full mt-auto space-y-2">
                      <button 
                        onClick={() => handleSendRequest(rec.id)}
                        disabled={requestLoading[rec.id]}
                        className="w-full flex items-center justify-center gap-2 bg-[var(--color-primary-600)] text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-500)] transition-colors disabled:opacity-50"
                      >
                        {requestLoading[rec.id] ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                        Collaborate
                      </button>
                      <Link to={`/profile/${rec.id}`} className="w-full flex items-center justify-center bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-main)] py-2.5 rounded-lg text-sm font-medium hover:bg-[var(--color-card-hover)] transition-colors">
                        View Profile
                      </Link>
                    </div>
                  </div>

                  {/* Right: Skills & Why You Match */}
                  <div className="flex-1 p-6 flex flex-col">
                    <div className="flex flex-wrap items-center justify-between mb-4 gap-2">
                      <h4 className="text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider">Top Skills</h4>
                      <span className="bg-[var(--color-success-bg)] text-[var(--color-success)] px-3 py-1 rounded-full text-xs font-bold border border-[var(--color-success)]/30 flex items-center gap-1 shrink-0">
                        <Check className="w-3 h-3" /> {rec.matchScore}% Match
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap gap-2 mb-6">
                      {recSkills.slice(0,6).map((skill, i) => (
                        <span key={i} className="px-2 py-1 bg-[var(--color-sidebar)] text-[var(--color-text-muted)] text-xs font-medium rounded border border-[var(--color-border)]">
                          {skill}
                        </span>
                      ))}
                      {recSkills.length > 6 && (
                        <span className="px-2 py-1 bg-[var(--color-sidebar)] text-[var(--color-text-muted)] text-xs font-medium rounded border border-[var(--color-border)]">
                          +{recSkills.length - 6}
                        </span>
                      )}
                    </div>

                    <div className="mt-auto bg-[var(--color-base)] p-4 rounded-xl relative">
                      <h4 className="text-[10px] font-bold text-[var(--color-primary-500)] uppercase tracking-wider mb-3 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Why You Match
                      </h4>
                      <div className="space-y-4 text-sm text-[var(--color-text-main)]">
                        {rec.matchData && (
                          <>
                            {rec.matchData.sharedSkills?.length > 0 && (
                              <div>
                                <strong className="text-[var(--color-text-main)] block mb-1">Shared Skills</strong>
                                <div className="flex flex-wrap gap-1">
                                  {rec.matchData.sharedSkills.map((s, i) => (
                                    <span key={i} className="px-2 py-0.5 bg-[var(--color-primary-500)]/10 text-[var(--color-primary-400)] text-xs rounded border border-[var(--color-primary-500)]/20">{s}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                            {rec.matchData.sharedTopics?.length > 0 && (
                              <div>
                                <strong className="text-[var(--color-text-main)] block mb-1">Shared Topics</strong>
                                <div className="flex flex-wrap gap-1">
                                  {rec.matchData.sharedTopics.map((s, i) => (
                                    <span key={i} className="px-2 py-0.5 bg-[var(--color-success)]/10 text-[var(--color-success)] text-xs rounded border border-[var(--color-success)]/20">{s}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                            {rec.matchData.sharedDomains?.length > 0 && (
                              <div>
                                <strong className="text-[var(--color-text-main)] block mb-1">Shared Domains</strong>
                                <div className="flex flex-wrap gap-1">
                                  {rec.matchData.sharedDomains.map((s, i) => (
                                    <span key={i} className="px-2 py-0.5 bg-[var(--color-warning)]/10 text-yellow-500 text-xs rounded border border-yellow-500/20">{s}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                        <MatchExplanation userId={rec.id} initialAiAvailable={aiAvailable} />
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20 bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)]">
              <Search className="w-11 h-11 text-[var(--color-text-muted)] mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-[var(--color-text-main)]">No matches found</h3>
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">We couldn't find any developers matching your criteria right now.</p>
            </div>
          )}

          {totalPages > 1 && !loading && (
            <div className="flex justify-center items-center gap-4 mt-8 pt-6">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 border border-[var(--color-border)] rounded-lg disabled:opacity-50 hover:bg-[var(--color-base)] text-sm font-medium"
              >
                Previous
              </button>
              <span className="text-sm font-medium text-[var(--color-text-muted)]">Page {page} of {totalPages}</span>
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 border border-[var(--color-border)] rounded-lg disabled:opacity-50 hover:bg-[var(--color-base)] text-sm font-medium"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'incoming' && (
        <div className="space-y-6">
          {loading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2].map((i) => (
                <div key={i} className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-6 h-24 animate-pulse flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-[var(--color-card-hover)]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-32 rounded bg-[var(--color-card-hover)]" />
                    <div className="h-3 w-24 rounded bg-[var(--color-card-hover)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : incoming.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-6">
              {incoming.map(req => (
                <div key={req.id} className="bg-[var(--color-card)] rounded-xl shadow-sm border border-[var(--color-border)] p-6 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0 overflow-hidden bg-indigo-500/10 text-[var(--color-primary-500)]">
                      {req.sender?.profile?.profilePicture ? (
                        <img src={req.sender.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        req.sender?.name?.charAt(0) || 'U'
                      )}
                    </div>
                    <div>
                      <Link to={`/profile/${req.sender.id}`} className="font-bold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] hover:underline">
                        {req.sender.name}
                      </Link>
                      <p className="text-sm text-[var(--color-text-muted)]">{req.sender.profile?.targetRole || 'Developer'}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleAccept(req.id)}
                      disabled={requestLoading[req.id]}
                      className="p-2 bg-green-500/10 text-green-400 hover:bg-green-500/20 rounded-lg disabled:opacity-50 transition-colors"
                      title="Accept Request"
                    >
                      {requestLoading[req.id] ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                    </button>
                    <button 
                      onClick={() => handleReject(req.id)}
                      disabled={requestLoading[req.id]}
                      className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg disabled:opacity-50 transition-colors"
                      title="Reject Request"
                    >
                      {requestLoading[req.id] ? <Loader2 className="w-5 h-5 animate-spin" /> : <X className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)]">
              <Users className="w-11 h-11 text-[var(--color-text-muted)] mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-[var(--color-text-main)]">No incoming requests</h3>
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">You don't have any pending collaboration requests.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'outgoing' && (
        <div className="space-y-6">
          {loading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2].map((i) => (
                <div key={i} className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-6 h-24 animate-pulse flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-[var(--color-card-hover)]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-32 rounded bg-[var(--color-card-hover)]" />
                    <div className="h-3 w-24 rounded bg-[var(--color-card-hover)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : outgoing.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-6">
              {outgoing.map(req => (
                <div key={req.id} className="bg-[var(--color-card)] rounded-xl shadow-sm border border-[var(--color-border)] p-6 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0 overflow-hidden bg-indigo-500/10 text-[var(--color-primary-500)]">
                      {req.receiver?.profile?.profilePicture ? (
                        <img src={req.receiver.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        req.receiver?.name?.charAt(0) || 'U'
                      )}
                    </div>
                    <div>
                      <Link to={`/profile/${req.receiver.id}`} className="font-bold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] hover:underline">
                        {req.receiver.name}
                      </Link>
                      <p className="text-sm text-[var(--color-text-muted)]">{req.receiver.profile?.targetRole || 'Developer'}</p>
                    </div>
                  </div>
                  <div>
                    <span className={`px-3 py-1 text-xs font-bold rounded-full border ${
                      req.status === 'ACCEPTED' 
                        ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                        : req.status === 'REJECTED'
                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                        : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                    }`}>
                      {req.status ? req.status.charAt(0) + req.status.slice(1).toLowerCase() : 'Pending'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)]">
              <Users className="w-11 h-11 text-[var(--color-text-muted)] mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-[var(--color-text-main)]">No outgoing requests</h3>
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">You haven't sent any collaboration requests yet.</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

export default Collaborators;
