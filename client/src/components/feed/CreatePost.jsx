import { useState } from 'react';
import api from '../../services/api';
import { Send, Loader2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const CreatePost = ({ onPostCreated }) => {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    setLoading(true);
    setError('');

    try {
      const { data } = await api.post('/posts', { content });
      setContent('');
      if (onPostCreated) onPostCreated(data.post);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] mb-8 overflow-hidden group">
      <form onSubmit={handleSubmit} className="flex flex-col">
        <div className="flex gap-4 p-5">
          <div className="h-10 w-10 flex-shrink-0 rounded-full flex items-center justify-center font-bold text-lg overflow-hidden bg-[var(--color-sidebar)] text-[var(--color-primary-400)] border border-[var(--color-border)] shadow-sm">
            {user?.profile?.profilePicture ? (
              <img src={user.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              user?.name?.charAt(0) || 'U'
            )}
          </div>
          <div className="flex-1 mt-1">
            <textarea
              className="w-full bg-transparent text-white border-none resize-none outline-none placeholder-[var(--color-text-muted)] text-sm focus:ring-0 min-h-[60px]"
              placeholder="What are you working on?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={loading}
            ></textarea>
            {error && <p className="text-[var(--color-error)] text-xs mt-2 font-medium">{error}</p>}
          </div>
        </div>
        <div className="bg-[var(--color-sidebar)]/50 px-5 py-3 border-t border-[var(--color-border)] flex justify-between items-center opacity-70 group-focus-within:opacity-100 transition-opacity">
          <p className="text-[10px] text-[var(--color-text-muted)] font-bold uppercase tracking-wider hidden sm:block">Markdown is supported</p>
          <button
            type="submit"
            disabled={loading || !content.trim()}
            className="bg-[var(--color-primary-600)] text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-[var(--color-primary-500)] transition-colors flex items-center gap-2 disabled:opacity-50 ml-auto border border-[var(--color-border)] shadow-sm"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Publish
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;
