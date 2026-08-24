import { z } from 'zod';

export const createTenantSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    mobileNumber: z.string().min(10, 'Mobile number must be at least 10 digits'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    aadhaarNumber: z.string().min(12, 'Aadhaar number must be 12 digits'),
    property: z.string().min(1, 'Property ID is required'),
    roomNumber: z.string().min(1, 'Room number is required'),
    monthlyRent: z.number().min(0, 'Monthly rent must be positive'),
    deposit: z.number().min(0, 'Deposit must be non-negative'),
    moveInDate: z.string().or(z.date()),
    status: z.enum(['Active', 'Inactive', 'Moved Out']).default('Active'),
  }),
});

export const updateTenantSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    mobileNumber: z.string().min(10).optional(),
    aadhaarNumber: z.string().min(12).optional(),
    property: z.string().optional(),
    roomNumber: z.string().optional(),
    monthlyRent: z.number().min(0).optional(),
    deposit: z.number().min(0).optional(),
    moveInDate: z.string().or(z.date()).optional(),
    status: z.enum(['Active', 'Inactive', 'Moved Out']).optional(),
  }),
});
