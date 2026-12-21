import { useState } from 'react';
import api from '../../services/api';
import { Send, Loader2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const CreatePost = ({ onPostCreated }) => {
  const [content, setContent] = useState('');
  const [isProject, setIsProject] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    setLoading(true);
    setError('');

    try {
      const { data } = await api.post('/posts', {
        content,
        postType: isProject ? 'project' : 'general',
        projectTitle: isProject ? projectTitle.trim() : undefined,
      });
      setContent('');
      setProjectTitle('');
      setIsProject(false);
      if (onPostCreated) onPostCreated(data.post);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] mb-6 overflow-hidden group">
      <form onSubmit={handleSubmit} className="flex flex-col">
        <div className="flex gap-3.5 p-5">
          <div className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center font-bold text-base overflow-hidden bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] border border-[var(--color-accent)]/60 ring-2 ring-[var(--color-accent)]/20">
            {user?.profile?.profilePicture ? (
              <img
                src={user.profile.profilePicture}
                alt={user?.name || 'Profile'}
                className="h-full w-full object-cover"
              />
            ) : (
              user?.name?.charAt(0) || 'U'
            )}
          </div>
          <div className="flex-1 mt-0.5">
            {isProject && (
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="Project title (optional, e.g., AI Code Reviewer)"
                maxLength={120}
                className="w-full mb-2.5 px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-base)] text-[var(--color-text-main)] text-xs"
              />
            )}
            <textarea
              className="w-full bg-transparent text-[var(--color-text-main)] border-none resize-none outline-none placeholder-[var(--color-text-light)] text-sm focus:ring-0 min-h-[68px]"
              placeholder="Share what you're building, learning, or shipping..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={loading}
            />
            {error && (
              <p className="text-[var(--color-error)] text-xs mt-2 font-medium">{error}</p>
            )}
          </div>
        </div>
        <div className="bg-[var(--color-base)]/60 px-5 py-3 border-t border-[var(--color-border)] flex justify-between items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--color-text-muted)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isProject}
              onChange={(e) => setIsProject(e.target.checked)}
              className="rounded border-[var(--color-border)] accent-[var(--color-primary-500)]"
            />
            <span>Project post</span>
          </label>
          <button
            type="submit"
            disabled={loading || !content.trim()}
            className="bg-[var(--color-primary-600)] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-500)] transition-colors flex items-center gap-2 disabled:opacity-50 ml-auto"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Publish
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;
