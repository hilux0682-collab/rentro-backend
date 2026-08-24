"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPendingRent = exports.getRentEntries = exports.updateRentStatus = exports.createRentEntry = void 0;
const RentEntry_js_1 = require("../models/RentEntry.js");
const Tenant_js_1 = require("../models/Tenant.js");
const Receipt_js_1 = require("../models/Receipt.js");
const receiptGenerator_js_1 = require("../utils/receiptGenerator.js");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const createRentEntry = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { tenant: tenantId, property: propertyId, month, rentAmount, electricityBill = 0, dueDate, status = 'Pending', paidAmount = 0, paymentDate, paymentMethod, remarks, } = req.body;
        const tenant = await Tenant_js_1.Tenant.findById(tenantId);
        if (!tenant) {
            return (0, apiResponse_js_1.sendError)(res, 'Tenant not found', 404);
        }
        const totalAmount = rentAmount + electricityBill;
        const finalPaidAmount = status === 'Paid' ? totalAmount : paidAmount;
        let rentEntry = await RentEntry_js_1.RentEntry.findOne({ tenant: tenantId, month });
        if (rentEntry) {
            rentEntry.rentAmount = rentAmount;
            rentEntry.electricityBill = electricityBill;
            rentEntry.totalAmount = totalAmount;
            rentEntry.dueDate = new Date(dueDate);
            rentEntry.status = status;
            rentEntry.paidAmount = finalPaidAmount;
            if (paymentDate)
                rentEntry.paymentDate = new Date(paymentDate);
            if (paymentMethod)
                rentEntry.paymentMethod = paymentMethod;
            if (remarks)
                rentEntry.remarks = remarks;
            await rentEntry.save();
        }
        else {
            rentEntry = new RentEntry_js_1.RentEntry({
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
            const existingReceipt = await Receipt_js_1.Receipt.findOne({ rentEntry: rentEntry._id });
            if (!existingReceipt) {
                const receiptNumber = (0, receiptGenerator_js_1.generateReceiptNumber)();
                const receipt = new Receipt_js_1.Receipt({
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
        const populated = await RentEntry_js_1.RentEntry.findById(rentEntry._id)
            .populate('tenant', 'name roomNumber mobileNumber')
            .populate('property', 'name address');
        return (0, apiResponse_js_1.sendSuccess)(res, 'Rent entry created successfully', populated, 201);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.createRentEntry = createRentEntry;
const updateRentStatus = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { id } = req.params;
        const { status, paidAmount, paymentDate, paymentMethod, remarks } = req.body;
        const rentEntry = await RentEntry_js_1.RentEntry.findById(id).populate('tenant');
        if (!rentEntry) {
            return (0, apiResponse_js_1.sendError)(res, 'Rent entry not found', 404);
        }
        rentEntry.status = status;
        if (status === 'Paid') {
            rentEntry.paidAmount = rentEntry.totalAmount;
            rentEntry.paymentDate = paymentDate ? new Date(paymentDate) : new Date();
        }
        else if (paidAmount !== undefined) {
            rentEntry.paidAmount = paidAmount;
        }
        if (paymentMethod)
            rentEntry.paymentMethod = paymentMethod;
        if (remarks)
            rentEntry.remarks = remarks;
        await rentEntry.save();
        // Auto generate receipt if marked Paid
        if (status === 'Paid') {
            const existingReceipt = await Receipt_js_1.Receipt.findOne({ rentEntry: rentEntry._id });
            if (!existingReceipt) {
                const tenant = rentEntry.tenant;
                const receiptNumber = (0, receiptGenerator_js_1.generateReceiptNumber)();
                const receipt = new Receipt_js_1.Receipt({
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
        const updated = await RentEntry_js_1.RentEntry.findById(id)
            .populate('tenant', 'name roomNumber mobileNumber')
            .populate('property', 'name address');
        return (0, apiResponse_js_1.sendSuccess)(res, 'Rent entry status updated successfully', updated);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.updateRentStatus = updateRentStatus;
const getRentEntries = async (req, res) => {
    try {
        const { status, month, tenantId, propertyId, search } = req.query;
        const filter = {};
        if (req.user?.role === 'tenant') {
            if (!req.user.tenantId) {
                return (0, apiResponse_js_1.sendError)(res, 'Tenant record not found', 404);
            }
            filter.tenant = req.user.tenantId;
        }
        else {
            if (status)
                filter.status = status;
            if (month)
                filter.month = month;
            if (tenantId)
                filter.tenant = tenantId;
            if (propertyId)
                filter.property = propertyId;
        }
        let query = RentEntry_js_1.RentEntry.find(filter)
            .populate('tenant', 'name roomNumber mobileNumber aadhaarNumber')
            .populate('property', 'name address propertyType')
            .sort({ createdAt: -1 });
        let rentEntries = await query;
        // Optional text search in populated tenant name or room number
        if (search && typeof search === 'string') {
            const searchLower = search.toLowerCase();
            rentEntries = rentEntries.filter((entry) => {
                const tenantName = entry.tenant?.name?.toLowerCase() || '';
                const roomNo = entry.tenant?.roomNumber?.toLowerCase() || '';
                return tenantName.includes(searchLower) || roomNo.includes(searchLower);
            });
        }
        return (0, apiResponse_js_1.sendSuccess)(res, 'Rent entries fetched successfully', rentEntries);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getRentEntries = getRentEntries;
const getPendingRent = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const pendingEntries = await RentEntry_js_1.RentEntry.find({ status: { $in: ['Pending', 'Partial'] } })
            .populate('tenant', 'name roomNumber mobileNumber')
            .populate('property', 'name address')
            .sort({ dueDate: 1 });
        return (0, apiResponse_js_1.sendSuccess)(res, 'Pending rent entries fetched successfully', pendingEntries);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getPendingRent = getPendingRent;
