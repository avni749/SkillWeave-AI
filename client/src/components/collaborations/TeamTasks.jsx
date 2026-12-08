import { useState, useEffect } from 'react';
import { Plus, CheckCircle, Circle, Clock, MoreHorizontal, User as UserIcon } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../hooks/useAuth';

export default function TeamTasks({ roomId, members }) {
  const [tasks, setTasks] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const { socket } = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    fetchTasks();
    if (socket) {
      const handleTaskUpdate = (data) => {
        if (data.roomId === roomId) {
          fetchTasks(); 
        }
      };
      socket.on('team_task_updated', handleTaskUpdate);
      return () => socket.off('team_task_updated', handleTaskUpdate);
    }
  }, [roomId, socket]);

  const fetchTasks = async () => {
    try {
      const { data } = await api.get(`/collaborations/${roomId}/tasks`);
      setTasks(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const { data } = await api.post(`/collaborations/${roomId}/tasks`, { title, description, assigneeId: assigneeId || null });
      setTasks([data, ...tasks]);
      setShowCreate(false);
      setTitle('');
      setDescription('');
      setAssigneeId('');
      if (socket) socket.emit('team_task_updated', { roomId, task: data, action: 'create' });
    } catch (err) {}
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      const { data } = await api.put(`/collaborations/${roomId}/tasks/${taskId}/status`, { status });
      setTasks(tasks.map(t => t.id === taskId ? data : t));
      if (socket) socket.emit('team_task_updated', { roomId, task: data, action: 'status' });
    } catch (err) {}
  };

  const StatusIcon = ({ status }) => {
    if (status === 'COMPLETED') return <CheckCircle className="w-4 h-4 text-[var(--color-success)]" />;
    if (status === 'IN_PROGRESS') return <Clock className="w-4 h-4 text-yellow-500" />;
    return <Circle className="w-4 h-4 text-[var(--color-text-muted)]" />;
  };

  const renderTaskCard = (task) => (
    <div key={task.id} className="bg-[var(--color-card)] p-4 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary-500)] hover:shadow-md transition-all duration-200 group flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <h4 className={`text-sm font-bold ${task.status === 'COMPLETED' ? 'line-through text-[var(--color-text-muted)]' : 'text-[var(--color-text-main)]'}`}>
          {task.title}
        </h4>
        <button className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>
      
      {task.description && (
        <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">{task.description}</p>
      )}
      
      <div className="mt-auto flex items-center justify-between pt-2 border-t border-[var(--color-border)]/50">
        <div className="flex items-center gap-2">
          {task.assignee ? (
            <div className="flex items-center gap-1.5" title={`Assigned to ${task.assignee.name}`}>
              {task.assignee.profile?.profilePicture ? (
                <img src={task.assignee.profile.profilePicture} alt="" className="w-5 h-5 rounded-full object-cover border border-[var(--color-border)]" />
              ) : (
                <div className="w-5 h-5 bg-[var(--color-primary-500)]/15 rounded-full flex items-center justify-center text-[10px] text-[var(--color-primary-500)] border border-[var(--color-border)] font-bold">
                  {task.assignee.name.charAt(0)}
                </div>
              )}
            </div>
          ) : (
            <div className="w-5 h-5 rounded-full bg-[var(--color-base)] border border-dashed border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)]" title="Unassigned">
              <UserIcon className="w-3 h-3" />
            </div>
          )}
          <span className="text-[10px] text-[var(--color-text-muted)]">
            {new Date(task.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        </div>

        <select 
          value={task.status}
          onChange={(e) => handleStatusChange(task.id, e.target.value)}
          className="text-[10px] font-bold bg-[var(--color-sidebar)] border border-[var(--color-border)] rounded px-1.5 py-1 text-[var(--color-text-muted)] uppercase tracking-wider focus:outline-none focus:border-[var(--color-primary-500)] cursor-pointer"
        >
          <option value="TODO">Todo</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Done</option>
        </select>
      </div>
    </div>
  );

  const todoTasks = tasks.filter(t => t.status === 'TODO');
  const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS');
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-[var(--color-card)] p-4 rounded-xl border border-[var(--color-border)]">
        <div>
          <h3 className="text-lg font-bold text-[var(--color-text-main)] tracking-tight">Project Tasks</h3>
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5">Manage and track your team's work</p>
        </div>
        <button 
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-sm font-bold text-white rounded-lg transition-colors border border-[var(--color-border)]"
        >
          <Plus className="w-4 h-4" /> New Task
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-[var(--color-card)] p-5 rounded-xl border border-[var(--color-border)] space-y-4 shadow-md animate-fade-in-up">
          <div className="flex justify-between items-center mb-2">
            <h4 className="text-sm font-bold text-[var(--color-text-main)] uppercase tracking-wider">Create Task</h4>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[var(--color-text-muted)] mb-1 uppercase tracking-wider">Title</label>
            <input 
              type="text" 
              placeholder="What needs to be done?" 
              required
              value={title} onChange={e => setTitle(e.target.value)}
              className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-main)] focus:border-[var(--color-primary-500)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[var(--color-text-muted)] mb-1 uppercase tracking-wider">Description</label>
            <textarea 
              placeholder="Add details..." 
              value={description} onChange={e => setDescription(e.target.value)}
              className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-main)] focus:border-[var(--color-primary-500)] focus:outline-none min-h-[80px]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[var(--color-text-muted)] mb-1 uppercase tracking-wider">Assign To</label>
            <select 
              value={assigneeId} onChange={e => setAssigneeId(e.target.value)}
              className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-main)] focus:border-[var(--color-primary-500)] focus:outline-none"
            >
              <option value="">Unassigned</option>
              {members.map(m => (
                <option key={m.userId} value={m.userId}>{m.user.name}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-xs font-bold text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-bold bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white rounded-lg transition-colors">Create Task</button>
          </div>
        </form>
      )}

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        
        {/* TODO Column */}
        <div className="bg-[var(--color-sidebar)]/30 rounded-xl p-4 border border-[var(--color-border)]/50 min-h-[400px]">
          <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider flex items-center gap-2">
              <Circle className="w-3.5 h-3.5" /> Todo
            </h3>
            <span className="bg-[var(--color-card)] text-[var(--color-text-muted)] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--color-border)]">{todoTasks.length}</span>
          </div>
          <div className="space-y-3">
            {todoTasks.map(renderTaskCard)}
            {todoTasks.length === 0 && <div className="text-center py-6 border border-dashed border-[var(--color-border)] rounded-xl text-xs text-[var(--color-text-muted)]">No tasks</div>}
          </div>
        </div>

        {/* IN PROGRESS Column */}
        <div className="bg-[var(--color-sidebar)]/30 rounded-xl p-4 border border-[var(--color-border)]/50 min-h-[400px]">
          <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="text-xs font-bold text-yellow-500 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-3.5 h-3.5" /> In Progress
            </h3>
            <span className="bg-[var(--color-card)] text-[var(--color-text-muted)] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--color-border)]">{inProgressTasks.length}</span>
          </div>
          <div className="space-y-3">
            {inProgressTasks.map(renderTaskCard)}
            {inProgressTasks.length === 0 && <div className="text-center py-6 border border-dashed border-[var(--color-border)] rounded-xl text-xs text-[var(--color-text-muted)]">No active tasks</div>}
          </div>
        </div>

        {/* COMPLETED Column */}
        <div className="bg-[var(--color-sidebar)]/30 rounded-xl p-4 border border-[var(--color-border)]/50 min-h-[400px]">
          <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="text-xs font-bold text-[var(--color-success)] uppercase tracking-wider flex items-center gap-2">
              <CheckCircle className="w-3.5 h-3.5" /> Done
            </h3>
            <span className="bg-[var(--color-card)] text-[var(--color-text-muted)] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--color-border)]">{completedTasks.length}</span>
          </div>
          <div className="space-y-3">
            {completedTasks.map(renderTaskCard)}
            {completedTasks.length === 0 && <div className="text-center py-6 border border-dashed border-[var(--color-border)] rounded-xl text-xs text-[var(--color-text-muted)]">No completed tasks</div>}
          </div>
        </div>

      </div>
    </div>
  );
}
