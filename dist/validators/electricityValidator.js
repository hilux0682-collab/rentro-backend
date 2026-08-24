"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createElectricityReadingSchema = void 0;
const zod_1 = require("zod");
exports.createElectricityReadingSchema = zod_1.z.object({
    body: zod_1.z.object({
        tenant: zod_1.z.string().min(1, 'Tenant ID is required'),
        property: zod_1.z.string().min(1, 'Property ID is required'),
        month: zod_1.z.string().regex(/^\d{4}-\d{2}$/, 'Month must be format YYYY-MM'),
        previousReading: zod_1.z.number().min(0),
        currentReading: zod_1.z.number().min(0),
        ratePerUnit: zod_1.z.number().min(0),
    }),
});
