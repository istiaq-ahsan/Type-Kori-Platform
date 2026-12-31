import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import * as controller from "./personal-bests.controller.js";

export const personalBestRoutes = Router();

personalBestRoutes.get("/personal-best", requireAuth, controller.personalBest);
