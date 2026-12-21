import { Router } from 'express';
import {
  getVapidPublicKey,
  subscribe,
  sendRentReminder,
  sendAutoReminders,
} from '../controllers/notificationController.js';
import { authenticateJWT } from '../middleware/auth.js';

const router = Router();

router.get('/vapid-public-key', getVapidPublicKey);
router.post('/subscribe', authenticateJWT, subscribe);
router.post('/remind/:rentEntryId', authenticateJWT, sendRentReminder);
router.post('/auto-remind', sendAutoReminders);

export default router;
