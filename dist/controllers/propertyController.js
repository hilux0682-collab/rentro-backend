"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProperty = exports.updateProperty = exports.createProperty = exports.getPropertyById = exports.getProperties = void 0;
const Property_js_1 = require("../models/Property.js");
const Tenant_js_1 = require("../models/Tenant.js");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const getProperties = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const properties = await Property_js_1.Property.find({ owner: req.user.userId }).sort({ createdAt: -1 });
        // Attach occupied room count
        const propertyListWithStats = await Promise.all(properties.map(async (prop) => {
            const occupiedRooms = await Tenant_js_1.Tenant.countDocuments({ property: prop._id, status: 'Active' });
            return {
                ...prop.toObject(),
                occupiedRooms,
                vacantRooms: Math.max(0, prop.totalRooms - occupiedRooms),
            };
        }));
        return (0, apiResponse_js_1.sendSuccess)(res, 'Properties fetched successfully', propertyListWithStats);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getProperties = getProperties;
const getPropertyById = async (req, res) => {
    try {
        const { id } = req.params;
        const property = await Property_js_1.Property.findById(id);
        if (!property) {
            return (0, apiResponse_js_1.sendError)(res, 'Property not found', 404);
        }
        const occupiedRooms = await Tenant_js_1.Tenant.countDocuments({ property: property._id, status: 'Active' });
        const tenants = await Tenant_js_1.Tenant.find({ property: property._id });
        return (0, apiResponse_js_1.sendSuccess)(res, 'Property details fetched successfully', {
            ...property.toObject(),
            occupiedRooms,
            vacantRooms: Math.max(0, property.totalRooms - occupiedRooms),
            tenants,
        });
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getPropertyById = getPropertyById;
const createProperty = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { name, address, propertyType, totalRooms } = req.body;
        const property = new Property_js_1.Property({
            name,
            address,
            propertyType,
            totalRooms,
            owner: req.user.userId,
        });
        await property.save();
        return (0, apiResponse_js_1.sendSuccess)(res, 'Property created successfully', property, 201);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.createProperty = createProperty;
const updateProperty = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { id } = req.params;
        const property = await Property_js_1.Property.findOne({ _id: id, owner: req.user.userId });
        if (!property) {
            return (0, apiResponse_js_1.sendError)(res, 'Property not found or unauthorized', 404);
        }
        Object.assign(property, req.body);
        await property.save();
        return (0, apiResponse_js_1.sendSuccess)(res, 'Property updated successfully', property);
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.updateProperty = updateProperty;
const deleteProperty = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'owner') {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 403);
        }
        const { id } = req.params;
        const property = await Property_js_1.Property.findOne({ _id: id, owner: req.user.userId });
        if (!property) {
            return (0, apiResponse_js_1.sendError)(res, 'Property not found or unauthorized', 404);
        }
        const activeTenants = await Tenant_js_1.Tenant.countDocuments({ property: id, status: 'Active' });
        if (activeTenants > 0) {
            return (0, apiResponse_js_1.sendError)(res, `Cannot delete property with ${activeTenants} active tenant(s). Reassign or delete tenants first.`, 400);
        }
        await Property_js_1.Property.findByIdAndDelete(id);
        return (0, apiResponse_js_1.sendSuccess)(res, 'Property deleted successfully');
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.deleteProperty = deleteProperty;
