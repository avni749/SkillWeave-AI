import CollaborationRequest from '../models/CollaborationRequest.js';
import MindMapNode from '../models/MindMapNode.js';
import { getIo } from '../socket.js';
import { formatDoc, formatDocs } from '../utils/dbHelpers.js';

const checkWorkspaceMembership = async (workspaceId, userId) => {
  const workspace = await CollaborationRequest.findById(workspaceId)
    .select('senderId receiverId status')
    .lean();

  if (
    !workspace ||
    workspace.status !== 'ACCEPTED' ||
    (workspace.senderId !== userId && workspace.receiverId !== userId)
  ) {
    return false;
  }
  return true;
};

// GET /workspace/:workspaceId/mindmap
export const getMindMap = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!(await checkWorkspaceMembership(workspaceId, req.user.id))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    let nodes = await MindMapNode.find({ workspaceId }).sort({ createdAt: 1 }).lean();

    if (nodes.length === 0) {
      const rootNode = await MindMapNode.create({
        workspaceId,
        title: 'Project Root',
        type: 'ROOT',
        createdBy: req.user.id,
      });
      nodes = [formatDoc(rootNode)];
    } else {
      nodes = formatDocs(nodes);
    }

    res.status(200).json({ success: true, data: nodes });
  } catch (error) {
    console.error('getMindMap error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /workspace/:workspaceId/mindmap
export const createMindMapNode = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { parentId, title, type } = req.body;

    if (!title || !type) {
      return res.status(400).json({ success: false, message: 'Title and type are required' });
    }

    if (!(await checkWorkspaceMembership(workspaceId, req.user.id))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (parentId) {
      const parentNode = await MindMapNode.findById(parentId).select('workspaceId').lean();
      if (!parentNode || parentNode.workspaceId !== workspaceId) {
        return res.status(400).json({ success: false, message: 'Invalid parent node' });
      }
    }

    const newNodeDoc = await MindMapNode.create({
      workspaceId,
      parentId: parentId || null,
      title,
      type,
      createdBy: req.user.id,
    });
    const newNode = formatDoc(newNodeDoc);

    getIo()?.to(`workspace_${workspaceId}`).emit('mindmap_update', { action: 'create', node: newNode });

    res.status(201).json({ success: true, data: newNode });
  } catch (error) {
    console.error('createMindMapNode error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// PUT /workspace/:workspaceId/mindmap/:nodeId
export const updateMindMapNode = async (req, res) => {
  try {
    const { workspaceId, nodeId } = req.params;
    const { title, type, parentId } = req.body;

    if (!(await checkWorkspaceMembership(workspaceId, req.user.id))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const node = await MindMapNode.findById(nodeId).lean();
    if (!node || node.workspaceId !== workspaceId) {
      return res.status(404).json({ success: false, message: 'Node not found' });
    }

    if (node.type === 'ROOT' && type !== 'ROOT') {
      return res.status(400).json({ success: false, message: 'Cannot change ROOT node type' });
    }

    if (parentId !== undefined && parentId !== node.parentId) {
      if (parentId === nodeId) {
        return res.status(400).json({ success: false, message: 'Node cannot be its own parent' });
      }

      if (parentId !== null) {
        const parentNode = await MindMapNode.findById(parentId).lean();
        if (!parentNode || parentNode.workspaceId !== workspaceId) {
          return res.status(400).json({ success: false, message: 'Invalid parent node' });
        }

        const visited = new Set([nodeId]);
        let currentParent = parentNode;
        while (currentParent && currentParent.parentId) {
          if (currentParent.parentId === nodeId || visited.has(currentParent.parentId)) {
            return res.status(400).json({ success: false, message: 'Circular dependency detected' });
          }
          visited.add(currentParent.parentId);
          currentParent = await MindMapNode.findById(currentParent.parentId).lean();
        }
      }
    }

    const updateFields = {};
    if (title) updateFields.title = title;
    if (type && node.type !== 'ROOT') updateFields.type = type;
    if (parentId !== undefined && node.type !== 'ROOT') updateFields.parentId = parentId;

    const updatedDoc = await MindMapNode.findByIdAndUpdate(
      nodeId,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    ).lean();
    const updatedNode = formatDoc(updatedDoc);

    getIo()?.to(`workspace_${workspaceId}`).emit('mindmap_update', { action: 'update', node: updatedNode });

    res.status(200).json({ success: true, data: updatedNode });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error('updateMindMapNode error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE /workspace/:workspaceId/mindmap/:nodeId
export const deleteMindMapNode = async (req, res) => {
  try {
    const { workspaceId, nodeId } = req.params;

    if (!(await checkWorkspaceMembership(workspaceId, req.user.id))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const node = await MindMapNode.findById(nodeId).lean();
    if (!node || node.workspaceId !== workspaceId) {
      return res.status(404).json({ success: false, message: 'Node not found' });
    }

    if (node.type === 'ROOT') {
      return res.status(400).json({ success: false, message: 'Cannot delete the ROOT node' });
    }

    const childrenCount = await MindMapNode.countDocuments({ parentId: nodeId });
    if (childrenCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete a node that has children. Delete or move children first.',
      });
    }

    await MindMapNode.deleteOne({ _id: nodeId });

    getIo()?.to(`workspace_${workspaceId}`).emit('mindmap_update', { action: 'delete', nodeId });

    res.status(200).json({ success: true, message: 'Node deleted successfully' });
  } catch (error) {
    console.error('deleteMindMapNode error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
