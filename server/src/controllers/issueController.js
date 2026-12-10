import CollaborationRequest from '../models/CollaborationRequest.js';
import Issue from '../models/Issue.js';
import IssueComment from '../models/IssueComment.js';
import { createNotification } from '../services/notificationService.js';
import { getIo } from '../socket.js';
import { formatDoc, loadUsersWithProfilesMap } from '../utils/dbHelpers.js';

const emitWorkspaceUpdate = (workspaceId, event, data) => {
  const io = getIo();
  if (io) {
    io.to(`workspace_${workspaceId}`).emit(event, data);
  }
};

const hydrateIssues = async (issueDocs) => {
  const userIds = [];
  for (const i of issueDocs) {
    if (i.assigneeId) userIds.push(i.assigneeId);
    if (i.creatorId) userIds.push(i.creatorId);
  }
  const usersMap = await loadUsersWithProfilesMap(userIds, {
    userFields: 'name',
    profileFields: 'userId profilePicture',
  });

  return issueDocs.map((doc) => {
    const issue = formatDoc(doc);
    issue.assignee = issue.assigneeId ? usersMap.get(issue.assigneeId) || null : null;
    const creator = usersMap.get(issue.creatorId);
    issue.creator = creator ? { id: creator.id, name: creator.name } : null;
    return issue;
  });
};

export const getWorkspaceIssues = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const workspace = await CollaborationRequest.findById(workspaceId).lean();

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const issueDocs = await Issue.find({ workspaceId }).sort({ createdAt: -1 }).lean();
    const issues = await hydrateIssues(issueDocs);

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

    const issueDoc = await Issue.create({
      workspaceId,
      title: title.trim(),
      description: description.trim(),
      priority: priority || 'MEDIUM',
      status: 'OPEN',
      assigneeId: assigneeId || null,
      creatorId: req.user.id,
    });

    const [issue] = await hydrateIssues([issueDoc]);

    if (assigneeId && assigneeId !== req.user.id) {
      await createNotification({
        userId: assigneeId,
        type: 'ISSUE_ASSIGNED',
        title: 'New Issue Assigned',
        message: `You were assigned a new issue: "${issue.title}"`,
        link: `/collaborations/${workspaceId}?tab=issues&issueId=${issue.id}`,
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

    const issue = await Issue.findById(issueId).lean();
    if (!issue) return res.status(404).json({ success: false, message: 'Issue not found' });

    const workspace = await CollaborationRequest.findById(issue.workspaceId).lean();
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
    if (description !== undefined) {
      if (!String(description).trim()) {
        return res.status(400).json({ success: false, message: 'Description cannot be empty' });
      }
      updateFields.description = String(description).trim();
    }
    if (status !== undefined) updateFields.status = status;
    if (priority !== undefined) updateFields.priority = priority;
    if (assigneeId !== undefined) updateFields.assigneeId = assigneeId || null;

    const updatedDoc = await Issue.findByIdAndUpdate(
      issueId,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    const [updatedIssue] = await hydrateIssues([updatedDoc]);
    const workspaceId = String(workspace._id);

    if (assigneeId && assigneeId !== issue.assigneeId && assigneeId !== req.user.id) {
      await createNotification({
        userId: assigneeId,
        type: 'ISSUE_ASSIGNED',
        title: 'Issue Assigned',
        message: `You were assigned the issue: "${updatedIssue.title}"`,
        link: `/collaborations/${workspaceId}?tab=issues&issueId=${issueId}`,
      });
    } else if (status && status !== issue.status && issue.assigneeId && issue.assigneeId !== req.user.id) {
      await createNotification({
        userId: issue.assigneeId,
        type: 'ISSUE_UPDATED',
        title: 'Issue Status Updated',
        message: `Status changed to ${status} for issue: "${updatedIssue.title}"`,
        link: `/collaborations/${workspaceId}?tab=issues&issueId=${issueId}`,
      });
    }

    emitWorkspaceUpdate(workspaceId, 'workspace_issue_updated', updatedIssue);
    res.status(200).json({ success: true, data: updatedIssue });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error('updateIssue error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const deleteIssue = async (req, res) => {
  try {
    const { issueId } = req.params;

    const issue = await Issue.findById(issueId).lean();
    if (!issue) return res.status(404).json({ success: false, message: 'Issue not found' });

    const workspace = await CollaborationRequest.findById(issue.workspaceId).lean();
    if (!workspace || (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (workspace.status !== 'ACCEPTED') {
      return res.status(403).json({ success: false, message: 'Workspace not active' });
    }

    await Promise.all([
      IssueComment.deleteMany({ issueId }),
      Issue.deleteOne({ _id: issueId }),
    ]);

    const workspaceId = String(workspace._id);
    emitWorkspaceUpdate(workspaceId, 'workspace_issue_deleted', { id: issueId });
    res.status(200).json({ success: true, message: 'Issue deleted' });
  } catch (error) {
    console.error('deleteIssue error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
