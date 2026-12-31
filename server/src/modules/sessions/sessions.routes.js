import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { optionalAuth, requireAuth } from "../../middleware/auth.middleware.js";
import * as controller from "./sessions.controller.js";

export const sessionRoutes = Router();

const sessionRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

sessionRoutes.use(sessionRateLimit);
sessionRoutes.post("/start", optionalAuth, controller.start);
sessionRoutes.post("/finish", optionalAuth, controller.finish);
sessionRoutes.post("/import", requireAuth, controller.importGuestResults);
