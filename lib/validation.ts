import { z } from "zod";

/** Shared Zod schemas — used by API routes (server) and forms (client). */

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email: z.email("Enter a valid email").max(120),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password needs a letter")
    .regex(/\d/, "Password needs a number"),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const updateUserSchema = z.object({
  id: z.uuid(),
  role: z.enum(["user", "admin"]).optional(),
  disabled: z.boolean().optional(),
});

export const signatureSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("text"),
    name: z.string().trim().min(3).max(80),
    value: z.string().min(4, "Pattern must be at least 4 characters").max(500),
    severity: z.enum(["low", "medium", "high", "critical"]),
  }),
  z.object({
    kind: z.literal("sha256"),
    name: z.string().trim().min(3).max(80),
    value: z.string().regex(/^[a-fA-F0-9]{64}$/, "SHA-256 must be 64 hex characters"),
    severity: z.enum(["low", "medium", "high", "critical"]),
  }),
]);

export const deleteSignatureSchema = z.object({ id: z.uuid() });

/** First readable error message from a failed parse. */
export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Invalid input";
}
