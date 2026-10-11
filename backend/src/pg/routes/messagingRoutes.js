import { Router } from 'express';
import {
  createConversation, listConversations, getConversation,
  sendMessage, listMessages, markConversationRead,
  getTotalUnreadCount, getMessageDeliveryStatus,
} from '../controllers/messagingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/conversations', createConversation);
router.get('/conversations', listConversations);
router.get('/conversations/:id', getConversation); // ownership checked inside (participant or admin)
router.post('/conversations/:id/messages', sendMessage); // participant only
router.get('/conversations/:id/messages', listMessages); // ownership checked inside
router.patch('/conversations/:id/read', markConversationRead);
router.get('/unread-count', getTotalUnreadCount);
router.get('/messages/:messageId/delivery-status', getMessageDeliveryStatus); // ownership checked inside

export default router;
