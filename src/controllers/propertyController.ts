import { Response } from 'express';
import { Property } from '../models/Property.js';
import { Tenant } from '../models/Tenant.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const getProperties = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const properties = await Property.find({ owner: req.user.userId }).sort({ createdAt: -1 });

    // Attach occupied room count
    const propertyListWithStats = await Promise.all(
      properties.map(async (prop) => {
        const occupiedRooms = await Tenant.countDocuments({ property: prop._id, status: 'Active' });
        return {
          ...prop.toObject(),
          occupiedRooms,
          vacantRooms: Math.max(0, prop.totalRooms - occupiedRooms),
        };
      })
    );

    return sendSuccess(res, 'Properties fetched successfully', propertyListWithStats);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getPropertyById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const property = await Property.findById(id);

    if (!property) {
      return sendError(res, 'Property not found', 404);
    }

    const occupiedRooms = await Tenant.countDocuments({ property: property._id, status: 'Active' });
    const tenants = await Tenant.find({ property: property._id });

    return sendSuccess(res, 'Property details fetched successfully', {
      ...property.toObject(),
      occupiedRooms,
      vacantRooms: Math.max(0, property.totalRooms - occupiedRooms),
      tenants,
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const createProperty = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { name, address, propertyType, totalRooms } = req.body;

    const property = new Property({
      name,
      address,
      propertyType,
      totalRooms,
      owner: req.user.userId,
    });

    await property.save();

    return sendSuccess(res, 'Property created successfully', property, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const updateProperty = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { id } = req.params;
    const property = await Property.findOne({ _id: id, owner: req.user.userId });

    if (!property) {
      return sendError(res, 'Property not found or unauthorized', 404);
    }

    Object.assign(property, req.body);
    await property.save();

    return sendSuccess(res, 'Property updated successfully', property);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const deleteProperty = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { id } = req.params;
    const property = await Property.findOne({ _id: id, owner: req.user.userId });

    if (!property) {
      return sendError(res, 'Property not found or unauthorized', 404);
    }

    const activeTenants = await Tenant.countDocuments({ property: id, status: 'Active' });
    if (activeTenants > 0) {
      return sendError(res, `Cannot delete property with ${activeTenants} active tenant(s). Reassign or delete tenants first.`, 400);
    }

    await Property.findByIdAndDelete(id);

    return sendSuccess(res, 'Property deleted successfully');
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};
