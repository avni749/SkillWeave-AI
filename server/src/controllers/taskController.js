import CollaborationRequest from '../models/CollaborationRequest.js';
import Task from '../models/Task.js';
import { createNotification } from '../services/notificationService.js';
import { formatDoc, loadUsersWithProfilesMap } from '../utils/dbHelpers.js';

const hydrateWorkspaceTasks = async (taskDocs) => {
  const userIds = [];
  for (const t of taskDocs) {
    if (t.assigneeId) userIds.push(t.assigneeId);
    if (t.creatorId) userIds.push(t.creatorId);
  }
  const usersMap = await loadUsersWithProfilesMap(userIds, {
    userFields: 'name',
    profileFields: 'userId profilePicture',
  });

  return taskDocs.map((doc) => {
    const task = formatDoc(doc);
    task.assignee = task.assigneeId ? usersMap.get(task.assigneeId) || null : null;
    const creator = usersMap.get(task.creatorId);
    task.creator = creator ? { id: creator.id, name: creator.name } : null;
    return task;
  });
};

export const getWorkspaceTasks = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const workspace = await CollaborationRequest.findById(workspaceId).lean();

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const taskDocs = await Task.find({ workspaceId }).sort({ createdAt: -1 }).lean();
    const tasks = await hydrateWorkspaceTasks(taskDocs);

    res.status(200).json({ success: true, data: tasks });
  } catch (error) {
    console.error('getWorkspaceTasks error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const createTask = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { title, description, status, assigneeId } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const workspace = await CollaborationRequest.findById(workspaceId).lean();

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (assigneeId) {
      if (assigneeId !== workspace.senderId && assigneeId !== workspace.receiverId) {
        return res.status(400).json({ success: false, message: 'Assignee must be a workspace member' });
      }
    }

    const taskDoc = await Task.create({
      workspaceId,
      title: title.trim(),
      description: description?.trim() ?? null,
      status: status || 'TODO',
      assigneeId: assigneeId || null,
      creatorId: req.user.id,
    });

    const [task] = await hydrateWorkspaceTasks([taskDoc]);

    if (assigneeId && assigneeId !== req.user.id) {
      await createNotification({
        userId: assigneeId,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned',
        message: `You were assigned a new task: "${task.title}"`,
        link: `/collaborations/${workspaceId}?tab=tasks`,
      });
    }

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    console.error('createTask error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const updateTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { title, description, status, assigneeId } = req.body;

    const task = await Task.findById(taskId).lean();
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const workspace = task.workspaceId
      ? await CollaborationRequest.findById(task.workspaceId).lean()
      : null;

    if (!workspace || (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (workspace.status !== 'ACCEPTED') {
      return res.status(403).json({ success: false, message: 'Workspace not active' });
    }

    if (assigneeId && assigneeId !== workspace.senderId && assigneeId !== workspace.receiverId) {
      return res.status(400).json({ success: false, message: 'Assignee must be a workspace member' });
    }

    const updateFields = {};
    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ success: false, message: 'Title cannot be empty' });
      }
      updateFields.title = String(title).trim();
    }
    if (description !== undefined) updateFields.description = description?.trim() ?? null;
    if (status !== undefined) updateFields.status = status;
    if (assigneeId !== undefined) updateFields.assigneeId = assigneeId || null;

    const updatedDoc = await Task.findByIdAndUpdate(
      taskId,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    const [updatedTask] = await hydrateWorkspaceTasks([updatedDoc]);

    res.status(200).json({ success: true, data: updatedTask });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error('updateTask error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId).lean();
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const workspace = task.workspaceId
      ? await CollaborationRequest.findById(task.workspaceId).lean()
      : null;

    if (!workspace || (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (workspace.status !== 'ACCEPTED') {
      return res.status(403).json({ success: false, message: 'Workspace not active' });
    }

    await Task.deleteOne({ _id: taskId });

    res.status(200).json({ success: true, message: 'Task deleted' });
  } catch (error) {
    console.error('deleteTask error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
