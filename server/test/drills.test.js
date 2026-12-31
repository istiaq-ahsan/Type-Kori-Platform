import { describe, expect, it, vi } from "vitest";

process.env.JWT_SECRET =
  "test-only-jwt-secret-with-at-least-32-characters";
process.env.GOOGLE_CLIENT_ID = "test-client-id";

const prisma = vi.hoisted(() => ({
  keyStat: {
    findMany: vi.fn(),
  },
}));

vi.mock("../src/lib/prisma.js", () => ({ prisma }));

const drills = await import("../src/modules/drills/drills.service.js");

describe("drill generation", () => {
  it("uses weak keys in a mix of normal words", async () => {
    prisma.keyStat.findMany.mockResolvedValue([
      {
        token: "a",
        attempts: 20,
        errors: 10,
        totalDelayMs: 2000n,
      },
    ]);
    const res = { json: vi.fn() };

    await drills.getDrill(
      {
        user: { sub: "user-1" },
        validated: { wordCount: 25 },
      },
      res,
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.any(String),
        weakKeys: ["a"],
      }),
    );
  });
});
