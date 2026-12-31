import { describe, expect, it, vi } from "vitest";

process.env.JWT_SECRET =
  "test-only-jwt-secret-with-at-least-32-characters";
process.env.GOOGLE_CLIENT_ID = "test-client-id";

const prisma = vi.hoisted(() => ({
  user: {
    findUniqueOrThrow: vi.fn(),
  },
  typingSession: {
    findMany: vi.fn(),
    count: vi.fn(),
  },
  keyStat: {
    findMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("../src/lib/prisma.js", () => ({ prisma }));

const stats = await import("../src/modules/stats/stats.service.js");

function response() {
  return {
    json: vi.fn(),
  };
}

describe("stats API", () => {
  it("returns history with unverified results labeled", async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({
      id: "user-1",
      timezone: "Asia/Dhaka",
    });
    prisma.typingSession.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: "session-1",
          verified: false,
          createdAt: new Date(),
          wpm: 20,
          rawWpm: 22,
          accuracy: 90,
          consistency: 80,
          durationMs: 15000,
          mode: "time:15:words",
        },
      ]);
    prisma.typingSession.count
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1);
    prisma.$transaction.mockImplementation(async (calls) =>
      Promise.all(calls),
    );
    const res = response();

    await stats.getStats(
      {
        user: { sub: "user-1" },
        validated: { days: "30", page: 1, pageSize: 10 },
      },
      res,
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        history: [expect.objectContaining({ verified: false })],
      }),
    );
  });

  it("returns weak-key unlock state", async () => {
    prisma.keyStat.findMany.mockResolvedValue([
      {
        token: "a",
        attempts: 19,
        errors: 2,
        totalDelayMs: 1900n,
      },
    ]);
    const res = response();

    await stats.getWeakKeys(
      { user: { sub: "user-1" } },
      res,
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        keys: [],
        unlocked: false,
      }),
    );
  });
});
