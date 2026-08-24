"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateRentStatusSchema = exports.createRentEntrySchema = void 0;
const zod_1 = require("zod");
exports.createRentEntrySchema = zod_1.z.object({
    body: zod_1.z.object({
        tenant: zod_1.z.string().min(1, 'Tenant ID is required'),
        property: zod_1.z.string().min(1, 'Property ID is required'),
        month: zod_1.z.string().regex(/^\d{4}-\d{2}$/, 'Month must be format YYYY-MM'),
        rentAmount: zod_1.z.number().min(0),
        electricityBill: zod_1.z.number().min(0).default(0),
        dueDate: zod_1.z.string().or(zod_1.z.date()),
        status: zod_1.z.enum(['Paid', 'Pending', 'Partial']).default('Pending'),
        paidAmount: zod_1.z.number().min(0).default(0),
        paymentDate: zod_1.z.string().or(zod_1.z.date()).optional(),
        paymentMethod: zod_1.z.enum(['UPI', 'Bank Transfer', 'Cash', 'Cheque', 'Card']).optional(),
        remarks: zod_1.z.string().optional(),
    }),
});
exports.updateRentStatusSchema = zod_1.z.object({
    body: zod_1.z.object({
        status: zod_1.z.enum(['Paid', 'Pending', 'Partial']),
        paidAmount: zod_1.z.number().min(0).optional(),
        paymentDate: zod_1.z.string().or(zod_1.z.date()).optional(),
        paymentMethod: zod_1.z.enum(['UPI', 'Bank Transfer', 'Cash', 'Cheque', 'Card']).optional(),
        remarks: zod_1.z.string().optional(),
    }),
});
