"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateJWT = void 0;
const jwt_js_1 = require("../utils/jwt.js");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return (0, apiResponse_js_1.sendError)(res, 'Authentication required. Missing token.', 401);
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = (0, jwt_js_1.verifyToken)(token);
        req.user = decoded;
        next();
    }
    catch (error) {
        return (0, apiResponse_js_1.sendError)(res, 'Invalid or expired token.', 401);
    }
};
exports.authenticateJWT = authenticateJWT;
