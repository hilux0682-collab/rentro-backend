"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePropertySchema = exports.createPropertySchema = void 0;
const zod_1 = require("zod");
exports.createPropertySchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(2, 'Property name must be at least 2 characters'),
        address: zod_1.z.string().min(5, 'Address must be at least 5 characters'),
        propertyType: zod_1.z.enum(['Apartment', 'Villa', 'PG', 'Commercial', 'Independent House']),
        totalRooms: zod_1.z.number().min(1, 'Total rooms must be at least 1'),
    }),
});
exports.updatePropertySchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(2).optional(),
        address: zod_1.z.string().min(5).optional(),
        propertyType: zod_1.z.enum(['Apartment', 'Villa', 'PG', 'Commercial', 'Independent House']).optional(),
        totalRooms: zod_1.z.number().min(1).optional(),
    }),
});
