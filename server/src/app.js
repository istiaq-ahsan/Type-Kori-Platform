import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { healthRoutes } from "./modules/health/health.routes.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { sessionRoutes } from "./modules/sessions/sessions.routes.js";
import { statsRoutes } from "./modules/stats/stats.routes.js";
import { drillRoutes } from "./modules/drills/drills.routes.js";
import { personalBestRoutes } from "./modules/personal-bests/personal-bests.routes.js";

export const app = express();

app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/me", statsRoutes);
app.use("/api/me", drillRoutes);
app.use("/api/me", personalBestRoutes);
app.use("/api", healthRoutes);
