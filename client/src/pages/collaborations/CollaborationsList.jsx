import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CaretRight,
  Pulse,
  Check,
  X,
  Handshake,
  SpinnerGap,
  ArrowClockwise,
  FolderOpen,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

const VALID_TABS = ['incoming', 'workspaces', 'sent'];

const normalizeStatus = (status) => {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'accepted') return 'accepted';
  if (s === 'rejected' || s === 'declined') return 'rejected';
  if (s === 'withdrawn' || s === 'cancelled') return 'withdrawn';
  return 'pending';
};

const statusLabel = (status) => {
  const norm = normalizeStatus(status);
  if (norm === 'accepted') return 'Accepted';
  if (norm === 'rejected') return 'Declined';
  if (norm === 'withdrawn') return 'Withdrawn';
  return 'Pending';
};

const statusBadgeClass = (status) => {
  const norm = normalizeStatus(status);
  if (norm === 'accepted') {
    return 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-transparent';
  }
  if (norm === 'pending') {
    return 'bg-[var(--color-accent-tint)] text-[var(--color-accent-hover)] border-[var(--color-accent)]/30';
  }
  return 'bg-[var(--color-base)] text-[var(--color-text-muted)] border-[var(--color-border)]';
};

const getProjectTitle = (project) => {
  if (!project) return null;
  if (project.projectTitle?.trim()) return project.projectTitle.trim();
  if (project.content?.trim()) return project.content.trim().slice(0, 60);
  return null;
};

function Avatar({ person, fallback = 'D' }) {
  const picture = person?.profile?.profilePicture;
  const initial = person?.name?.charAt(0)?.toUpperCase() || fallback;
  return (
    <div className="h-11 w-11 rounded-full flex items-center justify-center font-bold bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] shrink-0 overflow-hidden border border-[var(--color-border)]">
      {picture ? (
        <img
          src={picture}
          alt={person?.name || 'Developer'}
          className="w-full h-full object-cover"
        />
      ) : (
        initial
      )}
    </div>
  );
}

export default function CollaborationsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'workspaces';
  const [activeTab, setActiveTab] = useState(
    VALID_TABS.includes(initialTab) ? initialTab : 'workspaces'
  );
  const [workspaces, setWorkspaces] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && VALID_TABS.includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const results = await Promise.allSettled([
        api.get('/collaborations'),
        api.get('/matching/requests/accepted'),
        api.get('/project-collab/requests/incoming'),
        api.get('/matching/requests/incoming'),
        api.get('/project-collab/requests/my'),
        api.get('/matching/requests/outgoing'),
      ]);

      const allFailed = results.every((r) => r.status === 'rejected');
      if (allFailed) {
        setError('Unable to load your collaborations right now. Please try again.');
        return;
      }

      const [roomsRes, acceptedRes, projIncRes, matchIncRes, projSentRes, matchSentRes] = results;

      const roomsRaw =
        roomsRes.status === 'fulfilled' && Array.isArray(roomsRes.value.data)
          ? roomsRes.value.data.map((r) => ({ ...r, id: r.id || r._id, isProjectRoom: true }))
          : [];

      const acceptedRaw =
        acceptedRes.status === 'fulfilled' && Array.isArray(acceptedRes.value.data?.data)
          ? acceptedRes.value.data.data
              .filter((ws) => normalizeStatus(ws.status) === 'accepted')
              .map((ws) => ({ ...ws, id: ws.id || ws._id, isProjectRoom: false }))
          : [];

      const dedupedWorkspaces = [];
      const seenWorkspaceIds = new Set();
      for (const ws of [...roomsRaw, ...acceptedRaw]) {
        if (!ws.id || seenWorkspaceIds.has(ws.id)) continue;
        seenWorkspaceIds.add(ws.id);
        dedupedWorkspaces.push(ws);
      }
      setWorkspaces(dedupedWorkspaces);

      const projInc =
        projIncRes.status === 'fulfilled' && Array.isArray(projIncRes.value.data)
          ? projIncRes.value.data.map((r) => ({
              ...r,
              id: r.id || r._id,
              kind: 'project',
              status: normalizeStatus(r.status),
              sender: r.applicant || null,
              senderUserId: r.applicantId || r.applicant?.id || r.applicant?._id,
              workspaceId: r.roomId || null,
            }))
          : [];

      const matchInc =
        matchIncRes.status === 'fulfilled' && Array.isArray(matchIncRes.value.data?.data)
          ? matchIncRes.value.data.data.map((r) => ({
              ...r,
              id: r.id || r._id,
              kind: 'direct',
              status: normalizeStatus(r.status),
              sender: r.sender || null,
              senderUserId: r.senderId || r.sender?.id || r.sender?._id,
              workspaceId: normalizeStatus(r.status) === 'accepted' ? r.id || r._id : null,
            }))
          : [];

      const mergedIncoming = [...projInc, ...matchInc].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setIncoming(mergedIncoming);

      const projSent =
        projSentRes.status === 'fulfilled' && Array.isArray(projSentRes.value.data)
          ? projSentRes.value.data.map((r) => ({
              ...r,
              id: r.id || r._id,
              kind: 'project',
              status: normalizeStatus(r.status),
              recipient: r.owner || null,
              recipientUserId: r.ownerId || r.owner?.id || r.owner?._id,
              workspaceId: r.roomId || null,
              canWithdraw: normalizeStatus(r.status) === 'pending',
            }))
          : [];

      const matchSent =
        matchSentRes.status === 'fulfilled' && Array.isArray(matchSentRes.value.data?.data)
          ? matchSentRes.value.data.data.map((r) => ({
              ...r,
              id: r.id || r._id,
              kind: 'direct',
              status: normalizeStatus(r.status),
              recipient: r.receiver || null,
              recipientUserId: r.receiverId || r.receiver?.id || r.receiver?._id,
              workspaceId: normalizeStatus(r.status) === 'accepted' ? r.id || r._id : null,
              canWithdraw: false,
            }))
          : [];

      const mergedSent = [...projSent, ...matchSent].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setSent(mergedSent);
    } catch {
      setError('Unable to load your collaborations right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleDecision = async (reqItem, action) => {
    const reqId = reqItem.id;
    if (!reqId || processingId) return;

    setProcessingId(reqId);
    try {
      const endpoint =
        reqItem.kind === 'project'
          ? `/project-collab/requests/${reqId}/${action}`
          : `/matching/requests/${reqId}/${action}`;

      await api.put(endpoint);
      toast.success(
        action === 'accept'
          ? 'Collaboration request accepted. Workspace is ready.'
          : 'Collaboration request declined.'
      );
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} request`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleWithdraw = async (reqId) => {
    if (!reqId || processingId) return;

    setProcessingId(reqId);
    try {
      await api.put(`/project-collab/requests/${reqId}/withdraw`);
      toast.success('Request withdrawn.');
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to withdraw request');
    } finally {
      setProcessingId(null);
    }
  };

  const pendingIncomingCount = incoming.filter((r) => r.status === 'pending').length;

  return (
    <div className="pb-12 space-y-8">
      <PageHeader
        title="Collaborations"
        description="Manage incoming and sent collaboration requests and open your active project workspaces."
        actions={
          <Link
            to="/collaborators"
            className="inline-flex items-center justify-center px-4 py-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Find Collaborators
          </Link>
        }
      />

      <div className="flex border-b border-[var(--color-border)] gap-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => switchTab('incoming')}
          className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'incoming'
              ? 'border-[var(--color-accent)] text-[var(--color-text-main)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
          }`}
        >
          Incoming Requests ({pendingIncomingCount})
        </button>
        <button
          type="button"
          onClick={() => switchTab('workspaces')}
          className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'workspaces'
              ? 'border-[var(--color-accent)] text-[var(--color-text-main)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
          }`}
        >
          Active Collaborations ({workspaces.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab('sent')}
          className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'sent'
              ? 'border-[var(--color-accent)] text-[var(--color-text-main)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
          }`}
        >
          Sent Requests ({sent.length})
        </button>
      </div>

      {error ? (
        <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-10 text-center space-y-4">
          <p className="text-sm text-[var(--color-text-muted)]">{error}</p>
          <button
            type="button"
            onClick={fetchAll}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
          >
            <ArrowClockwise size={16} weight="regular" />
            Retry
          </button>
        </div>
      ) : null}

      {!error && activeTab === 'incoming' && (
        loading ? (
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 h-44 animate-pulse"
              />
            ))}
          </div>
        ) : incoming.length === 0 ? (
          <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-12 text-center">
            <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-2">
              No incoming requests
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              When developers send you a collaboration request or apply to your project posts, they will appear here.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {incoming.map((req) => {
              const isBusy = processingId === req.id;
              const sender = req.sender;
              const senderName = sender?.name || 'Developer';
              const senderRole =
                req.kind === 'project'
                  ? req.preferredRole
                  : sender?.profile?.targetRole || 'Direct Collaboration';
              const projectTitle =
                req.kind === 'project' ? getProjectTitle(req.project) || 'Project Post' : null;

              return (
                <div
                  key={`${req.kind}-${req.id}`}
                  className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {req.senderUserId ? (
                          <Link
                            to={`/profile/${req.senderUserId}`}
                            className="shrink-0 rounded-full hover:ring-2 hover:ring-[var(--color-primary-500)] transition-all"
                            title={`View ${senderName}'s profile`}
                          >
                            <Avatar person={sender} />
                          </Link>
                        ) : (
                          <Avatar person={sender} />
                        )}
                        <div className="min-w-0">
                          {req.senderUserId ? (
                            <Link
                              to={`/profile/${req.senderUserId}`}
                              className="font-bold text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] hover:underline transition-colors text-base block truncate"
                            >
                              {senderName}
                            </Link>
                          ) : (
                            <span className="font-bold text-[var(--color-text-main)] text-base block truncate">
                              {senderName}
                            </span>
                          )}
                          <p className="text-xs text-[var(--color-primary-500)] font-medium truncate">
                            {senderRole}
                            {projectTitle ? ` · ${projectTitle}` : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2.5 py-1 rounded-md border shrink-0 ${statusBadgeClass(
                          req.status
                        )}`}
                      >
                        {statusLabel(req.status)}
                      </span>
                    </div>

                    {req.kind === 'project' ? (
                      <div className="space-y-1.5 text-xs text-[var(--color-text-secondary)]">
                        {req.intro && (
                          <p>
                            <strong className="text-[var(--color-text-muted)]">Intro:</strong>{' '}
                            {req.intro}
                          </p>
                        )}
                        {req.reason && (
                          <p>
                            <strong className="text-[var(--color-text-muted)]">Why:</strong>{' '}
                            {req.reason}
                          </p>
                        )}
                        {req.contribution && (
                          <p>
                            <strong className="text-[var(--color-text-muted)]">Contribution:</strong>{' '}
                            {req.contribution}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Direct 1-to-1 collaboration invitation. Accepting opens a shared workspace with {senderName}.
                      </p>
                    )}

                    {req.skillsSnapshot?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {req.skillsSnapshot.map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded bg-[var(--color-base)] border border-[var(--color-border)] text-[11px] text-[var(--color-text-muted)]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {req.selectedRepos?.length > 0 && (
                      <div className="flex flex-wrap gap-2 text-xs">
                        {req.selectedRepos.map((r) => (
                          <a
                            key={r.name}
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--color-primary-500)] hover:underline"
                          >
                            {r.name}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)] gap-3">
                    <span className="text-[11px] text-[var(--color-text-muted)]">
                      {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : ''}
                    </span>

                    {req.status === 'pending' ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecision(req, 'accept')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                        >
                          {isBusy ? (
                            <SpinnerGap size={14} className="animate-spin" />
                          ) : (
                            <Check size={14} weight="bold" />
                          )}
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecision(req, 'reject')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text-main)] hover:bg-[var(--color-accent-tint)] hover:border-[var(--color-accent)] disabled:opacity-60 text-xs font-semibold transition-colors"
                        >
                          <X size={14} weight="bold" />
                          Decline
                        </button>
                      </div>
                    ) : req.status === 'accepted' && req.workspaceId ? (
                      <Link
                        to={`/collaborations/${req.workspaceId}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary-500)] hover:underline"
                      >
                        Open Workspace <CaretRight size={14} />
                      </Link>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {!error && activeTab === 'sent' && (
        loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 h-20 animate-pulse"
              />
            ))}
          </div>
        ) : sent.length === 0 ? (
          <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-12 text-center">
            <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-2">
              No sent requests
            </h3>
            <p className="text-sm text-[var(--color-text-muted)] mb-5">
              Requests you send from Your Matches or Feed project posts will appear here.
            </p>
            <Link
              to="/collaborators"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
            >
              Browse Matches
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sent.map((req) => {
              const isBusy = processingId === req.id;
              const recipientName = req.recipient?.name || 'Developer';
              const projectTitle =
                req.kind === 'project'
                  ? getProjectTitle(req.project) || 'Project Collaboration'
                  : `Direct collaboration with ${recipientName}`;

              return (
                <div
                  key={`${req.kind}-${req.id}`}
                  className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar person={req.recipient} fallback={recipientName.charAt(0).toUpperCase()} />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[var(--color-text-main)] text-sm truncate">
                        {projectTitle}
                      </h3>
                      <p className="text-xs text-[var(--color-text-muted)] truncate">
                        {req.recipientUserId ? (
                          <>
                            To{' '}
                            <Link
                              to={`/profile/${req.recipientUserId}`}
                              className="text-[var(--color-text-main)] hover:text-[var(--color-primary-500)] hover:underline font-medium"
                            >
                              {recipientName}
                            </Link>
                          </>
                        ) : (
                          <>To {recipientName}</>
                        )}
                        {req.preferredRole ? ` · Role: ${req.preferredRole}` : ''}
                        {req.createdAt
                          ? ` · ${new Date(req.createdAt).toLocaleDateString()}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-[11px] font-medium px-2.5 py-1 rounded-md border ${statusBadgeClass(
                        req.status
                      )}`}
                    >
                      {statusLabel(req.status)}
                    </span>

                    {req.canWithdraw && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleWithdraw(req.id)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text-main)] text-xs font-semibold hover:bg-[var(--color-accent-tint)] hover:border-[var(--color-accent)] disabled:opacity-60 transition-colors"
                      >
                        {isBusy ? 'Withdrawing...' : 'Withdraw'}
                      </button>
                    )}

                    {req.status === 'accepted' && req.workspaceId && (
                      <Link
                        to={`/collaborations/${req.workspaceId}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-xs font-semibold transition-colors"
                      >
                        Open Workspace <CaretRight size={14} />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {!error && activeTab === 'workspaces' && (
        loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-48 bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] animate-pulse"
              />
            ))}
          </div>
        ) : workspaces.length === 0 ? (
          <div className="text-center py-20 bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] px-6">
            <Handshake
              size={48}
              weight="regular"
              className="text-[var(--color-text-muted)] mx-auto mb-4"
            />
            <h3 className="text-xl font-bold text-[var(--color-text-main)] mb-2">
              No active collaborations yet
            </h3>
            <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto mb-6">
              Accept an incoming request or connect with developers in Your Matches to open a shared workspace.
            </p>
            <Link
              to="/collaborators"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Discover Developers
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {workspaces.map((workspace) => {
              const isRoom = Boolean(workspace.isProjectRoom);
              const partner = !isRoom
                ? workspace.senderId === user?.id
                  ? workspace.receiver
                  : workspace.sender
                : null;
              const title = isRoom
                ? workspace.name || 'Project Workspace'
                : partner?.name
                ? `Collaboration with ${partner.name}`
                : 'Collaboration Workspace';
              const memberAvatars = isRoom
                ? (workspace.members || []).map((m) => m.user || m).filter(Boolean)
                : [user, partner].filter(Boolean);
              const memberCount = memberAvatars.length;
              const taskCount = workspace._count?.tasks ?? workspace.tasks?.length ?? 0;

              return (
                <div
                  key={workspace.id}
                  className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] hover:border-[var(--color-primary-500)]/60 transition-colors flex flex-col overflow-hidden"
                >
                  <div className="p-6 border-b border-[var(--color-border)] bg-[var(--color-base)]/40">
                    <div className="flex justify-between items-start gap-3 mb-2">
                      <h3 className="text-lg font-bold text-[var(--color-text-main)] truncate flex items-center gap-2">
                        <FolderOpen size={18} className="text-[var(--color-primary-500)] shrink-0" />
                        <span className="truncate">{title}</span>
                      </h3>
                      <span className="bg-[var(--color-success-bg)] text-[var(--color-success)] text-xs font-medium px-2.5 py-1 rounded-md flex items-center gap-1.5 shrink-0">
                        <Pulse size={12} weight="regular" /> Active
                      </span>
                    </div>
                    <p className="text-[var(--color-text-muted)] text-xs">
                      Created {workspace.createdAt ? new Date(workspace.createdAt).toLocaleDateString() : '—'}
                      {isRoom ? ` · ${taskCount} ${taskCount === 1 ? 'task' : 'tasks'}` : ''}
                    </p>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        {memberAvatars.slice(0, 4).map((member, idx) => (
                          <div
                            key={member?.id || idx}
                            className="w-9 h-9 rounded-full border-2 border-[var(--color-card)] bg-[var(--color-primary-500)]/15 flex items-center justify-center text-xs font-bold text-[var(--color-primary-500)] overflow-hidden"
                          >
                            {member?.profile?.profilePicture ? (
                              <img
                                src={member.profile.profilePicture}
                                alt={member?.name || 'Member'}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              member?.name?.charAt(0)?.toUpperCase() || 'M'
                            )}
                          </div>
                        ))}
                      </div>
                      <span className="text-sm font-medium text-[var(--color-text-muted)]">
                        {memberCount} {memberCount === 1 ? 'member' : 'members'}
                      </span>
                    </div>

                    <Link
                      to={`/collaborations/${workspace.id}`}
                      className="w-full flex items-center justify-center gap-2 bg-[var(--color-base)] border border-[var(--color-border)] text-[var(--color-text-main)] py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-600)] hover:text-white hover:border-[var(--color-primary-600)] transition-colors"
                    >
                      Open Workspace <CaretRight size={16} weight="regular" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
