import { z } from "zod";

export const statsQuerySchema = z.object({
  days: z.enum(["7", "30", "90"]).optional().default("30"),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});
