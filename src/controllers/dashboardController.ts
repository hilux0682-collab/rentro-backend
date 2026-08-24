import { Response } from 'express';
import { Property } from '../models/Property.js';
import { Tenant } from '../models/Tenant.js';
import { RentEntry } from '../models/RentEntry.js';
import { ElectricityReading } from '../models/ElectricityReading.js';
import { Receipt } from '../models/Receipt.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const getOwnerDashboard = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const currentMonth = new Date().toISOString().slice(0, 7);

    // 1. Total Properties
    const properties = await Property.find({ owner: req.user.userId });
    const totalProperties = properties.length;
    const totalCapacity = properties.reduce((acc, prop) => acc + (prop.totalRooms || 0), 0);

    // 2. Total Tenants & Occupied Rooms
    const activeTenantsCount = await Tenant.countDocuments({ owner: req.user.userId, status: 'Active' });
    const totalTenantsCount = await Tenant.countDocuments({ owner: req.user.userId });
    const occupiedRooms = activeTenantsCount;
    const vacantRooms = Math.max(0, totalCapacity - occupiedRooms);

    // 3. Pending Rent Calculation
    const pendingRentEntries = await RentEntry.find({ status: { $in: ['Pending', 'Partial'] } });
    const pendingRent = pendingRentEntries.reduce((acc, entry) => {
      const remaining = entry.totalAmount - (entry.paidAmount || 0);
      return acc + (remaining > 0 ? remaining : 0);
    }, 0);

    // 4. This Month Collection
    const thisMonthRentEntries = await RentEntry.find({ month: currentMonth });
    const thisMonthCollection = thisMonthRentEntries.reduce((acc, entry) => acc + (entry.paidAmount || 0), 0);

    // Recent Pending Rent List for Quick Action Card
    const pendingTenants = await RentEntry.find({ status: { $in: ['Pending', 'Partial'] } })
      .populate('tenant', 'name roomNumber mobileNumber')
      .populate('property', 'name')
      .limit(5)
      .sort({ dueDate: 1 });

    return sendSuccess(res, 'Owner dashboard stats fetched successfully', {
      totalProperties,
      totalTenants: totalTenantsCount,
      occupiedRooms,
      vacantRooms,
      pendingRent,
      thisMonthCollection,
      pendingTenants,
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getTenantDashboard = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'tenant' || !req.user.tenantId) {
      return sendError(res, 'Unauthorized or missing tenant profile', 403);
    }

    const tenant = await Tenant.findById(req.user.tenantId).populate('property owner', 'name email address mobileNumber');
    if (!tenant) {
      return sendError(res, 'Tenant record not found', 404);
    }

    const currentMonth = new Date().toISOString().slice(0, 7);

    // Current Month Rent
    const currentRentEntry = await RentEntry.findOne({ tenant: tenant._id, month: currentMonth });

    // Latest Electricity Reading
    const latestElectricity = await ElectricityReading.findOne({ tenant: tenant._id }).sort({ month: -1 });

    // Payment History (last 5)
    const paymentHistory = await RentEntry.find({ tenant: tenant._id }).sort({ month: -1 }).limit(5);

    // Receipts (last 5)
    const recentReceipts = await Receipt.find({ tenant: tenant._id }).sort({ createdAt: -1 }).limit(5);

    return sendSuccess(res, 'Tenant dashboard fetched successfully', {
      tenant,
      currentMonthRent: currentRentEntry || {
        month: currentMonth,
        rentAmount: tenant.monthlyRent,
        electricityBill: latestElectricity ? latestElectricity.totalBill : 0,
        totalAmount: tenant.monthlyRent + (latestElectricity ? latestElectricity.totalBill : 0),
        status: 'Pending',
        dueDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5),
      },
      latestElectricity,
      paymentHistory,
      recentReceipts,
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};
