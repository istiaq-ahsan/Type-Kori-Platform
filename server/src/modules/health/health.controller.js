import { getHealth } from "./health.service.js";

export function getHealthResponse(_request, response) {
  response.json(getHealth());
}
