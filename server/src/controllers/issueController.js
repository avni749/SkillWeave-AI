import prisma from '../config/prisma.js';
import { createNotification } from '../services/notificationService.js';
import { getIo } from '../socket.js';

const emitWorkspaceUpdate = (workspaceId, event, data) => {
  const io = getIo();
  if (io) {
    io.to(`workspace_${workspaceId}`).emit(event, data);
  }
};

export const getWorkspaceIssues = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    
    const workspace = await prisma.collaborationRequest.findUnique({
      where: { id: workspaceId }
    });

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const issues = await prisma.issue.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      include: {
        assignee: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        creator: { select: { id: true, name: true } }
      }
    });

    res.status(200).json({ success: true, data: issues });
  } catch (error) {
    console.error('getWorkspaceIssues error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const createIssue = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { title, description, priority, assigneeId } = req.body;

    if (!title || !title.trim()) return res.status(400).json({ success: false, message: 'Title is required' });
    if (!description || !description.trim()) return res.status(400).json({ success: false, message: 'Description is required' });

    const workspace = await prisma.collaborationRequest.findUnique({
      where: { id: workspaceId }
    });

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

    const issue = await prisma.issue.create({
      data: {
        workspaceId,
        title: title.trim(),
        description: description.trim(),
        priority: priority || 'MEDIUM',
        status: 'OPEN',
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
        type: 'ISSUE_ASSIGNED',
        title: 'New Issue Assigned',
        message: `You were assigned a new issue: "${issue.title}"`,
        link: `/collaborations/${workspaceId}?tab=issues&issueId=${issue.id}`
      });
    }

    emitWorkspaceUpdate(workspaceId, 'workspace_issue_created', issue);
    res.status(201).json({ success: true, data: issue });
  } catch (error) {
    console.error('createIssue error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const updateIssue = async (req, res) => {
  try {
    const { issueId } = req.params;
    const { title, description, status, priority, assigneeId } = req.body;

    const issue = await prisma.issue.findUnique({
      where: { id: issueId },
      include: { workspace: true }
    });

    if (!issue) return res.status(404).json({ success: false, message: 'Issue not found' });

    const workspace = issue.workspace;
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (assigneeId && assigneeId !== workspace.senderId && assigneeId !== workspace.receiverId) {
      return res.status(400).json({ success: false, message: 'Assignee must be a workspace member' });
    }

    const updatedIssue = await prisma.issue.update({
      where: { id: issueId },
      data: {
        title: title !== undefined ? title.trim() : undefined,
        description: description !== undefined ? description.trim() : undefined,
        status,
        priority,
        assigneeId
      },
      include: {
        assignee: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        creator: { select: { id: true, name: true } }
      }
    });

    if (assigneeId && assigneeId !== issue.assigneeId && assigneeId !== req.user.id) {
      await createNotification({
        userId: assigneeId,
        type: 'ISSUE_ASSIGNED',
        title: 'Issue Assigned',
        message: `You were assigned the issue: "${updatedIssue.title}"`,
        link: `/collaborations/${workspace.id}?tab=issues&issueId=${issue.id}`
      });
    } else if (status && status !== issue.status && issue.assigneeId && issue.assigneeId !== req.user.id) {
      await createNotification({
        userId: issue.assigneeId,
        type: 'ISSUE_UPDATED',
        title: 'Issue Status Updated',
        message: `Status changed to ${status} for issue: "${updatedIssue.title}"`,
        link: `/collaborations/${workspace.id}?tab=issues&issueId=${issue.id}`
      });
    }

    emitWorkspaceUpdate(workspace.id, 'workspace_issue_updated', updatedIssue);
    res.status(200).json({ success: true, data: updatedIssue });
  } catch (error) {
    console.error('updateIssue error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const deleteIssue = async (req, res) => {
  try {
    const { issueId } = req.params;

    const issue = await prisma.issue.findUnique({
      where: { id: issueId },
      include: { workspace: true }
    });

    if (!issue) return res.status(404).json({ success: false, message: 'Issue not found' });

    const workspace = issue.workspace;
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await prisma.issue.delete({ where: { id: issueId } });

    emitWorkspaceUpdate(workspace.id, 'workspace_issue_deleted', { id: issueId });
    res.status(200).json({ success: true, message: 'Issue deleted' });
  } catch (error) {
    console.error('deleteIssue error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
