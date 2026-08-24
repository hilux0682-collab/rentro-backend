"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReceiptById = exports.getReceipts = exports.generateReceipt = void 0;
const Receipt_js_1 = require("../models/Receipt.js");
const RentEntry_js_1 = require("../models/RentEntry.js");
const receiptGenerator_js_1 = require("../utils/receiptGenerator.js");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const generateReceipt = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { rentEntryId } = req.body;
        const rentEntry = await RentEntry_js_1.RentEntry.findById(rentEntryId).populate('tenant');
        if (!rentEntry) {
            return (0, apiResponse_js_1.sendError)(res, 'Rent entry not found', 404);
        }
        const tenant = rentEntry.tenant;
        let receipt = await Receipt_js_1.Receipt.findOne({ rentEntry: rentEntryId });
        if (!receipt) {
            receipt = new Receipt_js_1.Receipt({
                receiptNumber: (0, receiptGenerator_js_1.generateReceiptNumber)(),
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
        const populated = await Receipt_js_1.Receipt.findById(receipt._id)
            .populate('tenant', 'name mobileNumber roomNumber aadhaarNumber')
            .populate('property', 'name address propertyType');
        return (0, apiResponse_js_1.sendSuccess)(res, 'Receipt generated successfully', populated, 201);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.generateReceipt = generateReceipt;
const getReceipts = async (req, res) => {
    try {
        const filter = {};
        if (req.user?.role === 'tenant') {
            if (!req.user.tenantId) {
                return (0, apiResponse_js_1.sendError)(res, 'Tenant record not found', 404);
            }
            filter.tenant = req.user.tenantId;
        }
        const receipts = await Receipt_js_1.Receipt.find(filter)
            .populate('tenant', 'name roomNumber mobileNumber')
            .populate('property', 'name address')
            .sort({ createdAt: -1 });
        return (0, apiResponse_js_1.sendSuccess)(res, 'Receipts fetched successfully', receipts);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getReceipts = getReceipts;
const getReceiptById = async (req, res) => {
    try {
        const { id } = req.params;
        const receipt = await Receipt_js_1.Receipt.findById(id)
            .populate('tenant', 'name roomNumber mobileNumber aadhaarNumber')
            .populate('property', 'name address propertyType')
            .populate('rentEntry');
        if (!receipt) {
            return (0, apiResponse_js_1.sendError)(res, 'Receipt not found', 404);
        }
        // Role security: tenant can only view own receipt
        if (req.user?.role === 'tenant' && receipt.tenant._id.toString() !== req.user.tenantId) {
            return (0, apiResponse_js_1.sendError)(res, 'Forbidden', 403);
        }
        return (0, apiResponse_js_1.sendSuccess)(res, 'Receipt details fetched successfully', receipt);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getReceiptById = getReceiptById;
