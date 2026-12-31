import { Router } from "express";
import cookieParser from "cookie-parser";
import * as authController from "./auth.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { authRateLimit } from "../../middleware/rate-limit.middleware.js";
import { csrfProtection } from "../../middleware/csrf.middleware.js";

export const authRoutes = Router();

authRoutes.use(cookieParser());
authRoutes.use(authRateLimit);

authRoutes.post("/register", authController.register);
authRoutes.post("/login", authController.login);
authRoutes.post("/google", authController.google);
authRoutes.post("/refresh", csrfProtection, authController.refresh);
authRoutes.post("/logout", csrfProtection, authController.logout);
authRoutes.get("/me", requireAuth, authController.me);
