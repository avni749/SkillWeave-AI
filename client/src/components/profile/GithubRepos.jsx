import { useState, useEffect } from 'react';
import api from '../../services/api';
import { GitBranch, Star, GitFork, ExternalLink } from 'lucide-react';

const GithubRepos = ({ username }) => {
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!username) return;

    const fetchRepos = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/github/${username}/repos`);
        setRepos((data.data || []).slice(0, 5));
      } catch (err) {
        setError('Failed to load GitHub repositories.');
      } finally {
        setLoading(false);
      }
    };

    fetchRepos();
  }, [username]);

  if (!username) return null;

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl p-4 bg-[var(--color-base)] space-y-2.5">
            <div className="h-4 w-40 rounded bg-[var(--color-card-hover)]" />
            <div className="h-3 w-4/5 rounded bg-[var(--color-card-hover)]" />
            <div className="h-3 w-28 rounded bg-[var(--color-card-hover)]" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-[var(--color-error)] p-4 bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 rounded-lg text-sm">
        {error}
      </div>
    );
  }

  if (repos.length === 0) {
    return (
      <div className="text-[var(--color-text-muted)] p-4 text-sm">
        No public repositories found.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {repos.map((repo) => (
        <div
          key={repo.id}
          className="border border-[var(--color-border)] rounded-xl p-4 hover:border-[var(--color-primary-500)]/60 transition-colors bg-[var(--color-base)]"
        >
          <div className="flex justify-between items-start gap-3">
            <div className="min-w-0">
              <a
                href={repo.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-base font-semibold text-[var(--color-primary-500)] hover:underline inline-flex items-center gap-2"
              >
                <GitBranch className="w-4 h-4 shrink-0" />
                <span className="truncate">{repo.name}</span>
              </a>
              <p className="mt-1 text-sm text-[var(--color-text-muted)] line-clamp-2">
                {repo.description || 'No description provided.'}
              </p>
            </div>
            <a
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${repo.name} on GitHub`}
              className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] shrink-0 p-1"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
          <div className="mt-3.5 flex items-center gap-4 font-mono text-xs text-[var(--color-text-muted)]">
            {repo.language && (
              <span className="flex items-center gap-1.5 font-medium text-[var(--color-text-secondary)]">
                <span className="w-2 h-2 rounded-full bg-[var(--color-primary-500)]" />
                {repo.language}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5" /> {repo.stargazers_count}
            </span>
            <span className="flex items-center gap-1">
              <GitFork className="w-3.5 h-3.5" /> {repo.forks_count}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default GithubRepos;
