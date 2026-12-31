import * as validation from "./drills.validation.js";
import * as service from "./drills.service.js";

export function drill(request, response, next) {
  const result = validation.drillQuerySchema.safeParse(request.query);

  if (!result.success) {
    response.status(400).json({ error: "Invalid query" });
    return;
  }

  request.validated = result.data;
  service.getDrill(request, response).catch(next);
}
