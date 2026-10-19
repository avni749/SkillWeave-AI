import { PrismaClient } from '@prisma/client';
import { getIo } from '../socket.js';

const prisma = new PrismaClient();

const checkWorkspaceMembership = async (workspaceId, userId) => {
  const workspace = await prisma.collaborationRequest.findUnique({
    where: { id: workspaceId }
  });

  if (!workspace || (workspace.senderId !== userId && workspace.receiverId !== userId)) {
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

    let nodes = await prisma.mindMapNode.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'asc' }
    });

    // Create root node if it doesn't exist
    if (nodes.length === 0) {
      const rootNode = await prisma.mindMapNode.create({
        data: {
          workspaceId,
          title: 'Project Root',
          type: 'ROOT',
          createdBy: req.user.id
        }
      });
      nodes = [rootNode];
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
      const parentNode = await prisma.mindMapNode.findUnique({ where: { id: parentId } });
      if (!parentNode || parentNode.workspaceId !== workspaceId) {
        return res.status(400).json({ success: false, message: 'Invalid parent node' });
      }
    }

    const newNode = await prisma.mindMapNode.create({
      data: {
        workspaceId,
        parentId,
        title,
        type,
        createdBy: req.user.id
      }
    });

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

    const node = await prisma.mindMapNode.findUnique({ where: { id: nodeId } });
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
        const parentNode = await prisma.mindMapNode.findUnique({ where: { id: parentId } });
        if (!parentNode || parentNode.workspaceId !== workspaceId) {
          return res.status(400).json({ success: false, message: 'Invalid parent node' });
        }
        
        // Prevent circular dependency (naive simple check)
        // Just checking immediate parent isn't enough for full depth, but we can do a quick check up the tree
        let currentParent = parentNode;
        while (currentParent.parentId) {
          if (currentParent.parentId === nodeId) {
            return res.status(400).json({ success: false, message: 'Circular dependency detected' });
          }
          currentParent = await prisma.mindMapNode.findUnique({ where: { id: currentParent.parentId } });
        }
      }
    }

    const updatedNode = await prisma.mindMapNode.update({
      where: { id: nodeId },
      data: {
        ...(title && { title }),
        ...(type && node.type !== 'ROOT' && { type }),
        ...(parentId !== undefined && node.type !== 'ROOT' && { parentId })
      }
    });

    getIo()?.to(`workspace_${workspaceId}`).emit('mindmap_update', { action: 'update', node: updatedNode });

    res.status(200).json({ success: true, data: updatedNode });
  } catch (error) {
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

    const node = await prisma.mindMapNode.findUnique({ 
      where: { id: nodeId },
      include: { children: true }
    });
    
    if (!node || node.workspaceId !== workspaceId) {
      return res.status(404).json({ success: false, message: 'Node not found' });
    }

    if (node.type === 'ROOT') {
      return res.status(400).json({ success: false, message: 'Cannot delete the ROOT node' });
    }

    if (node.children.length > 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete a node that has children. Delete or move children first.' });
    }

    await prisma.mindMapNode.delete({ where: { id: nodeId } });

    getIo()?.to(`workspace_${workspaceId}`).emit('mindmap_update', { action: 'delete', nodeId });

    res.status(200).json({ success: true, message: 'Node deleted successfully' });
  } catch (error) {
    console.error('deleteMindMapNode error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
