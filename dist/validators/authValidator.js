"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.changePasswordSchema = exports.tenantLoginSchema = exports.ownerLoginSchema = void 0;
const zod_1 = require("zod");
exports.ownerLoginSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email('Invalid email address'),
        password: zod_1.z.string().min(6, 'Password must be at least 6 characters'),
    }),
});
exports.tenantLoginSchema = zod_1.z.object({
    body: zod_1.z.object({
        mobileNumber: zod_1.z.string().min(10, 'Mobile number must be at least 10 digits'),
        password: zod_1.z.string().min(6, 'Password must be at least 6 characters'),
    }),
});
exports.changePasswordSchema = zod_1.z.object({
    body: zod_1.z.object({
        oldPassword: zod_1.z.string().min(1, 'Old password is required'),
        newPassword: zod_1.z.string().min(6, 'New password must be at least 6 characters'),
    }),
});
