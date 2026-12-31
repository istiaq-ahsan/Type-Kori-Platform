import * as validation from "./personal-bests.validation.js";
import * as service from "./personal-bests.service.js";

export function personalBest(request, response, next) {
  const result = validation.personalBestQuerySchema.safeParse(request.query);

  if (!result.success) {
    response.status(400).json({ error: "Invalid query" });
    return;
  }

  request.validated = result.data;
  service.getPersonalBest(request, response).catch(next);
}
