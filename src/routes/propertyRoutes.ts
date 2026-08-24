import { Router } from 'express';
import {
  getProperties,
  getPropertyById,
  createProperty,
  updateProperty,
  deleteProperty,
} from '../controllers/propertyController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validateRequest } from '../middleware/validate.js';
import { createPropertySchema, updatePropertySchema } from '../validators/propertyValidator.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', getProperties);
router.get('/:id', getPropertyById);
router.post('/', requireRole(['owner']), validateRequest(createPropertySchema), createProperty);
router.put('/:id', requireRole(['owner']), validateRequest(updatePropertySchema), updateProperty);
router.delete('/:id', requireRole(['owner']), deleteProperty);

export default router;
