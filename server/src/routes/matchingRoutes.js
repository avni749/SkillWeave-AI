import express from 'express';
import {
  updatePreferences,
  getPreferences,
  getRecommendations,
  getMatchExplanation,
  sendRequest,
  acceptRequest,
  rejectRequest,
  getIncomingRequests,
  getOutgoingRequests,
  getAcceptedRequests,
  getWorkspace
} from '../controllers/matchingController.js';
import {
  getWorkspaceTasks,
  createTask,
  updateTask,
  deleteTask
} from '../controllers/taskController.js';
import {
  getWorkspaceIssues,
  createIssue,
  updateIssue,
  deleteIssue
} from '../controllers/issueController.js';
import {
  connectRepository,
  getConnectedRepository,
  disconnectRepository,
  getRepositoryActivity,
  getRepositoryActions
} from '../controllers/workspaceGithubController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect); // All matching routes require authentication

router.route('/preferences')
  .get(getPreferences)
  .post(updatePreferences)
  .put(updatePreferences);

router.get('/recommendations', getRecommendations);
router.get('/explanation/:matchedUserId', getMatchExplanation);

router.post('/requests/:receiverId', sendRequest);
router.put('/requests/:requestId/accept', acceptRequest);
router.put('/requests/:requestId/reject', rejectRequest);
router.get('/requests/incoming', getIncomingRequests);
router.get('/requests/outgoing', getOutgoingRequests);
router.get('/requests/accepted', getAcceptedRequests);
router.get('/workspace/:id', getWorkspace);

// Phase 3: Workspace Tasks
router.get('/workspace/:workspaceId/tasks', getWorkspaceTasks);
router.post('/workspace/:workspaceId/tasks', createTask);
router.put('/tasks/:taskId', updateTask);
router.delete('/tasks/:taskId', deleteTask);

// Phase 5: Workspace Issues
router.get('/workspace/:workspaceId/issues', getWorkspaceIssues);
router.post('/workspace/:workspaceId/issues', createIssue);
router.put('/issues/:issueId', updateIssue);
router.delete('/issues/:issueId', deleteIssue);

// Phase 6: Workspace GitHub
router.post('/workspace/:workspaceId/github', connectRepository);
router.get('/workspace/:workspaceId/github', getConnectedRepository);
router.delete('/workspace/:workspaceId/github', disconnectRepository);
router.get('/workspace/:workspaceId/github/activity', getRepositoryActivity);

// Phase 7: Workspace GitHub Actions
router.get('/workspace/:workspaceId/github/actions', getRepositoryActions);

// Phase 8: Collaborative Mind Map
import { getMindMap, createMindMapNode, updateMindMapNode, deleteMindMapNode } from '../controllers/mindMapController.js';
router.get('/workspace/:workspaceId/mindmap', getMindMap);
router.post('/workspace/:workspaceId/mindmap', createMindMapNode);
router.put('/workspace/:workspaceId/mindmap/:nodeId', updateMindMapNode);
router.delete('/workspace/:workspaceId/mindmap/:nodeId', deleteMindMapNode);

export default router;
