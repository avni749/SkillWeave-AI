import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageSquare, Trash, Edit, MoreHorizontal, Check, Loader2, GitCommit } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import CommentSection from './CommentSection';

const PostItem = ({ post, onPostDeleted, onPostUpdated }) => {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post._count?.likes || 0);
  const [showComments, setShowComments] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isOwner = user?.id === post.authorId;

  useEffect(() => {
    const checkLikeStatus = async () => {
      try {
        const { data } = await api.get(`/posts/${post.id}`);
        setLiked(data.isLiked);
      } catch (err) {}
    };
    if (user) checkLikeStatus();
  }, [post.id, user]);

  const handleLike = async () => {
    try {
      if (liked) {
        setLiked(false);
        setLikesCount(prev => prev - 1);
        await api.delete(`/posts/${post.id}/like`);
      } else {
        setLiked(true);
        setLikesCount(prev => prev + 1);
        await api.post(`/posts/${post.id}/like`);
      }
    } catch (err) {
      setLiked(!liked);
      setLikesCount(prev => liked ? prev + 1 : prev - 1);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await api.delete(`/posts/${post.id}`);
      if (onPostDeleted) onPostDeleted(post.id);
    } catch (err) {
      console.error('Failed to delete', err);
    }
  };

  const handleUpdate = async () => {
    if (!editContent.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.put(`/posts/${post.id}`, { content: editContent });
      setIsEditing(false);
      if (onPostUpdated) onPostUpdated(data);
    } catch (err) {
      console.error('Failed to update', err);
    } finally {
      setLoading(false);
      setMenuOpen(false);
    }
  };

  const renderAvatar = (u, size = "w-12 h-12") => (
    <div className={`${size} rounded-full flex items-center justify-center font-bold text-lg overflow-hidden bg-[var(--color-sidebar)] text-[var(--color-primary-400)] shrink-0 border border-[var(--color-border)] shadow-sm`}>
      {u?.profile?.profilePicture ? (
        <img src={u.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
      ) : (
        u?.name?.charAt(0) || 'U'
      )}
    </div>
  );

  return (
    <div className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] mb-6 overflow-hidden">
      <div className="p-5 sm:p-6">
        <div className="flex justify-between items-start mb-4">
          <Link to={`/profile/${post.authorId}`} className="flex items-center gap-3 group">
            {renderAvatar(post.author)}
            <div>
              <h3 className="font-bold text-white group-hover:text-[var(--color-primary-400)] transition-colors">{post.author?.name}</h3>
              <p className="text-xs font-medium text-[var(--color-text-muted)] flex items-center gap-1.5 mt-0.5">
                {post.author?.profile?.targetRole || 'Developer'}
                <span>•</span>
                {new Date(post.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
              </p>
            </div>
          </Link>
          
          {isOwner && (
            <div className="relative">
              <button onClick={() => setMenuOpen(!menuOpen)} className="p-2 text-[var(--color-text-muted)] hover:text-white rounded-lg hover:bg-[var(--color-sidebar)] transition-colors">
                <MoreHorizontal className="w-5 h-5" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-1 w-36 bg-[var(--color-sidebar)] border border-[var(--color-border)] rounded-lg shadow-xl overflow-hidden z-10">
                  <button onClick={() => setIsEditing(!isEditing)} className="w-full text-left px-4 py-2 text-sm text-[var(--color-text-main)] hover:bg-[var(--color-base)] hover:text-white flex items-center gap-2">
                    <Edit className="w-4 h-4" /> Edit
                  </button>
                  <button onClick={handleDelete} className="w-full text-left px-4 py-2 text-sm text-[var(--color-error)] hover:bg-red-500/10 flex items-center gap-2">
                    <Trash className="w-4 h-4" /> Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="mt-4 mb-2 space-y-3">
            <textarea
              className="w-full bg-[var(--color-base)] text-white border border-[var(--color-border)] rounded-lg p-3 text-sm focus:border-[var(--color-primary-500)] focus:outline-none min-h-[100px]"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
            ></textarea>
            <div className="flex justify-end gap-2">
              <button onClick={() => { setIsEditing(false); setEditContent(post.content); setMenuOpen(false); }} className="px-4 py-1.5 text-xs font-bold text-[var(--color-text-muted)] hover:text-white">Cancel</button>
              <button onClick={handleUpdate} disabled={loading} className="px-4 py-1.5 text-xs font-bold bg-[var(--color-primary-600)] text-white rounded-md flex items-center gap-2">
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Save
              </button>
            </div>
          </div>
        ) : (
          <div className="text-sm text-[var(--color-text-main)] whitespace-pre-wrap leading-relaxed mt-2">
            {post.content}
          </div>
        )}
      </div>

      <div className="bg-[var(--color-sidebar)]/30 px-5 py-3 border-t border-[var(--color-border)] flex items-center gap-6">
        <button 
          onClick={handleLike} 
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${liked ? 'text-pink-500' : 'text-[var(--color-text-muted)] hover:text-pink-500'}`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-pink-500' : ''}`} />
          <span>{likesCount}</span>
        </button>
        
        <button 
          onClick={() => setShowComments(!showComments)} 
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${showComments ? 'text-[var(--color-primary-500)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)]'}`}
        >
          <MessageSquare className={`w-4 h-4 ${showComments ? 'fill-[var(--color-primary-500)]' : ''}`} />
          <span>{post._count?.comments || 0}</span>
        </button>
        
        <button className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-muted)] hover:text-white transition-colors ml-auto">
          <GitCommit className="w-4 h-4" />
          <span className="hidden sm:inline">Share</span>
        </button>
      </div>

      {showComments && (
        <div className="border-t border-[var(--color-border)] bg-[var(--color-base)] p-5">
          <CommentSection postId={post.id} />
        </div>
      )}
    </div>
  );
};

export default PostItem;
