import "dotenv/config";
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z
    .string()
    .min(32)
    .refine(
      (value) => !value.includes("replace-with"),
      "JWT_SECRET must be configured",
    ),
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_ID: z.string().min(1),
});

export const env = envSchema.parse(process.env);
