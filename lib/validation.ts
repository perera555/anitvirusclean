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

const severity = z.enum(["low", "medium", "high", "critical"]);

const threatSchema = z.object({
  name: z.string().max(120),
  type: z.enum(["signature", "heuristic", "hash"]),
  severity,
  description: z.string().max(300),
  removed: z.boolean(),
  file: z.string().max(1000).optional(),
});

export const scanReportSchema = z.object({
  reports: z
    .array(
      z.object({
        kind: z.enum(["file", "folder"]),
        fileName: z.string().min(1).max(500),
        size: z.number().int().nonnegative(),
        files: z.number().int().nonnegative().optional(),
        sha256: z.string().regex(/^([a-f0-9]{64})?$/),
        status: z.enum(["clean", "cleaned", "quarantined"]),
        threats: z.array(threatSchema).max(1000),
        durationMs: z.number().int().nonnegative(),
      }),
    )
    .min(1)
    .max(20),
});

/** First readable error message from a failed parse. */
export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Invalid input";
}
