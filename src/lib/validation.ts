import bcrypt from "bcryptjs";
import { z } from "zod";

const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters")
  .refine((value) => !bcrypt.truncates(value), "Password exceeds 72 bytes");
export const registerSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  password: passwordSchema,
});

const time = z.iso.time({ precision: -1 });
export const appointmentFields = z
  .object({
    appointmentName: z.string().trim().min(1).max(150),
    doctorId: z.string().min(1),
    appointmentDate: z.iso.date().refine((date) => !date.startsWith("0000")),
    appointmentStartTime: time,
    appointmentEndTime: time,
    notes: z.string().max(5000).optional(),
  })
  .strict();
export const appointmentSchema = appointmentFields.refine(
  (value) => value.appointmentEndTime > value.appointmentStartTime,
  "End time must be after start time",
);
export const appointmentUpdateSchema = z.union([
  z.object({ status: z.enum(["completed", "cancelled"]) }).strict(),
  appointmentFields.partial().refine((value) => Object.keys(value).length > 0),
]);

export const healthCheckSchema = z.object({
  title: z.string().min(1, "Title is required"),
  icon: z.string().optional(),
  date: z.union([z.iso.date(), z.iso.datetime({ offset: true })]),
  progress: z.number().int().min(0).max(100),
  color: z.string().min(1, "Color is required"),
});

export const healthCheckUpdateSchema = z.object({
  title: z.string().optional(),
  icon: z.string().optional(),
  date: z.union([z.iso.date(), z.iso.datetime({ offset: true })]).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  color: z.string().optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  currentPassword: z.string().optional(),
  newPassword: passwordSchema.optional(),
});

export const userCreateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: passwordSchema,
  role: z.enum(["user", "doctor", "admin"]).optional(),
  specialty: z.string().optional(),
});

export const userUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(["user", "doctor", "admin"]).optional(),
  specialty: z.string().optional(),
});
