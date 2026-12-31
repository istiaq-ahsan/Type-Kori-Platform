import { z } from "zod";

export const healthQuerySchema = z.object({}).strict();

export function validateHealthQuery(request, response, next) {
  const result = healthQuerySchema.safeParse(request.query);

  if (!result.success) {
    response.status(400).json({ error: "Invalid health request" });
    return;
  }

  next();
}
