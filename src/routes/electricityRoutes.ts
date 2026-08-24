import { Router } from 'express';
import { createOrUpdateElectricityReading, getElectricityReadings } from '../controllers/electricityController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validateRequest } from '../middleware/validate.js';
import { createElectricityReadingSchema } from '../validators/electricityValidator.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', getElectricityReadings);
router.post('/', requireRole(['owner']), validateRequest(createElectricityReadingSchema), createOrUpdateElectricityReading);

export default router;
