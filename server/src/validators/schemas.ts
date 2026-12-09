import { z } from 'zod';

export const COMPLAINT_CATEGORIES = [
  'Road Issues',
  'Street Light Problems',
  'Water Supply Issues',
  'Drainage & Sanitation',
  'Waste Management',
  'Public Facilities',
  'Other',
] as const;

export const COMPLAINT_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
] as const;

export const COMPLAINT_PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'] as const;

export const CORROBORATION_RESPONSE_TYPES = [
  'I_FACE_THIS_TOO',
  'I_HAVE_SEEN_THIS_ISSUE',
  'I_LIVE_NEARBY',
] as const;

export const VERIFICATION_STATUS_VALUES = [
  'AWAITING_COMMUNITY_INPUT',
  'COMMUNITY_CORROBORATED',
  'FIELD_VERIFICATION_REQUIRED',
  'OFFICIALLY_VERIFIED',
] as const;

export const INSPECTION_FINDINGS = [
  'CONFIRMED',
  'PARTIALLY_CONFIRMED',
  'NOT_FOUND',
] as const;

export const OFFICIAL_VERIFICATION_DECISIONS = [
  'OFFICIALLY_VERIFIED',
  'REINSPECTION_REQUESTED',
  'INCONCLUSIVE',
] as const;

export const DEPARTMENTS = [
  'Road Maintenance',
  'Water Supply',
  'Sanitation',
  'Street Lighting',
  'Waste Management',
  'Public Facilities',
  'Administration',
] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100, 'Full name too long'),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  mobile: z.string().trim().regex(/^[0-9]{10}$/, 'Mobile number must be a valid 10-digit number'),
  address: z.string().trim().min(5, 'Address must be at least 5 characters').max(300, 'Address is too long'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or Mobile number is required'),
  password: z.string().min(1, 'Password is required'),
});

const priorityField = z.preprocess(
  (val) => {
    if (val === '' || val === undefined || val === null) return undefined;
    return typeof val === 'string' ? val.trim().toUpperCase() : val;
  },
  z.enum(COMPLAINT_PRIORITIES, {
    errorMap: () => ({ message: 'Priority must be HIGH, MEDIUM, or LOW' }),
  })
);

export const complaintCreateSchema = z.object({
  category: z.enum(COMPLAINT_CATEGORIES, {
    errorMap: () => ({ message: 'Please select a valid complaint category' }),
  }),
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(150, 'Title cannot exceed 150 characters'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000, 'Description cannot exceed 2000 characters'),
  location: z.string().trim().min(4, 'Location must be at least 4 characters').max(250, 'Location cannot exceed 250 characters'),
  priority: priorityField.default('MEDIUM'),
  latitude: z.preprocess((val) => (val === '' || val === undefined ? undefined : Number(val)), z.number().optional()),
  longitude: z.preprocess((val) => (val === '' || val === undefined ? undefined : Number(val)), z.number().optional()),
});

export const updateStatusSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES, {
    errorMap: () => ({ message: 'Invalid complaint status' }),
  }),
  priority: priorityField.optional(),
  remarks: z.string().trim().max(500, 'Remarks cannot exceed 500 characters').optional(),
});

export const updatePrioritySchema = z.object({
  priority: z.preprocess(
    (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
    z.enum(COMPLAINT_PRIORITIES, {
      errorMap: () => ({ message: 'Priority must be HIGH, MEDIUM, or LOW' }),
    })
  ),
  remarks: z.string().trim().max(500, 'Remarks cannot exceed 500 characters').optional(),
});

export const assignComplaintSchema = z.object({
  assignedDepartment: z.string().trim().min(2, 'Department is required').max(100),
  assignedStaff: z.string().trim().min(2, 'Staff name is required').max(100),
  priority: priorityField.optional(),
  remarks: z.string().trim().max(500).optional(),
});

export const feedbackSchema = z.object({
  rating: z.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
  comment: z.string().trim().max(500, 'Comment cannot exceed 500 characters').optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  mobile: z.string().trim().regex(/^[0-9]{10}$/, 'Mobile number must be a valid 10-digit number'),
  address: z.string().trim().min(5, 'Address must be at least 5 characters').max(300),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

const optionalCoordinate = (min: number, max: number, label: string) =>
  z.preprocess(
    (val) => (val === '' || val === undefined || val === null ? undefined : Number(val)),
    z.number().min(min, `${label} out of range`).max(max, `${label} out of range`).optional()
  );

export const corroborateSchema = z.object({
  responseType: z.preprocess(
    (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
    z.enum(CORROBORATION_RESPONSE_TYPES, {
      errorMap: () => ({
        message: 'Response type must be I_FACE_THIS_TOO, I_HAVE_SEEN_THIS_ISSUE, or I_LIVE_NEARBY',
      }),
    })
  ),
});

export const supportingEvidenceSchema = z.object({
  explanation: z
    .string()
    .trim()
    .min(10, 'Explanation must be at least 10 characters')
    .max(1000, 'Explanation cannot exceed 1000 characters'),
  observedAt: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Please provide a valid observation date and time')
    .refine(
      (v) => new Date(v).getTime() <= Date.now() + 15 * 60 * 1000,
      'Observation time cannot be in the future'
    ),
  landmark: z.string().trim().max(250, 'Landmark cannot exceed 250 characters').optional(),
  latitude: optionalCoordinate(-90, 90, 'Latitude'),
  longitude: optionalCoordinate(-180, 180, 'Longitude'),
});

export const assignInspectionSchema = z.object({
  staffId: z.string().trim().min(1, 'Authorised field staff member is required'),
  assignmentNotes: z.string().trim().max(500, 'Notes cannot exceed 500 characters').optional(),
});

export const submitInspectionFindingSchema = z.object({
  finding: z.preprocess(
    (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
    z.enum(INSPECTION_FINDINGS, {
      errorMap: () => ({
        message: 'Finding must be CONFIRMED, PARTIALLY_CONFIRMED, or NOT_FOUND',
      }),
    })
  ),
  inspectionNotes: z
    .string()
    .trim()
    .min(10, 'Inspection notes must be at least 10 characters')
    .max(1500, 'Inspection notes cannot exceed 1500 characters'),
  inspectedAt: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || !Number.isNaN(Date.parse(v)),
      'Please provide a valid inspection date and time'
    ),
  latitude: optionalCoordinate(-90, 90, 'Latitude'),
  longitude: optionalCoordinate(-180, 180, 'Longitude'),
});

export const officialVerificationSchema = z.object({
  decision: z.preprocess(
    (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
    z.enum(OFFICIAL_VERIFICATION_DECISIONS, {
      errorMap: () => ({
        message: 'Decision must be OFFICIALLY_VERIFIED, REINSPECTION_REQUESTED, or INCONCLUSIVE',
      }),
    })
  ),
  remarks: z
    .string()
    .trim()
    .min(8, 'Official verification remarks (at least 8 characters) are required')
    .max(1000, 'Remarks cannot exceed 1000 characters'),
  inspectionId: z.string().trim().optional(),
});
