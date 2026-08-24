"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateTenantSchema = exports.createTenantSchema = void 0;
const zod_1 = require("zod");
exports.createTenantSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(2, 'Name must be at least 2 characters'),
        mobileNumber: zod_1.z.string().min(10, 'Mobile number must be at least 10 digits'),
        password: zod_1.z.string().min(6, 'Password must be at least 6 characters'),
        aadhaarNumber: zod_1.z.string().min(12, 'Aadhaar number must be 12 digits'),
        property: zod_1.z.string().min(1, 'Property ID is required'),
        roomNumber: zod_1.z.string().min(1, 'Room number is required'),
        monthlyRent: zod_1.z.number().min(0, 'Monthly rent must be positive'),
        deposit: zod_1.z.number().min(0, 'Deposit must be non-negative'),
        moveInDate: zod_1.z.string().or(zod_1.z.date()),
        status: zod_1.z.enum(['Active', 'Inactive', 'Moved Out']).default('Active'),
    }),
});
exports.updateTenantSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(2).optional(),
        mobileNumber: zod_1.z.string().min(10).optional(),
        aadhaarNumber: zod_1.z.string().min(12).optional(),
        property: zod_1.z.string().optional(),
        roomNumber: zod_1.z.string().optional(),
        monthlyRent: zod_1.z.number().min(0).optional(),
        deposit: zod_1.z.number().min(0).optional(),
        moveInDate: zod_1.z.string().or(zod_1.z.date()).optional(),
        status: zod_1.z.enum(['Active', 'Inactive', 'Moved Out']).optional(),
    }),
});
