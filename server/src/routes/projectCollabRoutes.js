import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import {
  createRequest,
  getMyRequests,
  getIncomingRequests,
  getRequestDetails,
  withdrawRequest,
  acceptRequest,
  rejectRequest,
  completeProject,
  verifyContribution,
  getAchievements,
} from '../controllers/projectCollabController.js';

const router = express.Router();

router.use(protect);

router.post('/requests', createRequest);
router.get('/requests/my', getMyRequests);
router.get('/requests/incoming', getIncomingRequests);
router.get('/requests/:id', getRequestDetails);
router.put('/requests/:id/withdraw', withdrawRequest);
router.put('/requests/:id/accept', acceptRequest);
router.put('/requests/:id/reject', rejectRequest);

router.put('/projects/:projectId/complete', completeProject);
router.put('/projects/:projectId/verify', verifyContribution);

router.get('/achievements/:userId', getAchievements);

export default router;
