import { describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET =
  "test-only-jwt-secret-with-at-least-32-characters";
process.env.GOOGLE_CLIENT_ID = "test-client-id";

const { signSessionToken, verifySessionToken } = await import(
  "../src/lib/session-token.js"
);

describe("session tokens", () => {
  it("allows idle time before the first keypress", () => {
    const token = signSessionToken({ jti: "session-1", sub: "guest" });
    const payload = jwt.decode(token);

    expect(payload.exp - payload.iat).toBe(60 * 60);
  });

  it("pins the session-token algorithm", () => {
    const token = jwt.sign(
      { jti: "session-1", sub: "guest" },
      process.env.JWT_SECRET,
      { algorithm: "none" },
    );

    expect(() => verifySessionToken(token)).toThrow();
  });
});
