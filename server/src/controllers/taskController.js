import prisma from '../config/prisma.js';
import { createNotification } from '../services/notificationService.js';

// Get tasks for a workspace
export const getWorkspaceTasks = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    
    // Validate workspace and membership
    const workspace = await prisma.collaborationRequest.findUnique({
      where: { id: workspaceId }
    });

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const tasks = await prisma.task.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      include: {
        assignee: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        creator: { select: { id: true, name: true } }
      }
    });

    res.status(200).json({ success: true, data: tasks });
  } catch (error) {
    console.error('getWorkspaceTasks error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Create a task
export const createTask = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { title, description, status, assigneeId } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    // Validate workspace and membership
    const workspace = await prisma.collaborationRequest.findUnique({
      where: { id: workspaceId }
    });

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Validate assignee if provided
    if (assigneeId) {
      if (assigneeId !== workspace.senderId && assigneeId !== workspace.receiverId) {
        return res.status(400).json({ success: false, message: 'Assignee must be a workspace member' });
      }
    }

    const task = await prisma.task.create({
      data: {
        workspaceId,
        title: title.trim(),
        description: description?.trim(),
        status: status || 'TODO',
        assigneeId,
        creatorId: req.user.id
      },
      include: {
        assignee: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        creator: { select: { id: true, name: true } }
      }
    });

    if (assigneeId && assigneeId !== req.user.id) {
      await createNotification({
        userId: assigneeId,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned',
        message: `You were assigned a new task: "${task.title}"`,
        link: `/collaborations/${workspaceId}?tab=tasks`
      });
    }

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    console.error('createTask error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Update a task
export const updateTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { title, description, status, assigneeId } = req.body;

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { workspace: true }
    });

    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const workspace = task.workspace;
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (assigneeId && assigneeId !== workspace.senderId && assigneeId !== workspace.receiverId) {
      return res.status(400).json({ success: false, message: 'Assignee must be a workspace member' });
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        title: title !== undefined ? title.trim() : undefined,
        description: description !== undefined ? description?.trim() : undefined,
        status,
        assigneeId
      },
      include: {
        assignee: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        creator: { select: { id: true, name: true } }
      }
    });

    res.status(200).json({ success: true, data: updatedTask });
  } catch (error) {
    console.error('updateTask error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Delete a task
export const deleteTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { workspace: true }
    });

    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const workspace = task.workspace;
    // Authorized if workspace member
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await prisma.task.delete({ where: { id: taskId } });

    res.status(200).json({ success: true, message: 'Task deleted' });
  } catch (error) {
    console.error('deleteTask error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
