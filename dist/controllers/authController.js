"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.changePassword = exports.getMe = exports.tenantLogin = exports.ownerLogin = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const User_js_1 = require("../models/User.js");
const Tenant_js_1 = require("../models/Tenant.js");
const jwt_js_1 = require("../utils/jwt.js");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const ownerLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User_js_1.User.findOne({ email: email.toLowerCase(), role: 'owner' }).select('+password');
        if (!user || !user.password) {
            return (0, apiResponse_js_1.sendError)(res, 'Invalid credentials', 401);
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.password);
        if (!isMatch) {
            return (0, apiResponse_js_1.sendError)(res, 'Invalid credentials', 401);
        }
        const token = (0, jwt_js_1.generateToken)({
            userId: user._id.toString(),
            role: 'owner',
            email: user.email,
        });
        const userObj = user.toObject();
        delete userObj.password;
        return (0, apiResponse_js_1.sendSuccess)(res, 'Owner login successful', { user: userObj, token });
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.ownerLogin = ownerLogin;
const tenantLogin = async (req, res) => {
    try {
        const { mobileNumber, password } = req.body;
        const user = await User_js_1.User.findOne({ mobileNumber, role: 'tenant' }).select('+password');
        if (!user || !user.password) {
            return (0, apiResponse_js_1.sendError)(res, 'Invalid credentials. Please check your mobile number and password.', 401);
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.password);
        if (!isMatch) {
            return (0, apiResponse_js_1.sendError)(res, 'Invalid credentials', 401);
        }
        const tenant = await Tenant_js_1.Tenant.findOne({ user: user._id }).populate('property');
        const token = (0, jwt_js_1.generateToken)({
            userId: user._id.toString(),
            role: 'tenant',
            tenantId: tenant ? tenant._id.toString() : undefined,
            mobileNumber: user.mobileNumber,
        });
        const userObj = user.toObject();
        delete userObj.password;
        return (0, apiResponse_js_1.sendSuccess)(res, 'Tenant login successful', {
            user: userObj,
            tenant,
            token,
        });
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.tenantLogin = tenantLogin;
const getMe = async (req, res) => {
    try {
        if (!req.user) {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 401);
        }
        const user = await User_js_1.User.findById(req.user.userId);
        if (!user) {
            return (0, apiResponse_js_1.sendError)(res, 'User not found', 44);
        }
        let tenantData = null;
        if (user.role === 'tenant') {
            tenantData = await Tenant_js_1.Tenant.findOne({ user: user._id }).populate('property owner');
        }
        return (0, apiResponse_js_1.sendSuccess)(res, 'User profile fetched successfully', {
            user,
            tenant: tenantData,
        });
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.getMe = getMe;
const changePassword = async (req, res) => {
    try {
        if (!req.user) {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized', 401);
        }
        const { oldPassword, newPassword } = req.body;
        const user = await User_js_1.User.findById(req.user.userId).select('+password');
        if (!user || !user.password) {
            return (0, apiResponse_js_1.sendError)(res, 'User not found', 404);
        }
        const isMatch = await bcryptjs_1.default.compare(oldPassword, user.password);
        if (!isMatch) {
            return (0, apiResponse_js_1.sendError)(res, 'Incorrect current password', 400);
        }
        const salt = await bcryptjs_1.default.genSalt(10);
        user.password = await bcryptjs_1.default.hash(newPassword, salt);
        await user.save();
        return (0, apiResponse_js_1.sendSuccess)(res, 'Password changed successfully');
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, error.message || 'Server error', 500);
    }
};
exports.changePassword = changePassword;
