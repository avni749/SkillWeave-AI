import express from 'express';
import { getConversations, getOrCreateConversation, getMessages } from '../controllers/chatController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect); // All chat routes require authentication

router.get('/conversations', getConversations);
router.get('/conversations/:userId', getOrCreateConversation);
router.get('/messages/:conversationId', getMessages);

export default router;
