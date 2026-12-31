import { z } from "zod";

export const personalBestQuerySchema = z.object({
  mode: z.enum(["time", "word"]),
  length: z.coerce.number().int().positive(),
  contentType: z.literal("words").default("words"),
});
