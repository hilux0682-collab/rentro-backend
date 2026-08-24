import { Router } from 'express';
import { generateReceipt, getReceipts, getReceiptById } from '../controllers/receiptController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', getReceipts);
router.get('/:id', getReceiptById);
router.post('/generate', requireRole(['owner']), generateReceipt);

export default router;
