import { z } from 'zod';

const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;

export const registerUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  universityId: z.string().trim().min(3, 'University ID is required').max(50),
  email: z.string().trim().email('Please provide a valid email address').max(120),
  phoneNumber: z
    .string()
    .trim()
    .regex(phoneRegex, 'Please provide a valid phone number'),
  department: z.string().trim().min(2, 'Department is required').max(120),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or University ID is required').optional(),
  email: z.string().trim().optional(),
  password: z.string().min(1, 'Password is required'),
}).refine((data) => Boolean(data.identifier || data.email), {
  message: 'Email or University ID is required',
  path: ['identifier'],
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(120).optional(),
  phoneNumber: z.string().trim().regex(phoneRegex, 'Please provide a valid phone number').optional(),
  department: z.string().trim().min(2).max(120).optional(),
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100).optional(),
});
