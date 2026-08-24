import { Router } from 'express';
import { getOwnerDashboard, getTenantDashboard } from '../controllers/dashboardController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.use(authenticateJWT);

router.get('/owner', requireRole(['owner']), getOwnerDashboard);
router.get('/tenant', requireRole(['tenant']), getTenantDashboard);

export default router;
