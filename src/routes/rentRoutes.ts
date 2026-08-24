import { Router } from 'express';
import {
  createRentEntry,
  updateRentStatus,
  getRentEntries,
  getPendingRent,
} from '../controllers/rentController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validateRequest } from '../middleware/validate.js';
import { createRentEntrySchema, updateRentStatusSchema } from '../validators/rentValidator.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', getRentEntries);
router.get('/pending', requireRole(['owner']), getPendingRent);
router.post('/', requireRole(['owner']), validateRequest(createRentEntrySchema), createRentEntry);
router.put('/:id/status', requireRole(['owner']), validateRequest(updateRentStatusSchema), updateRentStatus);

export default router;
