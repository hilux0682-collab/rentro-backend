import { z } from 'zod';

export const createElectricityReadingSchema = z.object({
  body: z.object({
    tenant: z.string().min(1, 'Tenant ID is required'),
    property: z.string().min(1, 'Property ID is required'),
    month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be format YYYY-MM'),
    previousReading: z.number().min(0),
    currentReading: z.number().min(0),
    ratePerUnit: z.number().min(0),
  }),
});
