import { Response } from 'express';
import { RentEntry } from '../models/RentEntry.js';
import { Tenant } from '../models/Tenant.js';
import { Receipt } from '../models/Receipt.js';
import { generateReceiptNumber } from '../utils/receiptGenerator.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const createRentEntry = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const {
      tenant: tenantId,
      property: propertyId,
      month,
      rentAmount,
      electricityBill = 0,
      dueDate,
      status = 'Pending',
      paidAmount = 0,
      paymentDate,
      paymentMethod,
      remarks,
    } = req.body;

    const tenant = await Tenant.findById(tenantId);
    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    const totalAmount = rentAmount + electricityBill;
    const finalPaidAmount = status === 'Paid' ? totalAmount : paidAmount;

    let rentEntry = await RentEntry.findOne({ tenant: tenantId, month });

    if (rentEntry) {
      rentEntry.rentAmount = rentAmount;
      rentEntry.electricityBill = electricityBill;
      rentEntry.totalAmount = totalAmount;
      rentEntry.dueDate = new Date(dueDate);
      rentEntry.status = status;
      rentEntry.paidAmount = finalPaidAmount;
      if (paymentDate) rentEntry.paymentDate = new Date(paymentDate);
      if (paymentMethod) rentEntry.paymentMethod = paymentMethod;
      if (remarks) rentEntry.remarks = remarks;
      await rentEntry.save();
    } else {
      rentEntry = new RentEntry({
        tenant: tenantId,
        property: propertyId,
        month,
        rentAmount,
        electricityBill,
        totalAmount,
        dueDate: new Date(dueDate),
        status,
        paidAmount: finalPaidAmount,
        paymentDate: paymentDate ? new Date(paymentDate) : undefined,
        paymentMethod,
        remarks,
      });
      await rentEntry.save();
    }

    // Auto-generate receipt if Paid
    if (status === 'Paid') {
      const existingReceipt = await Receipt.findOne({ rentEntry: rentEntry._id });
      if (!existingReceipt) {
        const receiptNumber = generateReceiptNumber();
        const receipt = new Receipt({
          receiptNumber,
          rentEntry: rentEntry._id,
          tenant: tenant._id,
          property: propertyId,
          roomNumber: tenant.roomNumber,
          month,
          amount: totalAmount,
          paymentMethod: paymentMethod || 'Cash',
          paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
        });
        await receipt.save();
      }
    }

    const populated = await RentEntry.findById(rentEntry._id)
      .populate('tenant', 'name roomNumber mobileNumber')
      .populate('property', 'name address');

    return sendSuccess(res, 'Rent entry created successfully', populated, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const updateRentStatus = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { id } = req.params;
    const { status, paidAmount, paymentDate, paymentMethod, remarks } = req.body;

    const rentEntry = await RentEntry.findById(id).populate('tenant');
    if (!rentEntry) {
      return sendError(res, 'Rent entry not found', 404);
    }

    rentEntry.status = status;
    if (status === 'Paid') {
      rentEntry.paidAmount = rentEntry.totalAmount;
      rentEntry.paymentDate = paymentDate ? new Date(paymentDate) : new Date();
    } else if (paidAmount !== undefined) {
      rentEntry.paidAmount = paidAmount;
    }

    if (paymentMethod) rentEntry.paymentMethod = paymentMethod;
    if (remarks) rentEntry.remarks = remarks;

    await rentEntry.save();

    // Auto generate receipt if marked Paid
    if (status === 'Paid') {
      const existingReceipt = await Receipt.findOne({ rentEntry: rentEntry._id });
      if (!existingReceipt) {
        const tenant = rentEntry.tenant as any;
        const receiptNumber = generateReceiptNumber();
        const receipt = new Receipt({
          receiptNumber,
          rentEntry: rentEntry._id,
          tenant: tenant._id,
          property: rentEntry.property,
          roomNumber: tenant.roomNumber || 'N/A',
          month: rentEntry.month,
          amount: rentEntry.totalAmount,
          paymentMethod: paymentMethod || rentEntry.paymentMethod || 'Cash',
          paymentDate: rentEntry.paymentDate || new Date(),
        });
        await receipt.save();
      }
    }

    const updated = await RentEntry.findById(id)
      .populate('tenant', 'name roomNumber mobileNumber')
      .populate('property', 'name address');

    return sendSuccess(res, 'Rent entry status updated successfully', updated);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getRentEntries = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, month, tenantId, propertyId, search } = req.query;

    const filter: any = {};

    if (req.user?.role === 'tenant') {
      if (!req.user.tenantId) {
        return sendError(res, 'Tenant record not found', 404);
      }
      filter.tenant = req.user.tenantId;
    } else {
      if (status) filter.status = status;
      if (month) filter.month = month;
      if (tenantId) filter.tenant = tenantId;
      if (propertyId) filter.property = propertyId;
    }

    let query = RentEntry.find(filter)
      .populate('tenant', 'name roomNumber mobileNumber aadhaarNumber')
      .populate('property', 'name address propertyType')
      .sort({ createdAt: -1 });

    let rentEntries = await query;

    // Optional text search in populated tenant name or room number
    if (search && typeof search === 'string') {
      const searchLower = search.toLowerCase();
      rentEntries = rentEntries.filter((entry: any) => {
        const tenantName = entry.tenant?.name?.toLowerCase() || '';
        const roomNo = entry.tenant?.roomNumber?.toLowerCase() || '';
        return tenantName.includes(searchLower) || roomNo.includes(searchLower);
      });
    }

    return sendSuccess(res, 'Rent entries fetched successfully', rentEntries);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getPendingRent = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const pendingEntries = await RentEntry.find({ status: { $in: ['Pending', 'Partial'] } })
      .populate('tenant', 'name roomNumber mobileNumber')
      .populate('property', 'name address')
      .sort({ dueDate: 1 });

    return sendSuccess(res, 'Pending rent entries fetched successfully', pendingEntries);
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const deleteRentEntry = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'owner') {
      return sendError(res, 'Unauthorized', 403);
    }

    const { id } = req.params;
    const rentEntry = await RentEntry.findById(id).populate('tenant');
    if (!rentEntry) {
      return sendError(res, 'Rent entry not found', 404);
    }

    const tenant = rentEntry.tenant as any;
    if (tenant?.owner && tenant.owner.toString() !== req.user.userId) {
      return sendError(res, 'Unauthorized to delete this rent entry', 403);
    }

    await Receipt.deleteMany({ rentEntry: rentEntry._id });
    await RentEntry.findByIdAndDelete(id);

    return sendSuccess(res, 'Rent entry deleted successfully');
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};
