import { z } from "zod";

export const startSchema = z.object({
  mode: z.enum(["time", "word"]),
  drill: z.boolean().optional(),
  source: z.enum(["PRACTICE", "GAME"]).optional(),
  paused: z.boolean().optional(),
  durationSeconds: z
    .number()
    .int()
    .refine((value) => [15, 30, 60, 120].includes(value))
    .optional(),
  wordCount: z
    .number()
    .int()
    .refine((value) => [10, 25, 50, 100].includes(value))
    .optional(),
}).superRefine((value, context) => {
  if (value.mode === "time" && value.durationSeconds === undefined) {
    context.addIssue({
      code: "custom",
      message: "durationSeconds is required for time mode",
      path: ["durationSeconds"],
    });
  }
  if (value.mode === "word" && value.wordCount === undefined) {
    context.addIssue({
      code: "custom",
      message: "wordCount is required for word mode",
      path: ["wordCount"],
    });
  }
});

export const keystrokeSchema = z.object({
  key: z.string().min(1).max(16),
  timestamp: z.number().finite(),
  position: z.number().int().nonnegative(),
  expectedKey: z.string().min(1).max(16).optional(),
});

export const finishSchema = z.object({
  sessionToken: z.string().min(1),
  keystrokes: z.array(keystrokeSchema).min(1).max(10000),
  finishedAt: z.number().finite(),
  finishedReason: z.enum(["time", "text"]),
  timezone: z.string().max(64).optional(),
  paused: z.boolean().optional(),
});

export const guestImportSchema = z.object({
  results: z
    .array(
      z.object({
        clientId: z.string().uuid(),
        source: z.enum(["PRACTICE", "GAME", "DAILY", "RACE"]),
        mode: z.string().min(1).max(64),
        wpm: z.number().finite().nonnegative().max(1000),
        rawWpm: z.number().finite().nonnegative().max(1000),
        accuracy: z.number().finite().min(0).max(100),
        consistency: z.number().finite().min(0).max(100),
        durationMs: z.number().int().nonnegative().max(86400000),
        createdAt: z.string().datetime(),
      }),
    )
    .min(1)
    .max(100),
});
