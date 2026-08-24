import { z } from 'zod';

export const createPropertySchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Property name must be at least 2 characters'),
    address: z.string().min(5, 'Address must be at least 5 characters'),
    propertyType: z.enum(['Apartment', 'Villa', 'PG', 'Commercial', 'Independent House']),
    totalRooms: z.number().min(1, 'Total rooms must be at least 1'),
  }),
});

export const updatePropertySchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    address: z.string().min(5).optional(),
    propertyType: z.enum(['Apartment', 'Villa', 'PG', 'Commercial', 'Independent House']).optional(),
    totalRooms: z.number().min(1).optional(),
  }),
});
