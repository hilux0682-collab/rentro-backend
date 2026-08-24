import { z } from 'zod';

export const createRentEntrySchema = z.object({
  body: z.object({
    tenant: z.string().min(1, 'Tenant ID is required'),
    property: z.string().min(1, 'Property ID is required'),
    month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be format YYYY-MM'),
    rentAmount: z.number().min(0),
    electricityBill: z.number().min(0).default(0),
    dueDate: z.string().or(z.date()),
    status: z.enum(['Paid', 'Pending', 'Partial']).default('Pending'),
    paidAmount: z.number().min(0).default(0),
    paymentDate: z.string().or(z.date()).optional(),
    paymentMethod: z.enum(['UPI', 'Bank Transfer', 'Cash', 'Cheque', 'Card']).optional(),
    remarks: z.string().optional(),
  }),
});

export const updateRentStatusSchema = z.object({
  body: z.object({
    status: z.enum(['Paid', 'Pending', 'Partial']),
    paidAmount: z.number().min(0).optional(),
    paymentDate: z.string().or(z.date()).optional(),
    paymentMethod: z.enum(['UPI', 'Bank Transfer', 'Cash', 'Cheque', 'Card']).optional(),
    remarks: z.string().optional(),
  }),
});
