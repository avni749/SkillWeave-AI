import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import CreatePost from '../components/feed/CreatePost';
import PostItem from '../components/feed/PostItem';
import { Link } from 'react-router-dom';

const Feed = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState(null);

  const loadFeed = useCallback(async (pageNum = 1) => {
    const { data } = await api.get(`/feed?page=${pageNum}&limit=10`);
    setPosts(data.posts || []);
    setPage(data.page || 1);
    setTotalPages(data.totalPages || 1);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get(`/feed?page=${page}&limit=10`);
        if (!active) return;
        setPosts(data.posts || []);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
      } catch {
        if (active) setError('Failed to load feed');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page]);

  const handlePostCreated = async () => {
    setLoading(true);
    try {
      await loadFeed(1);
    } catch {
      setError('Failed to load feed');
    } finally {
      setLoading(false);
    }
  };

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === updatedPost.id ? { ...p, content: updatedPost.content } : p))
    );
  };

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-6 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--color-primary-500)] uppercase tracking-wider mb-1.5">
            Community Stream
          </p>
          <h1 className="text-3xl font-bold text-[var(--color-text-main)] tracking-tight">
            Developer Feed
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[var(--color-text-muted)]">
            Updates, build logs, and technical notes from your network.
          </p>
        </div>
        <Link
          to="/developers"
          className="inline-flex items-center justify-center bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] px-4 py-2 rounded-lg font-medium transition-colors text-sm self-start sm:self-auto"
        >
          Find Developers
        </Link>
      </div>

      <CreatePost onPostCreated={handlePostCreated} />

      {error && (
        <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-4 rounded-xl border border-[var(--color-error)]/30 mb-6 text-sm">
          {error}
        </div>
      )}

      {loading && posts.length === 0 ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 space-y-4 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[var(--color-card-hover)]" />
                <div className="space-y-2">
                  <div className="h-4 w-32 rounded bg-[var(--color-card-hover)]" />
                  <div className="h-3 w-24 rounded bg-[var(--color-card-hover)]" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-full rounded bg-[var(--color-card-hover)]" />
                <div className="h-3.5 w-5/6 rounded bg-[var(--color-card-hover)]" />
              </div>
            </div>
          ))}
        </div>
      ) : posts.length > 0 ? (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostItem
              key={post.id}
              post={post}
              onPostDeleted={handlePostDeleted}
              onPostUpdated={handlePostUpdated}
            />
          ))}

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-8 pt-6 border-t border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
                className="px-4 py-2 border border-[var(--color-border)] rounded-lg disabled:opacity-50 bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] text-sm font-medium text-[var(--color-text-main)] transition-colors"
              >
                Previous
              </button>
              <span className="font-mono text-xs font-medium text-[var(--color-text-muted)]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages || loading}
                className="px-4 py-2 border border-[var(--color-border)] rounded-lg disabled:opacity-50 bg-[var(--color-card)] hover:bg-[var(--color-card-hover)] text-sm font-medium text-[var(--color-text-main)] transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-16 bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)]">
          <h3 className="text-lg font-semibold text-[var(--color-text-main)]">Your feed is quiet</h3>
          <p className="mt-2 text-sm text-[var(--color-text-muted)] max-w-md mx-auto">
            Follow developers in the directory to see their updates and progress here.
          </p>
          <Link
            to="/developers"
            className="mt-6 inline-block bg-[var(--color-primary-600)] text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-500)] transition-colors"
          >
            Explore Developers
          </Link>
        </div>
      )}
    </div>
  );
};

export default Feed;
