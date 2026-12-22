import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { Tenant } from '../models/Tenant.js';
import { User } from '../models/User.js';
import { Property } from '../models/Property.js';
import { RentEntry } from '../models/RentEntry.js';
import { generateReceiptNumber } from '../utils/receiptGenerator.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const getTenants = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { status, propertyId } = req.query;

    const filter: any = { owner: req.user.userId };
    if (status) filter.status = status;
    if (propertyId) filter.property = propertyId;

    const tenants = await Tenant.find(filter)
      .populate('property', 'name address propertyType')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 'Tenants fetched successfully', tenants);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getTenantById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Tenant role can only view their own profile
    if (req.user?.role === 'tenant' && req.user.tenantId !== id) {
      return sendError(res, 'Forbidden', 403);
    }

    const tenant = await Tenant.findById(id).populate('property owner', 'name email address mobileNumber');

    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    return sendSuccess(res, 'Tenant fetched successfully', tenant);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const createTenant = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const {
      name,
      mobileNumber,
      password,
      aadhaarNumber,
      property,
      roomNumber,
      monthlyRent,
      deposit,
      moveInDate,
      status = 'Active',
    } = req.body;

    // Check if mobile number already exists in User collection
    const existingUser = await User.findOne({ mobileNumber });
    if (existingUser) {
      return sendError(res, 'A tenant account with this mobile number already exists', 400);
    }

    // Verify property exists & belongs to owner
    const propDoc = await Property.findOne({ _id: property, owner: req.user.userId });
    if (!propDoc) {
      return sendError(res, 'Property not found or unauthorized', 404);
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create User account
    const tenantUser = new User({
      name,
      mobileNumber,
      password: hashedPassword,
      role: 'tenant',
    });
    await tenantUser.save();

    // Create Tenant record
    const tenant = new Tenant({
      name,
      mobileNumber,
      aadhaarNumber,
      property,
      roomNumber,
      monthlyRent,
      deposit,
      moveInDate,
      status,
      owner: req.user.userId,
      user: tenantUser._id,
    });
    await tenant.save();

    // Link tenantRef to User
    tenantUser.tenantRef = tenant._id as any;
    await tenantUser.save();

    const populatedTenant = await Tenant.findById(tenant._id).populate('property', 'name address propertyType');

    return sendSuccess(res, 'Tenant created successfully with login credentials', populatedTenant, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const updateTenant = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { id } = req.params;
    const tenant = await Tenant.findOne({ _id: id, owner: req.user.userId });

    if (!tenant) {
      return sendError(res, 'Tenant not found or unauthorized', 404);
    }

    // Update tenant fields
    Object.assign(tenant, req.body);
    await tenant.save();

    // Sync User name and mobile if changed
    if (tenant.user) {
      await User.findByIdAndUpdate(tenant.user, {
        name: tenant.name,
        mobileNumber: tenant.mobileNumber,
      });
    }

    const updatedTenant = await Tenant.findById(id).populate('property', 'name address propertyType');

    return sendSuccess(res, 'Tenant updated successfully', updatedTenant);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const deleteTenant = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { id } = req.params;
    const tenant = await Tenant.findOne({ _id: id, owner: req.user.userId });

    if (!tenant) {
      return sendError(res, 'Tenant not found or unauthorized', 404);
    }

    // Delete associated User account
    if (tenant.user) {
      await User.findByIdAndDelete(tenant.user);
    }

    await Tenant.findByIdAndDelete(id);

    return sendSuccess(res, 'Tenant and user account deleted successfully');
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getSettlementPreview = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { id } = req.params;
    const tenant = await Tenant.findOne({ _id: id, owner: req.user.userId }).populate(
      'property',
      'name address'
    );
    if (!tenant) {
      return sendError(res, 'Tenant not found or unauthorized', 404);
    }

    const pendingEntries = await RentEntry.find({
      tenant: tenant._id,
      status: { $in: ['Pending', 'Partial'] },
    }).sort({ month: 1 });

    const pendingRent = pendingEntries.reduce(
      (sum, entry) => sum + Math.max(0, entry.totalAmount - (entry.paidAmount || 0)),
      0
    );

    return sendSuccess(res, 'Settlement preview fetched successfully', {
      tenant,
      deposit: tenant.deposit || 0,
      pendingRent,
      pendingEntries,
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const moveOutTenant = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { id } = req.params;
    const {
      extraElectricity = 0,
      damages = 0,
      remarks = '',
      moveOutDate,
    } = req.body;

    const tenant = await Tenant.findOne({ _id: id, owner: req.user.userId }).populate(
      'property',
      'name address'
    );
    if (!tenant) {
      return sendError(res, 'Tenant not found or unauthorized', 404);
    }

    const pendingEntries = await RentEntry.find({
      tenant: tenant._id,
      status: { $in: ['Pending', 'Partial'] },
    });

    const pendingRent = pendingEntries.reduce(
      (sum, entry) => sum + Math.max(0, entry.totalAmount - (entry.paidAmount || 0)),
      0
    );

    const deposit = tenant.deposit || 0;
    const electricityCharge = Number(extraElectricity) || 0;
    const damagesCharge = Number(damages) || 0;
    const totalDeductions = pendingRent + electricityCharge + damagesCharge;
    const finalBalance = deposit - totalDeductions;

    tenant.status = 'Moved Out';
    await tenant.save();

    const settlementType =
      finalBalance > 0 ? 'Refund' : finalBalance < 0 ? 'Due' : 'Settled';

    const receipt = {
      receiptNumber: generateReceiptNumber().replace('RCP-', 'STL-'),
      tenant: {
        _id: tenant._id,
        name: tenant.name,
        mobileNumber: tenant.mobileNumber,
        roomNumber: tenant.roomNumber,
      },
      property: tenant.property,
      moveOutDate: moveOutDate ? new Date(moveOutDate) : new Date(),
      deposit,
      pendingRent,
      extraElectricity: electricityCharge,
      damages: damagesCharge,
      totalDeductions,
      finalBalance,
      settlementType,
      remarks,
      settledAt: new Date(),
    };

    return sendSuccess(res, 'Tenant moved out and settlement generated successfully', receipt);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};
