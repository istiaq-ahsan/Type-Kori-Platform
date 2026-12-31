import { Router } from "express";
import { getHealthResponse } from "./health.controller.js";
import { validateHealthQuery } from "./health.validation.js";

export const healthRoutes = Router();

healthRoutes.get("/health", validateHealthQuery, getHealthResponse);
