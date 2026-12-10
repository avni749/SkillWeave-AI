import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../context/SocketContext';
import { CheckCircle2, Circle, Clock, Plus, Trash2, Edit2, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function TasksTab({ workspaceId, partner }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL'); // ALL, TODO, IN_PROGRESS, COMPLETED
  const { user } = useAuth();
  const { socket } = useSocket();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'TODO',
    assigneeId: ''
  });

  const loadTasks = useCallback(async () => {
    const { data } = await api.get(`/matching/workspace/${workspaceId}/tasks`);
    setTasks(data.data);
  }, [workspaceId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await loadTasks();
      } catch {
        if (active) toast.error('Failed to load tasks');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadTasks]);

  useEffect(() => {
    if (socket) {
      socket.emit('join_workspace', workspaceId);

      const handleTaskUpdated = (data) => {
        if (data.workspaceId === workspaceId) {
          if (data.action === 'created' && data.task) {
            setTasks(prev => (prev.some(t => t.id === data.task.id) ? prev : [data.task, ...prev]));
          } else if (data.action === 'updated' && data.task) {
            setTasks(prev => prev.map(t => t.id === data.task.id ? data.task : t));
          } else if (data.action === 'deleted') {
            setTasks(prev => prev.filter(t => t.id !== data.taskId));
          }
        }
      };

      socket.on('workspace_task_updated', handleTaskUpdated);

      return () => {
        socket.off('workspace_task_updated', handleTaskUpdated);
      };
    }
  }, [socket, workspaceId]);

  const openCreateModal = () => {
    setEditTask(null);
    setFormData({ title: '', description: '', status: 'TODO', assigneeId: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      status: task.status,
      assigneeId: task.assigneeId || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Title is required');
      return;
    }

    try {
      if (editTask) {
        const { data } = await api.put(`/matching/tasks/${editTask.id}`, formData);
        setTasks(prev => prev.map(t => t.id === data.data.id ? data.data : t));
        socket?.emit('workspace_task_updated', { workspaceId, action: 'updated', task: data.data });
        toast.success('Task updated');
      } else {
        const { data } = await api.post(`/matching/workspace/${workspaceId}/tasks`, formData);
        setTasks(prev => (prev.some(t => t.id === data.data.id) ? prev : [data.data, ...prev]));
        socket?.emit('workspace_task_updated', { workspaceId, action: 'created', task: data.data });
        toast.success('Task created');
      }
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const { data } = await api.put(`/matching/tasks/${taskId}`, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === data.data.id ? data.data : t));
      socket?.emit('workspace_task_updated', { workspaceId, action: 'updated', task: data.data });
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/matching/tasks/${taskId}`);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      socket?.emit('workspace_task_updated', { workspaceId, action: 'deleted', taskId });
      toast.success('Task deleted');
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const filteredTasks = tasks.filter(t => filter === 'ALL' || t.status === filter);

  const stats = {
    total: tasks.length,
    todo: tasks.filter(t => t.status === 'TODO').length,
    inProgress: tasks.filter(t => t.status === 'IN_PROGRESS').length,
    completed: tasks.filter(t => t.status === 'COMPLETED').length
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8 space-y-4 animate-pulse">
        <div className="h-7 w-48 rounded bg-[var(--color-card-hover)]" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-[var(--color-base)] border border-[var(--color-border)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-6">
      
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-2">Workspace Tasks</h2>
          <div className="flex flex-wrap gap-4 text-sm font-medium">
            <span className="text-[var(--color-text-muted)]">Total: <span className="text-[var(--color-text-main)]">{stats.total}</span></span>
            <span className="text-yellow-500">Todo: {stats.todo}</span>
            <span className="text-blue-500">In Progress: {stats.inProgress}</span>
            <span className="text-[var(--color-success)]">Completed: {stats.completed}</span>
          </div>
        </div>
        <button 
          onClick={openCreateModal}
          className="px-4 py-2 bg-[var(--color-primary-500)] hover:bg-[var(--color-primary-600)] text-white rounded-lg font-bold text-sm transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 border-b border-[var(--color-border)] pb-4">
        {['ALL', 'TODO', 'IN_PROGRESS', 'COMPLETED'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              filter === f 
                ? 'bg-[var(--color-primary-600)] text-white' 
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-card-hover)] hover:text-[var(--color-text-main)]'
            }`}
          >
            {f.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-[var(--color-border)] rounded-xl">
            <p className="text-[var(--color-text-muted)]">No tasks found.</p>
          </div>
        ) : (
          filteredTasks.map(task => (
            <div key={task.id} className="bg-[var(--color-sidebar)] border border-[var(--color-border)] rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between transition-colors hover:border-[var(--color-primary-500)]/30">
              
              <div className="flex items-start gap-4 flex-1">
                <button onClick={() => handleStatusChange(task.id, task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED')} className="mt-1">
                  {task.status === 'COMPLETED' ? (
                    <CheckCircle2 className="w-5 h-5 text-[var(--color-success)]" />
                  ) : task.status === 'IN_PROGRESS' ? (
                    <Clock className="w-5 h-5 text-blue-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-[var(--color-text-muted)]" />
                  )}
                </button>
                <div>
                  <h4 className={`font-bold text-sm mb-1 ${task.status === 'COMPLETED' ? 'line-through text-[var(--color-text-muted)]' : 'text-[var(--color-text-main)]'}`}>
                    {task.title}
                  </h4>
                  {task.description && (
                    <p className="text-xs text-[var(--color-text-muted)] mb-2 line-clamp-2">{task.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <select 
                      value={task.status} 
                      onChange={(e) => handleStatusChange(task.id, e.target.value)}
                      className={`bg-transparent font-bold border-none outline-none cursor-pointer ${
                        task.status === 'COMPLETED' ? 'text-[var(--color-success)]' : task.status === 'IN_PROGRESS' ? 'text-blue-500' : 'text-yellow-500'
                      }`}
                    >
                      <option value="TODO" className="bg-[var(--color-card)] text-[var(--color-text-main)]">TODO</option>
                      <option value="IN_PROGRESS" className="bg-[var(--color-card)] text-[var(--color-text-main)]">IN PROGRESS</option>
                      <option value="COMPLETED" className="bg-[var(--color-card)] text-[var(--color-text-main)]">COMPLETED</option>
                    </select>
                    
                    {task.assigneeId && (
                      <span className="text-[var(--color-text-muted)] flex items-center gap-1 bg-[var(--color-base)] px-2 py-0.5 rounded-md border border-[var(--color-border)]">
                        Assignee: <span className="text-[var(--color-text-main)] font-medium">{task.assigneeId === user?.id ? 'You' : (partner?.name || 'Partner')}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end md:self-center">
                <button onClick={() => openEditModal(task)} className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors bg-[var(--color-base)] rounded-lg border border-[var(--color-border)]">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(task.id)} className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-error)] transition-colors bg-[var(--color-base)] rounded-lg border border-[var(--color-border)]">
                  <Trash2 className="w-4 h-4" />
                </button>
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
              <h3 className="font-bold text-[var(--color-text-main)] text-lg">{editTask ? 'Edit Task' : 'Create Task'}</h3>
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
                  placeholder="Task title"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Description</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)] min-h-[80px]"
                  placeholder="Optional description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--color-text-muted)] mb-1 uppercase">Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value})}
                    className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                  >
                    <option value="TODO">TODO</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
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
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-lg font-bold text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white rounded-lg font-bold text-sm transition-colors">
                  {editTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
