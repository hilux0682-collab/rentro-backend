import { Router } from 'express';
import {
  getTenants,
  getTenantById,
  createTenant,
  updateTenant,
  deleteTenant,
  getSettlementPreview,
  moveOutTenant,
} from '../controllers/tenantController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validateRequest } from '../middleware/validate.js';
import { createTenantSchema, updateTenantSchema } from '../validators/tenantValidator.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', requireRole(['owner']), getTenants);
router.get('/:id', getTenantById);
router.post('/', requireRole(['owner']), validateRequest(createTenantSchema), createTenant);
router.put('/:id', requireRole(['owner']), validateRequest(updateTenantSchema), updateTenant);
router.delete('/:id', requireRole(['owner']), deleteTenant);
router.get('/:id/settlement-preview', requireRole(['owner']), getSettlementPreview);
router.post('/:id/move-out', requireRole(['owner']), moveOutTenant);

export default router;
