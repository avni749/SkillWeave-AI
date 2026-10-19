import { useState, useEffect } from 'react';
import { Send, Loader2, MessageCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { Link } from 'react-router-dom';

const CommentSection = ({ postId }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);

  useEffect(() => {
    fetchComments();
  }, [postId]);

  const fetchComments = async () => {
    try {
      const { data } = await api.get(`/posts/${postId}/comments`);
      setComments(data.comments);
    } catch (err) {
      console.error('Failed to load comments', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      await api.post(`/posts/${postId}/comments`, { 
        content, 
        parentCommentId: replyingTo 
      });
      setContent('');
      setReplyingTo(null);
      fetchComments();
    } catch (err) {
      console.error('Failed to post comment', err);
    } finally {
      setPosting(false);
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-4">
        {replyingTo && (
          <div className="flex justify-between items-center text-xs text-[var(--color-primary-400)] bg-indigo-500/10 p-2 rounded">
            <span>Replying to comment</span>
            <button type="button" onClick={() => setReplyingTo(null)} className="hover:underline">Cancel</button>
          </div>
        )}
        <div className="flex gap-2">
          <input 
            type="text" 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={replyingTo ? "Write a reply..." : "Write a comment..."} 
            className="flex-1 px-3 py-2 bg-[var(--color-base)] text-white border border-[var(--color-border)] rounded-lg focus:ring-1 focus:ring-[var(--color-primary-500)] focus:border-[var(--color-primary-500)] text-sm outline-none transition-all placeholder-[var(--color-text-muted)]"
            disabled={posting}
          />
          <button 
            type="submit" 
            disabled={posting || !content.trim()}
            className="bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white p-2 rounded-lg disabled:opacity-50 transition-colors flex items-center justify-center"
          >
            {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="flex justify-center p-4"><Loader2 className="w-5 h-5 animate-spin text-[var(--color-primary-500)]" /></div>
      ) : comments.length > 0 ? (
        <div className="space-y-4">
          {comments.map(comment => (
            <div key={comment.id} className="flex gap-3">
              <Link to={`/profile/${comment.authorId}`} className="h-8 w-8 flex-shrink-0 rounded-full flex items-center justify-center font-bold text-xs mt-1 transition-transform hover:scale-110 overflow-hidden bg-indigo-500/10 text-[var(--color-primary-500)]">
                {comment.author?.profile?.profilePicture ? (
                  <img src={comment.author.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  comment.author?.name?.charAt(0) || 'U'
                )}
              </Link>
              <div className="flex-1">
                <div className="bg-[var(--color-base)] rounded-lg p-3 border border-[var(--color-border)]">
                  <div className="flex justify-between items-start mb-1">
                    <Link to={`/profile/${comment.authorId}`} className="font-medium text-sm text-white hover:text-[var(--color-primary-400)] transition-colors">
                      {comment.author?.name}
                    </Link>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-text-main)] whitespace-pre-wrap">{comment.content}</p>
                </div>
                <div className="mt-1 ml-2">
                  <button onClick={() => setReplyingTo(comment.id)} className="text-xs text-[var(--color-text-muted)] hover:text-white font-medium flex items-center gap-1 transition-colors">
                    <MessageCircle className="w-3 h-3" /> Reply
                  </button>
                </div>
                
                {comment.replies && comment.replies.length > 0 && (
                  <div className="mt-3 space-y-3 pl-4 border-l-2 border-[var(--color-border)]">
                    {comment.replies.map(reply => (
                      <div key={reply.id} className="flex gap-3">
                        <Link to={`/profile/${reply.authorId}`} className="h-6 w-6 flex-shrink-0 rounded-full flex items-center justify-center font-bold text-xs mt-1 transition-transform hover:scale-110 overflow-hidden bg-indigo-500/10 text-[var(--color-primary-500)]">
                          {reply.author?.profile?.profilePicture ? (
                            <img src={reply.author.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
                          ) : (
                            reply.author?.name?.charAt(0) || 'U'
                          )}
                        </Link>
                        <div className="flex-1 bg-[var(--color-base)] rounded-lg p-2 border border-[var(--color-border)]">
                          <div className="flex justify-between items-start mb-1">
                            <Link to={`/profile/${reply.authorId}`} className="font-medium text-xs text-white hover:text-[var(--color-primary-400)] transition-colors">
                              {reply.author?.name}
                            </Link>
                          </div>
                          <p className="text-xs text-[var(--color-text-main)] whitespace-pre-wrap">{reply.content}</p>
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
        <p className="text-sm text-[var(--color-text-muted)] text-center py-2">No comments yet. Be the first!</p>
      )}
    </div>
  );
};

export default CommentSection;
