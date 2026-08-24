"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTenant = exports.updateTenant = exports.createTenant = exports.getTenantById = exports.getTenants = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const Tenant_js_1 = require("../models/Tenant.js");
const User_js_1 = require("../models/User.js");
const Property_js_1 = require("../models/Property.js");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const getTenants = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { status, propertyId } = req.query;
        const filter = { owner: req.user.userId };
        if (status)
            filter.status = status;
        if (propertyId)
            filter.property = propertyId;
        const tenants = await Tenant_js_1.Tenant.find(filter)
            .populate('property', 'name address propertyType')
            .sort({ createdAt: -1 });
        return (0, apiResponse_js_1.sendSuccess)(res, 'Tenants fetched successfully', tenants);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getTenants = getTenants;
const getTenantById = async (req, res) => {
    try {
        const { id } = req.params;
        // Tenant role can only view their own profile
        if (req.user?.role === 'tenant' && req.user.tenantId !== id) {
            return (0, apiResponse_js_1.sendError)(res, 'Forbidden', 403);
        }
        const tenant = await Tenant_js_1.Tenant.findById(id).populate('property owner', 'name email address mobileNumber');
        if (!tenant) {
            return (0, apiResponse_js_1.sendError)(res, 'Tenant not found', 404);
        }
        return (0, apiResponse_js_1.sendSuccess)(res, 'Tenant fetched successfully', tenant);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getTenantById = getTenantById;
const createTenant = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { name, mobileNumber, password, aadhaarNumber, property, roomNumber, monthlyRent, deposit, moveInDate, status = 'Active', } = req.body;
        // Check if mobile number already exists in User collection
        const existingUser = await User_js_1.User.findOne({ mobileNumber });
        if (existingUser) {
            return (0, apiResponse_js_1.sendError)(res, 'A tenant account with this mobile number already exists', 400);
        }
        // Verify property exists & belongs to owner
        const propDoc = await Property_js_1.Property.findOne({ _id: property, owner: req.user.userId });
        if (!propDoc) {
            return (0, apiResponse_js_1.sendError)(res, 'Property not found or unauthorized', 404);
        }
        // Hash password
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(password, salt);
        // Create User account
        const tenantUser = new User_js_1.User({
            name,
            mobileNumber,
            password: hashedPassword,
            role: 'tenant',
        });
        await tenantUser.save();
        // Create Tenant record
        const tenant = new Tenant_js_1.Tenant({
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
        tenantUser.tenantRef = tenant._id;
        await tenantUser.save();
        const populatedTenant = await Tenant_js_1.Tenant.findById(tenant._id).populate('property', 'name address propertyType');
        return (0, apiResponse_js_1.sendSuccess)(res, 'Tenant created successfully with login credentials', populatedTenant, 201);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.createTenant = createTenant;
const updateTenant = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { id } = req.params;
        const tenant = await Tenant_js_1.Tenant.findOne({ _id: id, owner: req.user.userId });
        if (!tenant) {
            return (0, apiResponse_js_1.sendError)(res, 'Tenant not found or unauthorized', 404);
        }
        // Update tenant fields
        Object.assign(tenant, req.body);
        await tenant.save();
        // Sync User name and mobile if changed
        if (tenant.user) {
            await User_js_1.User.findByIdAndUpdate(tenant.user, {
                name: tenant.name,
                mobileNumber: tenant.mobileNumber,
            });
        }
        const updatedTenant = await Tenant_js_1.Tenant.findById(id).populate('property', 'name address propertyType');
        return (0, apiResponse_js_1.sendSuccess)(res, 'Tenant updated successfully', updatedTenant);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.updateTenant = updateTenant;
const deleteTenant = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { id } = req.params;
        const tenant = await Tenant_js_1.Tenant.findOne({ _id: id, owner: req.user.userId });
        if (!tenant) {
            return (0, apiResponse_js_1.sendError)(res, 'Tenant not found or unauthorized', 404);
        }
        // Delete associated User account
        if (tenant.user) {
            await User_js_1.User.findByIdAndDelete(tenant.user);
        }
        await Tenant_js_1.Tenant.findByIdAndDelete(id);
        return (0, apiResponse_js_1.sendSuccess)(res, 'Tenant and user account deleted successfully');
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.deleteTenant = deleteTenant;
