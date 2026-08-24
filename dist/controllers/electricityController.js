"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getElectricityReadings = exports.createOrUpdateElectricityReading = void 0;
const ElectricityReading_js_1 = require("../models/ElectricityReading.js");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const createOrUpdateElectricityReading = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { tenant: tenantId, property: propertyId, month, previousReading, currentReading, ratePerUnit } = req.body;
        if (currentReading < previousReading) {
            return (0, apiResponse_js_1.sendError)(res, 'Current reading cannot be less than previous reading', 400);
        }
        const unitsConsumed = currentReading - previousReading;
        const totalBill = Math.round(unitsConsumed * ratePerUnit * 100) / 100;
        let reading = await ElectricityReading_js_1.ElectricityReading.findOne({ tenant: tenantId, month });
        if (reading) {
            reading.previousReading = previousReading;
            reading.currentReading = currentReading;
            reading.unitsConsumed = unitsConsumed;
            reading.ratePerUnit = ratePerUnit;
            reading.totalBill = totalBill;
            reading.property = propertyId;
            await reading.save();
        }
        else {
            reading = new ElectricityReading_js_1.ElectricityReading({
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
        const populated = await ElectricityReading_js_1.ElectricityReading.findById(reading._id).populate('tenant property', 'name roomNumber address');
        return (0, apiResponse_js_1.sendSuccess)(res, 'Electricity reading recorded successfully', populated, 201);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.createOrUpdateElectricityReading = createOrUpdateElectricityReading;
const getElectricityReadings = async (req, res) => {
    try {
        const { tenantId, month } = req.query;
        const filter = {};
        if (req.user?.role === 'tenant') {
            if (!req.user.tenantId) {
                return (0, apiResponse_js_1.sendError)(res, 'Tenant record not found', 404);
            }
            filter.tenant = req.user.tenantId;
        }
        else if (tenantId) {
            filter.tenant = tenantId;
        }
        if (month) {
            filter.month = month;
        }
        const readings = await ElectricityReading_js_1.ElectricityReading.find(filter)
            .populate('tenant', 'name roomNumber mobileNumber')
            .populate('property', 'name address')
            .sort({ month: -1, createdAt: -1 });
        return (0, apiResponse_js_1.sendSuccess)(res, 'Electricity readings fetched successfully', readings);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getElectricityReadings = getElectricityReadings;
