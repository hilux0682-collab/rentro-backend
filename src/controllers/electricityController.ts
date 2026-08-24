import { Response } from 'express';
import { ElectricityReading } from '../models/ElectricityReading.js';
import { Tenant } from '../models/Tenant.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const createOrUpdateElectricityReading = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { tenant: tenantId, property: propertyId, month, previousReading, currentReading, ratePerUnit } = req.body;

    if (currentReading < previousReading) {
      return sendError(res, 'Current reading cannot be less than previous reading', 400);
    }

    const unitsConsumed = currentReading - previousReading;
    const totalBill = Math.round(unitsConsumed * ratePerUnit * 100) / 100;

    let reading = await ElectricityReading.findOne({ tenant: tenantId, month });

    if (reading) {
      reading.previousReading = previousReading;
      reading.currentReading = currentReading;
      reading.unitsConsumed = unitsConsumed;
      reading.ratePerUnit = ratePerUnit;
      reading.totalBill = totalBill;
      reading.property = propertyId;
      await reading.save();
    } else {
      reading = new ElectricityReading({
        tenant: tenantId,
        property: propertyId,
        month,
        previousReading,
        currentReading,
        unitsConsumed,
        ratePerUnit,
        totalBill,
      });
      await reading.save();
    }

    const populated = await ElectricityReading.findById(reading._id).populate('tenant property', 'name roomNumber address');

    return sendSuccess(res, 'Electricity reading recorded successfully', populated, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getElectricityReadings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { tenantId, month } = req.query;
    const filter: any = {};

    if (req.user?.role === 'tenant') {
      if (!req.user.tenantId) {
        return sendError(res, 'Tenant record not found', 404);
      }
      filter.tenant = req.user.tenantId;
    } else if (tenantId) {
      filter.tenant = tenantId;
    }

    if (month) {
      filter.month = month;
    }

    const readings = await ElectricityReading.find(filter)
      .populate('tenant', 'name roomNumber mobileNumber')
      .populate('property', 'name address')
      .sort({ month: -1, createdAt: -1 });

    return sendSuccess(res, 'Electricity readings fetched successfully', readings);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};
