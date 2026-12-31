import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import * as controller from "./stats.controller.js";

export const statsRoutes = Router();

statsRoutes.get("/stats", requireAuth, controller.stats);
statsRoutes.get("/weak-keys", requireAuth, controller.weakKeys);
