import * as validation from "./sessions.validation.js";
import * as service from "./sessions.service.js";

function validate(schema, request, response) {
  const result = schema.safeParse(request.body);

  if (!result.success) {
    response.status(400).json({
      error: "Invalid request",
      details: result.error.flatten(),
    });
    return false;
  }

  request.validated = result.data;
  return true;
}

export function start(request, response, next) {
  if (!validate(validation.startSchema, request, response)) {
    return;
  }
  service.startSession(request, response).catch(next);
}

export function finish(request, response, next) {
  if (!validate(validation.finishSchema, request, response)) {
    return;
  }
  service.finishSession(request, response).catch(next);
}

export function importGuestResults(request, response, next) {
  if (!validate(validation.guestImportSchema, request, response)) {
    return;
  }
  service.importGuestResults(request, response).catch(next);
}
