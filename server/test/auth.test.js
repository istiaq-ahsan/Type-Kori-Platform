import { describe, expect, it } from "vitest";

process.env.JWT_SECRET =
  "test-only-jwt-secret-with-at-least-32-characters";
process.env.GOOGLE_CLIENT_ID = "test-client-id";

const { signAccessToken, verifyAccessToken } = await import(
  "../src/lib/jwt.js"
);
import jwt from "jsonwebtoken";

describe("JWT authentication", () => {
  it("expires access tokens after 15 minutes", () => {
    const token = signAccessToken({ id: "user-1", email: "a@example.com" });
    const payload = jwt.decode(token);

    expect(payload.exp - payload.iat).toBe(15 * 60);
  });

  it("rejects tokens signed with a different algorithm", () => {
    const token = jwt.sign(
      { sub: "user-1" },
      process.env.JWT_SECRET,
      { algorithm: "none", expiresIn: "15m" },
    );

    expect(() => verifyAccessToken(token)).toThrow();
  });

  it("rejects expired access tokens", () => {
    const token = jwt.sign(
      {
        sub: "user-1",
        email: "a@example.com",
      },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: -1,
        issuer: "typing-platform",
        audience: "typing-platform-client",
      },
    );

    expect(() => verifyAccessToken(token)).toThrow();
  });
});
