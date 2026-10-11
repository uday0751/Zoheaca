import { Router } from 'express';
import {
  listNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead,
  getDeliveries, getPreferences, updatePreferences,
} from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', listNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllNotificationsRead);
router.get('/preferences', getPreferences);
router.put('/preferences', updatePreferences);
router.patch('/:id/read', markNotificationRead);
router.get('/:id/deliveries', getDeliveries);

export default router;
