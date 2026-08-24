import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.js';
import { sendError } from '../utils/apiResponse.js';

export const requireRole = (roles: Array<'owner' | 'tenant'>) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, 'Unauthorized access.', 401);
    }

    if (!roles.includes(req.user.role)) {
      return sendError(res, 'Forbidden: You do not have permission to access this resource.', 403);
    }

    next();
  };
};
