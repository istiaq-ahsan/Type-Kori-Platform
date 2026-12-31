import { verifyAccessToken } from "../lib/jwt.js";

export function requireAuth(request, response, next) {
  const authorization = request.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }

  try {
    request.user = verifyAccessToken(authorization.slice(7));
    next();
  } catch {
    response.status(401).json({ error: "Invalid or expired access token" });
  }
}

export function optionalAuth(request, _response, next) {
  const authorization = request.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    next();
    return;
  }

  try {
    request.user = verifyAccessToken(authorization.slice(7));
  } catch {
    request.authError = "Invalid or expired access token";
  }

  next();
}
