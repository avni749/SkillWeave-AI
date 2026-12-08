import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { History, ArrowLeft, Sparkles, ChevronRight, Target } from 'lucide-react';
import api from '../../services/api';

const AiHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const { data } = await api.get('/ai/profile-analysis/history');
        setHistory(data.data || []);
      } catch (err) {
        setError('Failed to load analysis history');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <div className="flex items-center gap-4 mb-6">
        <Link
          to="/ai-analyzer"
          aria-label="Back to AI Analyzer"
          className="p-2 border border-[var(--color-border)] rounded-lg bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-main)] flex items-center gap-3 tracking-tight">
            <History className="w-7 h-7 text-[var(--color-primary-500)]" />
            Analysis History
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Review past profile diagnostics and track your career progression.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-[var(--color-card)] p-5 rounded-xl border border-[var(--color-border)] animate-pulse flex justify-between items-center"
            >
              <div className="space-y-2">
                <div className="h-4 w-48 rounded bg-[var(--color-card-hover)]" />
                <div className="h-3 w-32 rounded bg-[var(--color-card-hover)]" />
              </div>
              <div className="h-5 w-5 rounded bg-[var(--color-card-hover)]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-4 rounded-xl border border-[var(--color-error)]/30 text-sm">
          {error}
        </div>
      ) : history.length === 0 ? (
        <div className="text-center py-16 bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl">
          <Sparkles className="w-11 h-11 text-[var(--color-text-muted)] mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-[var(--color-text-main)]">No History Found</h3>
          <p className="mt-1.5 text-sm text-[var(--color-text-muted)] mb-6">
            You haven't run any AI profile analyses yet.
          </p>
          <Link
            to="/ai-analyzer"
            className="inline-block bg-[var(--color-primary-600)] text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-500)] transition-colors"
          >
            Run Analysis
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <Link
              key={item.id}
              to={`/ai-analyzer/${item.id}`}
              className="block bg-[var(--color-card)] p-5 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary-500)]/60 hover:bg-[var(--color-card-hover)]/40 transition-colors"
            >
              <div className="flex justify-between items-center gap-4">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-[var(--color-text-main)] flex items-center gap-2 mb-1 truncate">
                    <Target className="w-4.5 h-4.5 text-[var(--color-primary-500)] shrink-0" />
                    <span className="truncate">Target: {item.targetRole}</span>
                  </h3>
                  <p className="font-mono text-xs text-[var(--color-text-muted)]">
                    {new Date(item.createdAt).toLocaleDateString()} at{' '}
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-[var(--color-text-muted)] shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default AiHistory;
