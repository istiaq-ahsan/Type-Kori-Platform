import { z } from "zod";

export const drillQuerySchema = z.object({
  wordCount: z.coerce.number().int().min(10).max(100).optional().default(25),
});
