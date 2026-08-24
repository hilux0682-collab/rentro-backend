import { Router } from 'express';
import { ownerLogin, tenantLogin, getMe, changePassword } from '../controllers/authController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { ownerLoginSchema, tenantLoginSchema, changePasswordSchema } from '../validators/authValidator.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/owner/login', authRateLimiter, validateRequest(ownerLoginSchema), ownerLogin);
router.post('/tenant/login', authRateLimiter, validateRequest(tenantLoginSchema), tenantLogin);
router.get('/me', authenticateJWT, getMe);
router.post('/change-password', authenticateJWT, validateRequest(changePasswordSchema), changePassword);

export default router;
