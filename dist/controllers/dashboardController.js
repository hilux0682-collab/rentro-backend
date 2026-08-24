"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTenantDashboard = exports.getOwnerDashboard = void 0;
const Property_js_1 = require("../models/Property.js");
const Tenant_js_1 = require("../models/Tenant.js");
const RentEntry_js_1 = require("../models/RentEntry.js");
const ElectricityReading_js_1 = require("../models/ElectricityReading.js");
const Receipt_js_1 = require("../models/Receipt.js");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const getOwnerDashboard = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const currentMonth = new Date().toISOString().slice(0, 7);
        // 1. Total Properties
        const properties = await Property_js_1.Property.find({ owner: req.user.userId });
        const totalProperties = properties.length;
        const totalCapacity = properties.reduce((acc, prop) => acc + (prop.totalRooms || 0), 0);
        // 2. Total Tenants & Occupied Rooms
        const activeTenantsCount = await Tenant_js_1.Tenant.countDocuments({ owner: req.user.userId, status: 'Active' });
        const totalTenantsCount = await Tenant_js_1.Tenant.countDocuments({ owner: req.user.userId });
        const occupiedRooms = activeTenantsCount;
        const vacantRooms = Math.max(0, totalCapacity - occupiedRooms);
        // 3. Pending Rent Calculation
        const pendingRentEntries = await RentEntry_js_1.RentEntry.find({ status: { $in: ['Pending', 'Partial'] } });
        const pendingRent = pendingRentEntries.reduce((acc, entry) => {
            const remaining = entry.totalAmount - (entry.paidAmount || 0);
            return acc + (remaining > 0 ? remaining : 0);
        }, 0);
        // 4. This Month Collection
        const thisMonthRentEntries = await RentEntry_js_1.RentEntry.find({ month: currentMonth });
        const thisMonthCollection = thisMonthRentEntries.reduce((acc, entry) => acc + (entry.paidAmount || 0), 0);
        // Recent Pending Rent List for Quick Action Card
        const pendingTenants = await RentEntry_js_1.RentEntry.find({ status: { $in: ['Pending', 'Partial'] } })
            .populate('tenant', 'name roomNumber mobileNumber')
            .populate('property', 'name')
            .limit(5)
            .sort({ dueDate: 1 });
        return (0, apiResponse_js_1.sendSuccess)(res, 'Owner dashboard stats fetched successfully', {
            totalProperties,
            totalTenants: totalTenantsCount,
            occupiedRooms,
            vacantRooms,
            pendingRent,
            thisMonthCollection,
            pendingTenants,
        });
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getOwnerDashboard = getOwnerDashboard;
const getTenantDashboard = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'tenant' || !req.user.tenantId) {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized or missing tenant profile', 403);
        }
        const tenant = await Tenant_js_1.Tenant.findById(req.user.tenantId).populate('property owner', 'name email address mobileNumber');
        if (!tenant) {
            return (0, apiResponse_js_1.sendError)(res, 'Tenant record not found', 404);
        }
        const currentMonth = new Date().toISOString().slice(0, 7);
        // Current Month Rent
        const currentRentEntry = await RentEntry_js_1.RentEntry.findOne({ tenant: tenant._id, month: currentMonth });
        // Latest Electricity Reading
        const latestElectricity = await ElectricityReading_js_1.ElectricityReading.findOne({ tenant: tenant._id }).sort({ month: -1 });
        // Payment History (last 5)
        const paymentHistory = await RentEntry_js_1.RentEntry.find({ tenant: tenant._id }).sort({ month: -1 }).limit(5);
        // Receipts (last 5)
        const recentReceipts = await Receipt_js_1.Receipt.find({ tenant: tenant._id }).sort({ createdAt: -1 }).limit(5);
        return (0, apiResponse_js_1.sendSuccess)(res, 'Tenant dashboard fetched successfully', {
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
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getTenantDashboard = getTenantDashboard;
