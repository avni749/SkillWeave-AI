import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import {
  createRoom,
  getRooms,
  getRoomById,
  addMember,
  getRoomMessages,
  getTasks,
  createTask,
  updateTaskStatus
} from '../controllers/collaborationController.js';

const router = express.Router();

router.use(protect);

router.post('/', createRoom);
router.get('/', getRooms);
router.get('/:roomId', getRoomById);
router.post('/:roomId/members', addMember);

router.get('/:roomId/messages', getRoomMessages);

router.get('/:roomId/tasks', getTasks);
router.post('/:roomId/tasks', createTask);
router.put('/:roomId/tasks/:taskId/status', updateTaskStatus);

export default router;
