import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import * as controller from "./drills.controller.js";

export const drillRoutes = Router();

drillRoutes.get("/drill", requireAuth, controller.drill);
