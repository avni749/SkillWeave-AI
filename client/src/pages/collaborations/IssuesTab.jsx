import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../context/SocketContext';
import { Plus, Trash2, Edit2, X, Flag } from 'lucide-react';
import toast from 'react-hot-toast';

export default function IssuesTab({ workspaceId, partner }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL'); 
  const [filterPriority, setFilterPriority] = useState('ALL');

  const { user } = useAuth();
  const { socket } = useSocket();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editIssue, setEditIssue] = useState(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'OPEN',
    priority: 'MEDIUM',
    assigneeId: ''
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get(`/matching/workspace/${workspaceId}/issues`);
        if (active && res.data.success) {
          setIssues(res.data.data);
        }
      } catch {
        if (active) toast.error('Failed to load issues');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [workspaceId]);

  useEffect(() => {
    if (socket) {
      socket.emit('join_workspace', workspaceId);

      const handleIssueCreated = (newIssue) => {
        if (newIssue.workspaceId === workspaceId) {
          setIssues(prev => (prev.some(i => i.id === newIssue.id) ? prev : [newIssue, ...prev]));
        }
      };

      const handleIssueUpdated = (updatedIssue) => {
        if (updatedIssue.workspaceId === workspaceId) {
          setIssues(prev => prev.map(i => i.id === updatedIssue.id ? updatedIssue : i));
        }
      };

      const handleIssueDeleted = ({ id }) => {
        setIssues(prev => prev.filter(i => i.id !== id));
      };

      socket.on('workspace_issue_created', handleIssueCreated);
      socket.on('workspace_issue_updated', handleIssueUpdated);
      socket.on('workspace_issue_deleted', handleIssueDeleted);

      return () => {
        socket.off('workspace_issue_created', handleIssueCreated);
        socket.off('workspace_issue_updated', handleIssueUpdated);
        socket.off('workspace_issue_deleted', handleIssueDeleted);
      };
    }
  }, [socket, workspaceId]);

  const openCreateModal = () => {
    setEditIssue(null);
    setFormData({ title: '', description: '', status: 'OPEN', priority: 'MEDIUM', assigneeId: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (issue) => {
    setEditIssue(issue);
    setFormData({
      title: issue.title,
      description: issue.description || '',
      status: issue.status,
      priority: issue.priority,
      assigneeId: issue.assigneeId || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      toast.error('Title and description are required');
      return;
    }
    
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        priority: formData.priority,
        assigneeId: formData.assigneeId || null
      };

      if (editIssue) {
        const res = await api.put(`/matching/issues/${editIssue.id}`, payload);
        if (res.data.success) {
          setIssues(prev => prev.map(i => i.id === editIssue.id ? res.data.data : i));
          toast.success('Issue updated');
        }
      } else {
        const res = await api.post(`/matching/workspace/${workspaceId}/issues`, payload);
        if (res.data.success) {
          // If socket fires fast, this might duplicate, but we'll prepend it if not already there
          setIssues(prev => {
            const exists = prev.find(i => i.id === res.data.data.id);
            return exists ? prev : [res.data.data, ...prev];
          });
          toast.success('Issue created');
        }
      }
      setIsModalOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save issue');
    }
  };

  const handleDelete = async (issueId) => {
    if (!window.confirm('Are you sure you want to delete this issue?')) return;
    try {
      const res = await api.delete(`/matching/issues/${issueId}`);
      if (res.data.success) {
        setIssues(prev => prev.filter(i => i.id !== issueId));
        toast.success('Issue deleted');
      }
    } catch {
      toast.error('Failed to delete issue');
    }
  };

  const handleStatusChange = async (issueId, newStatus) => {
    try {
      const res = await api.put(`/matching/issues/${issueId}`, { status: newStatus });
      if (res.data.success) {
        setIssues(prev => prev.map(i => i.id === issueId ? res.data.data : i));
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  const filteredIssues = issues.filter(issue => {
    if (filterStatus !== 'ALL' && issue.status !== filterStatus) return false;
    if (filterPriority !== 'ALL' && issue.priority !== filterPriority) return false;
    return true;
  });

  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'HIGH': return 'text-red-500 bg-red-500/10';
      case 'MEDIUM': return 'text-yellow-500 bg-yellow-500/10';
      case 'LOW': return 'text-blue-500 bg-blue-500/10';
      default: return 'text-gray-500 bg-gray-500/10';
    }
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8 space-y-4 animate-pulse">
        <div className="h-7 w-48 rounded bg-[var(--color-card-hover)]" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-[var(--color-base)] border border-[var(--color-border)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-2">Workspace Issues</h2>
          <p className="text-sm text-[var(--color-text-muted)]">Track problems, bugs, and technical tasks.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--color-primary-500)] hover:bg-[var(--color-primary-600)] text-white rounded-lg font-bold text-sm transition-colors shadow-lg"
        >
          <Plus className="w-4 h-4" />
          Create Issue
        </button>
      </div>

      <div className="flex gap-4">
        <select 
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>
        
        <select 
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
        >
          <option value="ALL">All Priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </select>
      </div>

      <div className="space-y-4">
        {filteredIssues.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-[var(--color-border)] rounded-xl">
            <p className="text-[var(--color-text-muted)]">No issues found.</p>
          </div>
        ) : (
          filteredIssues.map(issue => (
            <div key={issue.id} className="bg-[var(--color-sidebar)] border border-[var(--color-border)] rounded-xl p-4 flex flex-col gap-4 items-start transition-colors hover:border-[var(--color-primary-500)]/30">
              
              <div className="flex w-full justify-between items-start">
                <div className="flex items-center gap-2 mb-2">
                  <Flag className="w-4 h-4 text-[var(--color-text-muted)]" />
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${getPriorityColor(issue.priority)}`}>
                    {issue.priority}
                  </span>
                  <select 
                      value={issue.status} 
                      onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                      className={`text-xs font-bold bg-[var(--color-background)] border border-[var(--color-border)] outline-none cursor-pointer px-2 py-1 rounded-md`}
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => openEditModal(issue)} className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors bg-[var(--color-base)] rounded-lg border border-[var(--color-border)]">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(issue.id)} className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-error)] transition-colors bg-[var(--color-base)] rounded-lg border border-[var(--color-border)]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <h4 className={`font-bold text-base mb-1 ${(issue.status === 'RESOLVED' || issue.status === 'CLOSED') ? 'line-through text-[var(--color-text-muted)]' : 'text-[var(--color-text-main)]'}`}>
                  {issue.title}
                </h4>
                {issue.description && (
                  <p className="text-sm text-[var(--color-text-muted)] whitespace-pre-wrap">{issue.description}</p>
                )}
              </div>
              
              <div className="w-full pt-3 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <div>
                   Created by <span className="font-medium text-[var(--color-text-main)]">{issue.creator?.id === user?.id ? 'You' : (issue.creator?.name || 'Unknown')}</span>
                </div>
                {issue.assigneeId && (
                  <div className="flex items-center gap-1 bg-[var(--color-base)] px-2 py-1 rounded-md border border-[var(--color-border)]">
                    Assignee: <span className="text-[var(--color-text-main)] font-medium">{issue.assigneeId === user?.id ? 'You' : (partner?.name || 'Partner')}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--color-card)] w-full max-w-md rounded-2xl border border-[var(--color-border)] shadow-xl overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)]">
              <h3 className="font-bold text-[var(--color-text-main)] text-lg">{editIssue ? 'Edit Issue' : 'Create Issue'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                  placeholder="Issue title"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Description</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)] min-h-[100px]"
                  placeholder="Describe the issue in detail"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={e => setFormData({...formData, priority: e.target.value})}
                    className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Assign To</label>
                  <select
                    value={formData.assigneeId}
                    onChange={e => setFormData({...formData, assigneeId: e.target.value})}
                    className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                  >
                    <option value="">Unassigned</option>
                    {user && <option value={user.id}>You ({user.name})</option>}
                    {partner && <option value={partner.id}>{partner.name}</option>}
                  </select>
                </div>
              </div>
              
              {editIssue && (
                <div>
                  <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value})}
                    className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-lg font-bold text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white rounded-lg font-bold text-sm transition-colors">
                  {editIssue ? 'Save Changes' : 'Create Issue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
