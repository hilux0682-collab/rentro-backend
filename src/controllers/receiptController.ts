import { Response } from 'express';
import { Receipt } from '../models/Receipt.js';
import { RentEntry } from '../models/RentEntry.js';
import { Tenant } from '../models/Tenant.js';
import { generateReceiptNumber } from '../utils/receiptGenerator.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const generateReceipt = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { rentEntryId } = req.body;

    const rentEntry = await RentEntry.findById(rentEntryId).populate('tenant');
    if (!rentEntry) {
      return sendError(res, 'Rent entry not found', 404);
    }

    const tenant = rentEntry.tenant as any;

    let receipt = await Receipt.findOne({ rentEntry: rentEntryId });

    if (!receipt) {
      receipt = new Receipt({
        receiptNumber: generateReceiptNumber(),
        rentEntry: rentEntry._id,
        tenant: tenant._id,
        property: rentEntry.property,
        roomNumber: tenant.roomNumber || 'N/A',
        month: rentEntry.month,
        amount: rentEntry.paidAmount || rentEntry.totalAmount,
        paymentMethod: rentEntry.paymentMethod || 'Cash',
        paymentDate: rentEntry.paymentDate || new Date(),
      });
      await receipt.save();
    }

    const populated = await Receipt.findById(receipt._id)
      .populate('tenant', 'name mobileNumber roomNumber aadhaarNumber')
      .populate('property', 'name address propertyType');

    return sendSuccess(res, 'Receipt generated successfully', populated, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getReceipts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filter: any = {};

    if (req.user?.role === 'tenant') {
      if (!req.user.tenantId) {
        return sendError(res, 'Tenant record not found', 404);
      }
      filter.tenant = req.user.tenantId;
    }

    const receipts = await Receipt.find(filter)
      .populate('tenant', 'name roomNumber mobileNumber')
      .populate('property', 'name address')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 'Receipts fetched successfully', receipts);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getReceiptById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const receipt = await Receipt.findById(id)
      .populate('tenant', 'name roomNumber mobileNumber aadhaarNumber')
      .populate('property', 'name address propertyType')
      .populate('rentEntry');

    if (!receipt) {
      return sendError(res, 'Receipt not found', 404);
    }

    // Role security: tenant can only view own receipt
    if (req.user?.role === 'tenant' && (receipt.tenant as any)._id.toString() !== req.user.tenantId) {
      return sendError(res, 'Forbidden', 403);
    }

    return sendSuccess(res, 'Receipt details fetched successfully', receipt);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};
