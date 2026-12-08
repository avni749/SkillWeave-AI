import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Loader2,
  Target,
  CheckCircle2,
  AlertTriangle,
  Map,
  Briefcase,
  FileText,
  Trash2,
} from 'lucide-react';
import api from '../../services/api';

const AiDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        const { data } = await api.get(`/ai/profile-analysis/${id}`);
        setAnalysis(data.data);
      } catch (err) {
        console.error('Failed to load analysis:', err);
        setError('Analysis not found or access denied');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalysis();
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this analysis?')) return;
    setDeleting(true);
    try {
      await api.delete(`/ai/profile-analysis/${id}`);
      navigate('/ai-analyzer/history');
    } catch (err) {
      console.error('Failed to delete', err);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto pb-12 space-y-6 animate-pulse">
        <div className="flex items-center gap-4 mb-6">
          <Link
            to="/ai-analyzer/history"
            aria-label="Back to history"
            className="p-2 border border-[var(--color-border)] rounded-lg bg-[var(--color-card)] text-[var(--color-text-muted)]"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="space-y-2">
            <div className="h-6 w-56 rounded bg-[var(--color-card-hover)]" />
            <div className="h-3 w-32 rounded bg-[var(--color-card-hover)]" />
          </div>
        </div>
        <div className="h-28 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)]" />
        <div className="grid md:grid-cols-2 gap-6">
          <div className="h-44 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)]" />
          <div className="h-44 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)]" />
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-4 rounded-xl border border-[var(--color-error)]/30 inline-block mb-4 text-sm">
          {error}
        </div>
        <div>
          <Link
            to="/ai-analyzer/history"
            className="text-sm font-medium text-[var(--color-primary-500)] hover:underline"
          >
            Back to History
          </Link>
        </div>
      </div>
    );
  }

  const result = analysis.analysisResult;

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="flex justify-between items-center mb-6 gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            to="/ai-analyzer/history"
            aria-label="Back to history"
            className="p-2 border border-[var(--color-border)] rounded-lg bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-[var(--color-text-main)] flex items-center gap-2 truncate">
              <Target className="w-6 h-6 text-[var(--color-primary-500)] shrink-0" />
              <span className="truncate">{analysis.targetRole}</span>
            </h1>
            <p className="mt-1 font-mono text-xs text-[var(--color-text-muted)]">
              Analyzed on {new Date(analysis.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="p-2 text-[var(--color-error)] hover:bg-[var(--color-error-bg)] rounded-lg border border-transparent hover:border-[var(--color-error)]/30 transition-colors shrink-0"
          title="Delete Analysis"
          aria-label="Delete Analysis"
        >
          {deleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
        </button>
      </div>

      <div className="space-y-6 animate-fade-in">
        <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-primary-500)]/30">
          <p className="font-mono text-xs font-semibold text-[var(--color-primary-500)] uppercase tracking-wider mb-1.5">
            Summary
          </p>
          <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-2">Profile Summary</h2>
          <p className="text-[var(--color-text-secondary)] leading-relaxed">
            {result.profileSummary}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
            <h3 className="text-base font-bold text-[var(--color-success)] flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-5 h-5" /> Key Strengths
            </h3>
            <ul className="space-y-2.5">
              {result.strengths?.map((item, idx) => (
                <li key={idx} className="flex gap-2.5 text-sm text-[var(--color-text-main)] leading-relaxed">
                  <span className="text-[var(--color-success)] font-bold">•</span> {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
            <h3 className="text-base font-bold text-[var(--color-warning)] flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5" /> Skill Gaps to Address
            </h3>
            <ul className="space-y-2.5">
              {result.skillGaps?.map((item, idx) => (
                <li key={idx} className="flex gap-2.5 text-sm text-[var(--color-text-main)] leading-relaxed">
                  <span className="text-[var(--color-warning)] font-bold">•</span> {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
          <h3 className="text-base font-bold text-[var(--color-info)] flex items-center gap-2 mb-5">
            <Map className="w-5 h-5" /> Learning Roadmap
          </h3>
          <div className="space-y-1 text-sm text-[var(--color-text-main)]">
            {result.learningRoadmap?.map((step, idx) => (
              <div key={idx} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-6 h-6 rounded-full bg-[var(--color-info-bg)] text-[var(--color-info)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </div>
                  {idx < result.learningRoadmap.length - 1 && (
                    <div className="w-px h-full bg-[var(--color-border)] my-1" />
                  )}
                </div>
                <div className="pt-0.5 pb-4 leading-relaxed">{step}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
            <h3 className="text-base font-bold text-[var(--color-primary-500)] flex items-center gap-2 mb-4">
              <Briefcase className="w-5 h-5" /> Project Recommendations
            </h3>
            <ul className="space-y-3">
              {result.projectRecommendations?.map((proj, idx) => (
                <li
                  key={idx}
                  className="text-sm text-[var(--color-text-main)] bg-[var(--color-base)] p-3.5 rounded-xl border border-[var(--color-border)] leading-relaxed"
                >
                  {proj}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
            <h3 className="text-base font-bold text-[var(--color-text-main)] flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-[var(--color-primary-500)]" /> Suggested Professional Bio
            </h3>
            <div className="space-y-4">
              {result.bioSuggestions?.map((bio, idx) => (
                <div
                  key={idx}
                  className="text-sm text-[var(--color-text-secondary)] italic border-l-2 border-[var(--color-primary-500)] pl-4 py-1 leading-relaxed"
                >
                  "{bio}"
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiDetail;
