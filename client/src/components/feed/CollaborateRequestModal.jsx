import { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

const ROLES = ['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'UI/UX Designer', 'DevOps / QA'];

const CollaborateRequestModal = ({ post, isOpen, onClose, onSubmitted }) => {
  const { user } = useAuth();
  const [step, setStep] = useState('form');
  const [preferredRole, setPreferredRole] = useState(ROLES[0]);
  const [intro, setIntro] = useState('');
  const [reason, setReason] = useState('');
  const [contribution, setContribution] = useState('');
  const [repos, setRepos] = useState([]);
  const [selectedRepos, setSelectedRepos] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setStep('form');
    if (user?.profile?.githubUsername) {
      api
        .get(`/github/repos/${user.profile.githubUsername}`)
        .then((res) => setRepos(Array.isArray(res.data) ? res.data.slice(0, 6) : []))
        .catch(() => setRepos([]));
    }
  }, [isOpen, user?.profile?.githubUsername]);

  if (!isOpen) return null;

  const toggleRepo = (repo) => {
    setSelectedRepos((prev) =>
      prev.some((r) => r.name === repo.name)
        ? prev.filter((r) => r.name !== repo.name)
        : [...prev, { name: repo.name, url: repo.html_url || repo.url, description: repo.description, language: repo.language }]
    );
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/project-collab/requests', {
        projectId: post.id,
        preferredRole,
        intro,
        reason,
        contribution,
        selectedRepos,
      });
      toast.success('Collaboration request sent!');
      onSubmitted?.(data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="collab-modal-title">
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[var(--color-primary-500)]" />
            <h2 id="collab-modal-title" className="text-lg font-bold text-[var(--color-text-main)]">
              Collaborate on {post.projectTitle || 'Project'}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'form' ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">Preferred Role</label>
              <select
                value={preferredRole}
                onChange={(e) => setPreferredRole(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-base)] text-[var(--color-text-main)] text-sm"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">Brief Introduction</label>
              <textarea
                rows={2}
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                placeholder="Tell the project owner about your background..."
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-base)] text-[var(--color-text-main)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">Why I Want to Collaborate</label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="What excites you about this project?"
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-base)] text-[var(--color-text-main)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">How I Can Contribute</label>
              <textarea
                rows={2}
                value={contribution}
                onChange={(e) => setContribution(e.target.value)}
                placeholder="Specific modules, features, or skills you can bring..."
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-base)] text-[var(--color-text-main)] text-sm"
              />
            </div>
            {repos.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5">Attach GitHub Repositories (Optional)</label>
                <div className="flex flex-wrap gap-2">
                  {repos.map((repo) => {
                    const active = selectedRepos.some((r) => r.name === repo.name);
                    return (
                      <button
                        key={repo.name}
                        type="button"
                        onClick={() => toggleRepo(repo)}
                        className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                          active
                            ? 'bg-[var(--color-accent-tint)] border-[var(--color-accent)] text-[var(--color-accent-hover)]'
                            : 'bg-[var(--color-base)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                        }`}
                      >
                        {repo.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[var(--color-border)] text-sm text-[var(--color-text-muted)]">
                Cancel
              </button>
              <button
                type="button"
                disabled={!intro.trim() || !reason.trim() || !contribution.trim()}
                onClick={() => setStep('review')}
                className="px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold disabled:opacity-50"
              >
                Review Request
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-4 space-y-2">
              <p><span className="text-[var(--color-text-muted)]">Role:</span> <strong className="text-[var(--color-text-main)]">{preferredRole}</strong></p>
              <p><span className="text-[var(--color-text-muted)]">Intro:</span> {intro}</p>
              <p><span className="text-[var(--color-text-muted)]">Why:</span> {reason}</p>
              <p><span className="text-[var(--color-text-muted)]">Contribution:</span> {contribution}</p>
              {selectedRepos.length > 0 && (
                <p><span className="text-[var(--color-text-muted)]">Repos:</span> {selectedRepos.map((r) => r.name).join(', ')}</p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStep('form')} className="px-4 py-2 rounded-lg border border-[var(--color-border)] text-sm text-[var(--color-text-muted)]">
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Submit Request
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollaborateRequestModal;
