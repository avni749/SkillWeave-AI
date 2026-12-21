import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  ChatsCircle,
  Trash,
  PencilSimple,
  DotsThree,
  Check,
  SpinnerGap,
  GitCommit,
} from '@phosphor-icons/react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import CommentSection from './CommentSection';
import CollaborateRequestModal from './CollaborateRequestModal';

const PostItem = ({ post, onPostDeleted, onPostUpdated }) => {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post._count?.likes || 0);
  const [showComments, setShowComments] = useState(false);
  const [showCollabModal, setShowCollabModal] = useState(false);
  const [collabStatus, setCollabStatus] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const contentRef = useRef(null);

  const isOwner = user?.id === post.authorId;

  useEffect(() => {
    const el = contentRef.current;
    if (!el || isEditing || expanded) return;
    setIsTruncated(el.scrollHeight > el.clientHeight + 2);
  }, [post.content, isEditing, expanded]);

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
        setLikesCount((prev) => prev - 1);
        await api.delete(`/posts/${post.id}/like`);
      } else {
        setLiked(true);
        setLikesCount((prev) => prev + 1);
        await api.post(`/posts/${post.id}/like`);
      }
    } catch (err) {
      setLiked(!liked);
      setLikesCount((prev) => (liked ? prev + 1 : prev - 1));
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

  const renderAvatar = (u, size = 'w-11 h-11') => (
    <div
      className={`${size} rounded-full flex items-center justify-center font-bold text-base overflow-hidden bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] shrink-0 border border-[var(--color-border)]`}
    >
      {u?.profile?.profilePicture ? (
        <img
          src={u.profile.profilePicture}
          alt={u?.name || 'Profile'}
          className="h-full w-full object-cover"
        />
      ) : (
        u?.name?.charAt(0) || 'U'
      )}
    </div>
  );

  return (
    <article className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition-colors overflow-hidden">
      <div className="p-5 sm:p-6">
        <div className="flex justify-between items-start mb-4">
          <Link to={`/profile/${post.authorId}`} className="flex items-center gap-3 group">
            {renderAvatar(post.author)}
            <div>
              <h3 className="font-bold text-[var(--color-text-main)] group-hover:text-[var(--color-primary-500)] transition-colors">
                {post.author?.name}
              </h3>
              <p className="text-xs font-medium text-[var(--color-text-muted)] flex items-center gap-1.5 mt-0.5">
                <span>{post.author?.profile?.targetRole || 'Developer'}</span>
                <span>·</span>
                <span className="font-mono">
                  {new Date(post.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </p>
            </div>
          </Link>

          {isOwner && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Post options"
                className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
              >
                <DotsThree size={20} weight="bold" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-1 w-36 bg-[var(--color-card)] border border-[var(--color-border-strong)] rounded-lg shadow-lg overflow-hidden z-10">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(!isEditing);
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] flex items-center gap-2"
                  >
                    <PencilSimple size={15} weight="regular" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="w-full text-left px-4 py-2 text-sm text-[var(--color-error)] hover:bg-[var(--color-error-bg)] flex items-center gap-2"
                  >
                    <Trash size={15} weight="regular" /> Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {post.postType === 'project' && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--color-border)]">
            <span className="text-sm sm:text-base font-semibold text-[var(--color-text-main)]">
              {post.projectTitle?.trim() || 'Untitled Project'}
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--color-success-bg)] text-[var(--color-success)]">
              {post.projectStatus === 'completed' ? 'Completed' : 'Open Project'}
            </span>
          </div>
        )}

        {isEditing ? (
          <div className="mt-4 mb-2 space-y-3">
            <textarea
              className="w-full bg-[var(--color-input-bg)] text-[var(--color-text-main)] border border-[var(--color-border-strong)] rounded-lg p-3 text-sm focus:border-[var(--color-primary-500)] focus:outline-none min-h-[100px]"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditContent(post.content);
                  setMenuOpen(false);
                }}
                className="px-4 py-1.5 text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdate}
                disabled={loading}
                className="px-4 py-1.5 text-xs font-semibold bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white rounded-md flex items-center gap-1.5"
              >
                {loading ? <SpinnerGap size={12} className="animate-spin" /> : <Check size={12} weight="regular" />}
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-2">
            <p
              ref={contentRef}
              className={`text-sm sm:text-[15px] text-[var(--color-text-secondary)] whitespace-pre-wrap leading-relaxed ${
                expanded ? '' : 'line-clamp-3'
              }`}
            >
              {post.content}
            </p>
            {(isTruncated || expanded) && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="mt-1.5 text-xs font-semibold text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)] transition-colors"
              >
                {expanded ? 'Show less' : 'Read more'}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="bg-[var(--color-base)]/40 px-5 py-3 border-t border-[var(--color-border)] flex items-center gap-6">
        <button
          type="button"
          onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
            liked
              ? 'text-[var(--color-accent)]'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-accent)]'
          }`}
        >
          <Heart size={16} weight={liked ? 'fill' : 'regular'} />
          <span className="font-mono text-xs">{likesCount}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments(!showComments)}
          className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
            showComments
              ? 'text-[var(--color-primary-500)]'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)]'
          }`}
        >
          <ChatsCircle size={16} weight={showComments ? 'fill' : 'regular'} />
          <span className="font-mono text-xs">{post._count?.comments || 0}</span>
        </button>

        {post.postType === 'project' && !isOwner && post.projectStatus !== 'completed' && (
          <button
            type="button"
            disabled={collabStatus === 'pending' || collabStatus === 'accepted'}
            onClick={() => setShowCollabModal(true)}
            className={`px-3 py-1 rounded-md text-xs font-semibold border transition-colors ${
              collabStatus === 'pending' || collabStatus === 'accepted'
                ? 'border-[var(--color-border)] text-[var(--color-text-muted)] cursor-not-allowed'
                : collabStatus === 'rejected'
                ? 'border-[var(--color-accent)] text-[var(--color-accent-hover)] hover:bg-[var(--color-accent-tint)]'
                : 'border-[var(--color-primary-500)] text-[var(--color-primary-500)] hover:bg-[var(--color-primary-500)]/10'
            }`}
          >
            {collabStatus === 'pending'
              ? 'Request Pending'
              : collabStatus === 'accepted'
              ? 'Collaborating'
              : collabStatus === 'rejected'
              ? 'Rejected'
              : 'Collaborate'}
          </button>
        )}

        <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-light)] ml-auto">
          <GitCommit size={16} weight="regular" />
          <span className="hidden sm:inline font-mono">
            {post.postType === 'project' ? (post.projectStatus === 'completed' ? 'Completed' : 'Project') : 'Update'}
          </span>
        </span>
      </div>

      {showComments && (
        <div className="border-t border-[var(--color-border)] bg-[var(--color-base)]/40 p-5">
          <CommentSection postId={post.id} />
        </div>
      )}

      <CollaborateRequestModal
        post={post}
        isOpen={showCollabModal}
        onClose={() => setShowCollabModal(false)}
        onSubmitted={() => setCollabStatus('pending')}
      />
    </article>
  );
};

export default PostItem;
