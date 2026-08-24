"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = void 0;
const apiResponse_js_1 = require("../utils/apiResponse.js");
const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return (0, apiResponse_js_1.sendError)(res, 'Unauthorized access.', 401);
        }
        if (!roles.includes(req.user.role)) {
            return (0, apiResponse_js_1.sendError)(res, 'Forbidden: You do not have permission to access this resource.', 403);
        }
        next();
    };
};
exports.requireRole = requireRole;
