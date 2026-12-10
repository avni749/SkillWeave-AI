import { useState, useEffect } from 'react';
import { Send, Loader2, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Link } from 'react-router-dom';

const CommentSection = ({ postId }) => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);

  const fetchComments = async () => {
    try {
      const { data } = await api.get(`/posts/${postId}/comments`);
      setComments(data.comments || []);
    } catch (err) {
      console.error('Failed to load comments', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const payload = { content };
      if (replyingTo) {
        payload.parentCommentId = replyingTo;
      }
      await api.post(`/posts/${postId}/comments`, payload);
      setContent('');
      setReplyingTo(null);
      fetchComments();
    } catch (err) {
      console.error('Failed to post comment', err);
      toast.error(err.response?.data?.message || 'Failed to post comment');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-4">
        {replyingTo && (
          <div className="flex justify-between items-center text-xs text-[var(--color-primary-500)] bg-[var(--color-primary-500)]/10 px-3 py-1.5 rounded-lg">
            <span>Replying to comment</span>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              className="font-semibold hover:underline"
            >
              Cancel
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={replyingTo ? 'Write a reply...' : 'Write a comment...'}
            className="flex-1 px-3 py-2 bg-[var(--color-card)] text-[var(--color-text-main)] border border-[var(--color-border)] rounded-lg focus:border-[var(--color-primary-500)] text-sm outline-none transition-colors placeholder-[var(--color-text-light)]"
            disabled={posting}
          />
          <button
            type="submit"
            disabled={posting || !content.trim()}
            aria-label="Submit comment"
            className="bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-3 py-2 rounded-lg disabled:opacity-50 transition-colors flex items-center justify-center"
          >
            {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="flex justify-center p-4">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--color-primary-500)]" />
        </div>
      ) : comments.length > 0 ? (
        <div className="space-y-3.5">
          {comments.map((comment) => (
            <div key={comment.id} className="flex gap-3">
              <Link
                to={`/profile/${comment.authorId}`}
                className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center font-bold text-xs mt-0.5 overflow-hidden bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] border border-[var(--color-border)]"
              >
                {comment.author?.profile?.profilePicture ? (
                  <img
                    src={comment.author.profile.profilePicture}
                    alt={comment.author?.name || 'Profile'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  comment.author?.name?.charAt(0) || 'U'
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <div className="bg-[var(--color-card)] rounded-xl p-3 border border-[var(--color-border)]">
                  <div className="flex justify-between items-start mb-1 gap-2">
                    <Link
                      to={`/profile/${comment.authorId}`}
                      className="font-semibold text-sm text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors truncate"
                    >
                      {comment.author?.name}
                    </Link>
                    <span className="font-mono text-[11px] text-[var(--color-text-muted)] shrink-0">
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
                    {comment.content}
                  </p>
                </div>
                <div className="mt-1 ml-2">
                  <button
                    type="button"
                    onClick={() => setReplyingTo(comment.id)}
                    className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <MessageCircle className="w-3 h-3" /> Reply
                  </button>
                </div>

                {comment.replies && comment.replies.length > 0 && (
                  <div className="mt-2.5 space-y-2.5 pl-4 border-l-2 border-[var(--color-border)]">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} className="flex gap-2.5">
                        <Link
                          to={`/profile/${reply.authorId}`}
                          className="h-6 w-6 shrink-0 rounded-full flex items-center justify-center font-bold text-[10px] mt-1 overflow-hidden bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] border border-[var(--color-border)]"
                        >
                          {reply.author?.profile?.profilePicture ? (
                            <img
                              src={reply.author.profile.profilePicture}
                              alt={reply.author?.name || 'Profile'}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            reply.author?.name?.charAt(0) || 'U'
                          )}
                        </Link>
                        <div className="flex-1 bg-[var(--color-card)] rounded-lg p-2.5 border border-[var(--color-border)] min-w-0">
                          <div className="flex justify-between items-start mb-0.5">
                            <Link
                              to={`/profile/${reply.authorId}`}
                              className="font-semibold text-xs text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] transition-colors"
                            >
                              {reply.author?.name}
                            </Link>
                          </div>
                          <p className="text-xs text-[var(--color-text-secondary)] whitespace-pre-wrap">
                            {reply.content}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)] text-center py-2">
          No comments yet. Start the discussion!
        </p>
      )}
    </div>
  );
};

export default CommentSection;
