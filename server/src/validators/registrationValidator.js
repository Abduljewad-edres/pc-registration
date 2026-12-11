import { z } from 'zod';

const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;
const imageDataUrlRegex = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const ownerPhotoField = z
  .string()
  .trim()
  .max(4_000_000, 'Owner photo must be smaller than 3 MB')
  .regex(imageDataUrlRegex, 'Owner photo must be a valid JPEG, PNG, or WebP image')
  .nullable()
  .optional();

export const createSelfRegistrationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120).optional(),
  universityId: z.string().trim().min(3, 'University ID is required').max(50).optional(),
  phoneNumber: z.string().trim().regex(phoneRegex, 'Please provide a valid phone number').optional(),
  department: z.string().trim().min(2, 'Department is required').max(120).optional(),
  computerType: z.enum(['Laptop', 'Desktop'], {
    message: 'Computer type must be Laptop or Desktop',
  }),
  brand: z.string().trim().min(1, 'Computer brand is required').max(80),
  model: z.string().trim().min(1, 'Computer model is required').max(100),
  serialNumber: z
    .string()
    .trim()
    .min(3, 'Serial number must be at least 3 characters')
    .max(100),
  ownerPhoto: ownerPhotoField,
});

export const adminCreateRegistrationSchema = z.object({
  fullName: z.string().trim().min(2, 'Owner full name is required').max(120),
  universityId: z.string().trim().min(3, 'University ID is required').max(50),
  phoneNumber: z.string().trim().regex(phoneRegex, 'Please provide a valid phone number'),
  department: z.string().trim().min(2, 'Department is required').max(120),
  computerType: z.enum(['Laptop', 'Desktop'], {
    message: 'Computer type must be Laptop or Desktop',
  }),
  brand: z.string().trim().min(1, 'Computer brand is required').max(80),
  model: z.string().trim().min(1, 'Computer model is required').max(100),
  serialNumber: z
    .string()
    .trim()
    .min(3, 'Serial number must be at least 3 characters')
    .max(100),
  ownerPhoto: ownerPhotoField,
  approveImmediately: z.boolean().optional().default(true),
});

export const updateRegistrationSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  universityId: z.string().trim().min(3).max(50).optional(),
  phoneNumber: z.string().trim().regex(phoneRegex, 'Please provide a valid phone number').optional(),
  department: z.string().trim().min(2).max(120).optional(),
  computerType: z.enum(['Laptop', 'Desktop']).optional(),
  brand: z.string().trim().min(1).max(80).optional(),
  model: z.string().trim().min(1).max(100).optional(),
  serialNumber: z.string().trim().min(3).max(100).optional(),
  ownerPhoto: ownerPhotoField,
});

export const rejectRegistrationSchema = z.object({
  reason: z.string().trim().min(5, 'Rejection reason must be at least 5 characters').max(500),
});

export const changeStatusSchema = z.object({
  status: z.enum(['approved', 'suspended', 'deactivated', 'pending']),
  reason: z.string().trim().max(500).optional(),
});

export const correctionRequestSchema = z.object({
  message: z.string().trim().min(5, 'Please describe the correction needed (min 5 characters)').max(500),
  requestedFields: z.record(z.string(), z.string()).optional(),
});

export const resolveCorrectionSchema = z.object({
  status: z.enum(['resolved', 'dismissed']),
  adminNote: z.string().trim().max(500).optional(),
});

export const updateUserStatusSchema = z.object({
  accountStatus: z.enum(['active', 'suspended']),
});
