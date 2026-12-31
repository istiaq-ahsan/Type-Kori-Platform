import * as validation from "./stats.validation.js";
import * as service from "./stats.service.js";

export function stats(request, response, next) {
  const result = validation.statsQuerySchema.safeParse(request.query);

  if (!result.success) {
    response.status(400).json({ error: "Invalid query" });
    return;
  }

  request.validated = result.data;
  service.getStats(request, response).catch(next);
}

export function weakKeys(request, response, next) {
  service.getWeakKeys(request, response).catch(next);
}
