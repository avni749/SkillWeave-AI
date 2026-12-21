import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { GitBranch, GitCommit, GitPullRequest, CircleDot, Users, Star, GitFork, RefreshCw, Unplug, ExternalLink, Activity, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function GitHubTab({ workspaceId, partner }) {
  const [repo, setRepo] = useState(null);
  const [activity, setActivity] = useState(null);
  const [actions, setActions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  
  const [formData, setFormData] = useState({ owner: '', repoName: '' });

  const { user } = useAuth();

  const getStatusIcon = (status, conclusion) => {
    if (status === 'in_progress' || status === 'queued') return <Clock className="w-4 h-4 text-yellow-500" />;
    if (conclusion === 'success') return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    if (conclusion === 'failure' || conclusion === 'timed_out') return <XCircle className="w-4 h-4 text-red-500" />;
    if (conclusion === 'cancelled' || conclusion === 'skipped') return <AlertCircle className="w-4 h-4 text-gray-400" />;
    return <CircleDot className="w-4 h-4 text-[var(--color-text-muted)]" />;
  };

  useEffect(() => {
    fetchConnectedRepo();
  }, [workspaceId]);

  const fetchConnectedRepo = async () => {
    try {
      const res = await api.get(`/matching/workspace/${workspaceId}/github`);
      if (res.data.success && res.data.data) {
        setRepo(res.data.data);
        fetchActivity();
      } else {
        setLoading(false);
      }
    } catch (error) {
      if (error.response?.status !== 404) {
        toast.error('Failed to check repository connection');
      }
      setLoading(false);
    }
  };

  const fetchActivity = async () => {
    setRefreshing(true);
    try {
      const [actRes, actionsRes] = await Promise.all([
        api.get(`/matching/workspace/${workspaceId}/github/activity`),
        api.get(`/matching/workspace/${workspaceId}/github/actions`).catch(() => null)
      ]);
      
      if (actRes.data.success) {
        setActivity(actRes.data.data);
      }
      if (actionsRes?.data?.success) {
        setActions(actionsRes.data.data);
      } else {
        setActions([]);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch GitHub activity');
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!formData.owner.trim() || !formData.repoName.trim()) {
      toast.error('Owner and Repository Name are required');
      return;
    }
    
    setIsConnecting(true);
    try {
      const res = await api.post(`/matching/workspace/${workspaceId}/github`, {
        owner: formData.owner.trim(),
        repoName: formData.repoName.trim()
      });
      if (res.data.success) {
        setRepo(res.data.data);
        toast.success('Repository connected');
        fetchActivity();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to connect repository');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect this repository?')) return;
    try {
      const res = await api.delete(`/matching/workspace/${workspaceId}/github`);
      if (res.data.success) {
        setRepo(null);
        setActivity(null);
        setFormData({ owner: '', repoName: '' });
        toast.success('Repository disconnected');
      }
    } catch (error) {
      toast.error('Failed to disconnect repository');
    }
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8 space-y-5 animate-pulse">
        <div className="h-24 rounded-xl bg-[var(--color-base)] border border-[var(--color-border)]" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-44 rounded-xl bg-[var(--color-base)] border border-[var(--color-border)]" />
          <div className="h-44 rounded-xl bg-[var(--color-base)] border border-[var(--color-border)]" />
        </div>
      </div>
    );
  }

  if (!repo) {
    return (
      <div className="p-4 md:p-8 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-2 flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-[var(--color-primary-500)]" /> GitHub Repository
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">Connect a GitHub repository to track development activity.</p>
        </div>

        <div className="max-w-md bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-6">
          <form onSubmit={handleConnect} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Owner / Organization</label>
              <input
                type="text"
                value={formData.owner}
                onChange={e => setFormData({...formData, owner: e.target.value})}
                className="w-full bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                placeholder="e.g. facebook"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Repository Name</label>
              <input
                type="text"
                value={formData.repoName}
                onChange={e => setFormData({...formData, repoName: e.target.value})}
                className="w-full bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                placeholder="e.g. react"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isConnecting}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] disabled:opacity-50 text-white rounded-lg font-semibold text-sm transition-colors"
            >
              <GitBranch className="w-4 h-4" />
              {isConnecting ? 'Connecting...' : 'Connect Repository'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[var(--color-base)] border border-[var(--color-border)] p-6 rounded-xl">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <GitBranch className="w-7 h-7 text-[var(--color-primary-500)]" />
            <h2 className="text-2xl font-bold text-[var(--color-text-main)]">
              {repo.owner} / {repo.repoName}
            </h2>
          </div>
          {activity?.details?.description && (
            <p className="text-sm text-[var(--color-text-muted)] mb-4">{activity.details.description}</p>
          )}
          
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[var(--color-text-muted)]">
            {activity?.details && (
              <>
                <span className="flex items-center gap-1"><Star className="w-4 h-4 text-yellow-500" /> {activity.details.stargazers_count}</span>
                <span className="flex items-center gap-1"><GitFork className="w-4 h-4" /> {activity.details.forks_count}</span>
                <span className="flex items-center gap-1"><CircleDot className="w-4 h-4 text-green-500" /> {activity.details.open_issues_count}</span>
                <span className="bg-[var(--color-background)] px-2 py-1 rounded border border-[var(--color-border)]">
                  {activity.details.default_branch}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <a
            href={repo.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-4 py-2 bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] border border-[var(--color-border)] text-[var(--color-text-main)] rounded-lg font-semibold text-sm transition-colors"
          >
            <ExternalLink className="w-4 h-4" /> Open
          </a>
          <button
            onClick={fetchActivity}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] border border-[var(--color-border)] text-[var(--color-text-main)] rounded-lg font-semibold text-sm transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={handleDisconnect}
            className="flex items-center justify-center gap-2 px-4 py-2 text-red-500 bg-red-500/10 hover:bg-red-500/20 rounded-lg font-bold text-sm transition-colors"
          >
            <Unplug className="w-4 h-4" /> Disconnect
          </button>
        </div>
      </div>

      {refreshing && !activity ? (
        <div className="text-center py-12 text-[var(--color-text-muted)] animate-pulse">
          Fetching development activity...
        </div>
      ) : activity ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Commits */}
          <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-6">
            <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-4 flex items-center gap-2">
              <GitCommit className="w-5 h-5 text-[var(--color-primary-500)]" /> Recent Commits
            </h3>
            <div className="space-y-4">
              {activity.commits.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No recent commits found.</p>
              ) : (
                activity.commits.map(commit => (
                  <div key={commit.sha} className="flex flex-col border-b border-[var(--color-border)] last:border-0 pb-3 last:pb-0">
                    <a href={commit.html_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors line-clamp-2 mb-1">
                      {commit.message}
                    </a>
                    <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                      <span>{commit.author_name}</span>
                      <div className="flex items-center gap-2">
                        <span>{new Date(commit.date).toLocaleDateString()}</span>
                        <span className="font-mono bg-[var(--color-card)] px-1.5 py-0.5 rounded border border-[var(--color-border)]">{commit.sha}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pull Requests */}
          <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-6">
            <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-4 flex items-center gap-2">
              <GitPullRequest className="w-5 h-5 text-[var(--color-primary-500)]" /> Pull Requests
            </h3>
            <div className="space-y-4">
              {activity.pullRequests.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No recent pull requests found.</p>
              ) : (
                activity.pullRequests.map(pr => (
                  <div key={pr.number} className="flex flex-col border-b border-[var(--color-border)] last:border-0 pb-3 last:pb-0">
                    <div className="flex items-start gap-2 mb-1">
                      <span className={`mt-1.5 w-2 h-2 rounded-full ${pr.merged_at ? 'bg-[var(--color-accent-500)]' : pr.state === 'closed' ? 'bg-[var(--color-error)]' : 'bg-[var(--color-primary-500)]'}`} />
                      <a href={pr.html_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors line-clamp-1">
                        {pr.title}
                      </a>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)] pl-4">
                      <span>#{pr.number}</span>
                      <span>by {pr.author_login}</span>
                      <span className="uppercase font-mono font-bold text-[10px] bg-[var(--color-card)] px-1.5 py-0.5 rounded border border-[var(--color-border)]">
                        {pr.merged_at ? 'MERGED' : pr.state}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* GitHub Issues */}
          <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-6">
            <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-4 flex items-center gap-2">
              <CircleDot className="w-5 h-5 text-[var(--color-primary-500)]" /> GitHub Issues
            </h3>
            <div className="space-y-4">
              {activity.issues.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No recent issues found.</p>
              ) : (
                activity.issues.map(issue => (
                  <div key={issue.number} className="flex flex-col border-b border-[var(--color-border)] last:border-0 pb-3 last:pb-0">
                    <div className="flex items-start gap-2 mb-1">
                      <span className={`mt-1.5 w-2 h-2 rounded-full ${issue.state === 'closed' ? 'bg-[var(--color-accent-500)]' : 'bg-[var(--color-primary-500)]'}`} />
                      <a href={issue.html_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors line-clamp-1">
                        {issue.title}
                      </a>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)] pl-4">
                      <span>#{issue.number}</span>
                      <span>by {issue.author_login}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Contributors */}
          <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-6">
            <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-[var(--color-primary-500)]" /> Contributors
            </h3>
            <div className="flex flex-col gap-3">
              {activity.contributors.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No contributors data available.</p>
              ) : (
                activity.contributors.map(contributor => (
                  <div key={contributor.login} className="flex items-center gap-3 bg-[var(--color-card)] border border-[var(--color-border)] p-2.5 rounded-lg">
                    <img src={contributor.avatar_url} alt={contributor.login} className="w-8 h-8 rounded-full border border-[var(--color-border)]" />
                    <div className="flex-1 min-w-0">
                      <a href={contributor.html_url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] truncate block">
                        {contributor.login}
                      </a>
                    </div>
                    <div className="font-mono text-xs font-semibold text-[var(--color-text-muted)] bg-[var(--color-base)] px-2 py-1 rounded border border-[var(--color-border)]">
                      {contributor.contributions} commits
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      ) : null}

      {/* GitHub Actions */}
      {activity && actions !== null && (
        <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-6 mt-6">
          <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-[var(--color-primary-500)]" /> GitHub Actions
          </h3>
          
          <div className="space-y-4">
            {actions.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">No GitHub Actions runs found.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {/* Latest Run highlighted */}
                <div className="border border-[var(--color-border)] rounded-lg p-4 bg-[var(--color-card)]">
                  <div className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase mb-2">Latest Build</div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        {getStatusIcon(actions[0].status, actions[0].conclusion)}
                        <a href={actions[0].html_url} target="_blank" rel="noopener noreferrer" className="text-base font-bold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors line-clamp-1">
                          {actions[0].name}
                        </a>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)] ml-6">
                        <span><GitBranch className="w-3 h-3 inline mr-1" />{actions[0].head_branch}</span>
                        <span className="font-mono"><GitCommit className="w-3 h-3 inline mr-1" />{actions[0].head_sha}</span>
                        <span>Triggered by: {actions[0].event}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="uppercase font-mono font-bold text-[10px] bg-[var(--color-base)] px-2 py-1 rounded border border-[var(--color-border)] text-[var(--color-text-main)]">
                        {actions[0].status === 'completed' ? actions[0].conclusion : actions[0].status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recent Runs */}
                {actions.length > 1 && (
                  <div className="mt-4">
                    <div className="text-xs font-mono font-bold text-[var(--color-text-muted)] uppercase mb-2">Recent Runs</div>
                    <div className="space-y-2">
                      {actions.slice(1).map(run => (
                        <div key={run.id} className="flex items-center justify-between p-3 border border-[var(--color-border)] rounded-lg bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] transition-colors">
                          <div className="flex items-center gap-3">
                            {getStatusIcon(run.status, run.conclusion)}
                            <div>
                              <a href={run.html_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--color-text-main)] hover:text-[var(--color-primary-500)]">
                                {run.name}
                              </a>
                              <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                {run.head_branch} • {run.event} • {new Date(run.updated_at).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                          <span className="uppercase font-mono font-bold text-[10px] px-1.5 py-0.5 rounded border border-[var(--color-border)] text-[var(--color-text-main)]">
                            {run.status === 'completed' ? run.conclusion : run.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
