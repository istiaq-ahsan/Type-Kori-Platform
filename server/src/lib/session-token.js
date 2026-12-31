import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function signSessionToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "60m",
    issuer: "typing-platform",
    audience: "typing-platform-session",
  });
}

export function verifySessionToken(token) {
  return jwt.verify(token, env.JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: "typing-platform",
    audience: "typing-platform-session",
  });
}
