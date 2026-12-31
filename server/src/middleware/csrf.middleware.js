import crypto from "node:crypto";

export function csrfProtection(request, response, next) {
  const origin = request.get("origin");
  const expectedOrigin = process.env.CLIENT_ORIGIN;

  if (origin && origin !== expectedOrigin) {
    response.status(403).json({ error: "Invalid request origin" });
    return;
  }

  const headerToken = request.get("x-csrf-token");
  const cookieToken = request.cookies?.csrf;

  if (
    !headerToken ||
    !cookieToken ||
    headerToken.length !== cookieToken.length ||
    !crypto.timingSafeEqual(Buffer.from(headerToken), Buffer.from(cookieToken))
  ) {
    response.status(403).json({ error: "CSRF validation failed" });
    return;
  }

  next();
}
