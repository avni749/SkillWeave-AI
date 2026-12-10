import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Plus, Edit2, Trash2, FolderTree, FileText, CircleDot, AlertCircle, GitBranch, Save, X, ChevronRight, ChevronDown, Star } from 'lucide-react';
import toast from 'react-hot-toast';

const NODE_TYPES = {
  ROOT: { icon: FolderTree, color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
  TASK: { icon: CircleDot, color: 'text-blue-400', bg: 'bg-blue-400/10' },
  ISSUE: { icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-400/10' },
  FEATURE: { icon: Star, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  NOTE: { icon: FileText, color: 'text-green-400', bg: 'bg-green-400/10' },
  GitBranch: { icon: GitBranch, color: 'text-gray-400', bg: 'bg-gray-400/10' }
};

export default function MindMapTab({ workspaceId }) {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();

  // Modal / Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('CREATE'); // CREATE or EDIT
  const [formData, setFormData] = useState({ id: null, title: '', type: 'NOTE', parentId: null });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get(`/matching/workspace/${workspaceId}/mindmap`);
        if (active && res.data.success) {
          setNodes(res.data.data);
        }
      } catch (error) {
        if (active) {
          toast.error(error.response?.data?.message || 'Failed to fetch mind map');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [workspaceId]);

  useEffect(() => {
    if (!socket) return;

    socket.emit('join_workspace', workspaceId);

    const handleMindMapUpdate = (data) => {
      if (data.action === 'create') {
        if (!data.node || (data.node.workspaceId && data.node.workspaceId !== workspaceId)) return;
        setNodes(prev => (prev.some(n => n.id === data.node.id) ? prev : [...prev, data.node]));
      } else if (data.action === 'update') {
        if (!data.node || (data.node.workspaceId && data.node.workspaceId !== workspaceId)) return;
        setNodes(prev => prev.map(n => n.id === data.node.id ? data.node : n));
      } else if (data.action === 'delete') {
        setNodes(prev => prev.filter(n => n.id !== data.nodeId));
      }
    };

    socket.on('mindmap_update', handleMindMapUpdate);
    return () => {
      socket.off('mindmap_update', handleMindMapUpdate);
    };
  }, [socket, workspaceId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return toast.error('Title is required');

    try {
      if (formMode === 'CREATE') {
        const res = await api.post(`/matching/workspace/${workspaceId}/mindmap`, {
          title: formData.title,
          type: formData.type,
          parentId: formData.parentId
        });
        if (res.data.success) {
          const created = res.data.data;
          if (created) {
            setNodes(prev => (prev.some(n => n.id === created.id) ? prev : [...prev, created]));
          }
          toast.success('Node created');
          setIsFormOpen(false);
        }
      } else {
        const res = await api.put(`/matching/workspace/${workspaceId}/mindmap/${formData.id}`, {
          title: formData.title,
          type: formData.type,
          parentId: formData.parentId
        });
        if (res.data.success) {
          const updated = res.data.data;
          if (updated) {
            setNodes(prev => prev.map(n => (n.id === updated.id ? updated : n)));
          }
          toast.success('Node updated');
          setIsFormOpen(false);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save node');
    }
  };

  const handleDelete = async (nodeId) => {
    if (!window.confirm('Are you sure you want to delete this node?')) return;
    try {
      const res = await api.delete(`/matching/workspace/${workspaceId}/mindmap/${nodeId}`);
      if (res.data.success) {
        setNodes(prev => prev.filter(n => n.id !== nodeId));
        toast.success('Node deleted');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete node');
    }
  };

  const openCreateForm = (parentId) => {
    setFormData({ id: null, title: '', type: 'NOTE', parentId });
    setFormMode('CREATE');
    setIsFormOpen(true);
  };

  const openEditForm = (node) => {
    setFormData({ id: node.id, title: node.title, type: node.type, parentId: node.parentId });
    setFormMode('EDIT');
    setIsFormOpen(true);
  };

  // Build tree
  const buildTree = (parentId = null) => {
    return nodes
      .filter(n => n.parentId === parentId)
      .map(n => ({ ...n, children: buildTree(n.id) }));
  };

  const tree = buildTree(null);

  if (loading) {
    return (
      <div className="p-6 space-y-4 animate-pulse">
        <div className="h-7 w-44 rounded bg-[var(--color-card-hover)]" />
        <div className="h-56 rounded-xl bg-[var(--color-base)] border border-[var(--color-border)]" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-text-main)]">Project Mind Map</h2>
          <p className="text-[var(--color-text-muted)] text-sm">Visualize project structure and organize tasks.</p>
        </div>
      </div>

      <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-6 overflow-x-auto">
        {tree.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-[var(--color-text-muted)]">No project structure yet.</p>
          </div>
        ) : (
          <div className="min-w-[600px] py-4">
            {tree.map(node => (
              <TreeNode 
                key={node.id} 
                node={node} 
                onAdd={() => openCreateForm(node.id)} 
                onEdit={() => openEditForm(node)} 
                onDelete={() => handleDelete(node.id)} 
              />
            ))}
          </div>
        )}
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-[var(--color-text-main)]">
                {formMode === 'CREATE' ? 'Add Node' : 'Edit Node'}
              </h3>
              <button onClick={() => setIsFormOpen(false)} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-muted)] mb-1">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-4 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                  placeholder="e.g. Authentication"
                  required
                />
              </div>

              {formData.type !== 'ROOT' && (
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-muted)] mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-4 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                  >
                    <option value="TASK">Task</option>
                    <option value="ISSUE">Issue</option>
                    <option value="FEATURE">Feature</option>
                    <option value="NOTE">Note</option>
                    <option value="GitBranch">GitBranch</option>
                  </select>
                </div>
              )}

              {/* Move Node (Parent Selection) */}
              {formMode === 'EDIT' && formData.type !== 'ROOT' && (
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-muted)] mb-1">Parent Node</label>
                  <select
                    value={formData.parentId || ''}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value || null })}
                    className="w-full bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-4 py-2 text-[var(--color-text-main)] focus:outline-none focus:border-[var(--color-primary-500)]"
                  >
                    <option value="">-- No Parent (Root Level) --</option>
                    {nodes.filter(n => n.id !== formData.id).map(n => (
                      <option key={n.id} value={n.id}>{n.title} ({n.type})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
                  <Save className="w-4 h-4" /> Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TreeNode({ node, onAdd, onEdit, onDelete, depth = 0 }) {
  const [expanded, setExpanded] = useState(true);
  const TypeIcon = NODE_TYPES[node.type]?.icon || FileText;
  const color = NODE_TYPES[node.type]?.color || 'text-gray-400';
  const bg = NODE_TYPES[node.type]?.bg || 'bg-gray-400/10';

  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className="relative">
      <div 
        className="flex items-center gap-2 py-2 relative group"
        style={{ paddingLeft: `${depth * 2}rem` }}
      >
        {/* Connection line for nested items */}
        {depth > 0 && (
          <div 
            className="absolute border-l-2 border-b-2 border-[var(--color-border)] rounded-bl-lg"
            style={{ 
              left: `${(depth - 1) * 2 + 0.75}rem`, 
              top: '-0.5rem', 
              width: '1rem', 
              height: '1.75rem' 
            }}
          />
        )}
        
        {/* Expand/Collapse Button (only visible if has children) */}
        <button 
          onClick={() => setExpanded(!expanded)}
          className={`w-5 h-5 flex items-center justify-center rounded hover:bg-[var(--color-background)] text-[var(--color-text-muted)] ${!hasChildren ? 'invisible' : ''}`}
        >
          {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {/* Node Card */}
        <div className="flex items-center bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-2 pr-3 shadow-sm hover:border-[var(--color-primary-500)] transition-colors min-w-[200px]">
          <div className={`p-1.5 rounded-md ${bg} ${color} mr-3`}>
            <TypeIcon className="w-4 h-4" />
          </div>
          <div className="flex-1 mr-4">
            <h4 className="text-sm font-bold text-[var(--color-text-main)] line-clamp-1">{node.title}</h4>
            <div className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-wider">{node.type}</div>
          </div>
          
          {/* Actions (visible on hover) */}
          <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
            <button onClick={() => onAdd(node.id)} className="p-1 hover:bg-[var(--color-card-hover)] rounded text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)] transition-colors" title="Add Child">
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => onEdit(node)} className="p-1 hover:bg-[var(--color-card-hover)] rounded text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors" title="Edit Node">
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            {node.type !== 'ROOT' && (
              <button onClick={() => onDelete(node.id)} className="p-1 hover:bg-[var(--color-sidebar)] rounded text-[var(--color-text-muted)] hover:text-red-400 transition-colors" title="Delete Node">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Render Children */}
      {expanded && hasChildren && (
        <div className="relative">
          {/* Vertical continuous line for children */}
          <div 
            className="absolute border-l-2 border-[var(--color-border)]"
            style={{ 
              left: `${depth * 2 + 0.75}rem`, 
              top: '0', 
              bottom: '1rem'
            }}
          />
          {node.children.map(child => (
            <TreeNode 
              key={child.id} 
              node={child} 
              onAdd={onAdd} 
              onEdit={onEdit} 
              onDelete={onDelete} 
              depth={depth + 1} 
            />
          ))}
        </div>
      )}
    </div>
  );
}
