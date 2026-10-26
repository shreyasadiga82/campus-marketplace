import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z
    .string()
    .email('Please enter a valid email address')
    .refine(
      (val) => val.includes('.edu') || val.includes('.ac.in') || val.includes('@campus') || val.includes('.edu.'),
      {
        message: 'Please use an authorized college email address (e.g. @college.edu or @campus.ac.in)',
      }
    ),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  collegeName: z.string().min(2, 'College name is required'),
  phone: z.string().min(10, 'Enter a valid 10-digit phone number').optional().or(z.literal('')),
});

export type RegisterFormData = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid college email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const otpSchema = z.object({
  otp: z.string().length(6, 'OTP must be exactly 6 digits').regex(/^\d+$/, 'OTP must be numbers only'),
});

export type OtpFormData = z.infer<typeof otpSchema>;

export const profileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().min(10, 'Enter valid phone number').optional().or(z.literal('')),
  collegeName: z.string().min(2, 'College name is required'),
  studentId: z.string().optional().or(z.literal('')),
});

export type ProfileFormData = z.infer<typeof profileSchema>;

export const listingSchema = z.object({
  title: z.string().min(4, 'Title must be at least 4 characters').max(80, 'Title is too long'),
  description: z.string().min(15, 'Please provide a descriptive explanation (at least 15 chars)'),
  categoryId: z.string().min(1, 'Please select a category'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  originalPrice: z.coerce.number().positive('Original price must be positive').optional(),
  condition: z.enum(['Brand New', 'Like New', 'Good', 'Fair'], {
    message: 'Please select item condition',
  }),
  meetupLocation: z.string().min(2, 'Preferred campus meetup location is required'),
  meetupNotes: z.string().optional(),
  contactPhone: z.string().optional(),
  images: z
    .array(z.string().min(1))
    .min(3, 'At least 3 clear images of the product are required for verification'),
});

export type ListingFormData = z.infer<typeof listingSchema>;

export const reportSchema = z.object({
  reason: z.enum(
    ['Fake product', 'Incorrect information', 'Inappropriate content', 'Scam', 'Duplicate listing', 'Other'],
    { message: 'Please select a reason' }
  ),
  details: z.string().min(10, 'Please provide details for the report (at least 10 chars)'),
});

export type ReportFormData = z.infer<typeof reportSchema>;

export const returnRequestSchema = z.object({
  reason: z.string().min(15, 'Please describe the return reason in detail (at least 15 chars)'),
});

export type ReturnRequestFormData = z.infer<typeof returnRequestSchema>;

export const meetupSchema = z.object({
  location: z.string().min(3, 'Location is required'),
  date: z.string().min(1, 'Date is required'),
  time: z.string().min(1, 'Time is required'),
  notes: z.string().optional(),
});

export type MeetupFormData = z.infer<typeof meetupSchema>;
