import { describe, expect, it, vi } from "vitest";

process.env.JWT_SECRET =
  "test-only-jwt-secret-with-at-least-32-characters";
process.env.GOOGLE_CLIENT_ID = "test-client-id";

const prisma = vi.hoisted(() => ({
  personalBest: {
    findUnique: vi.fn(),
  },
}));

vi.mock("../src/lib/prisma.js", () => ({ prisma }));

const service = await import(
  "../src/modules/personal-bests/personal-bests.service.js"
);

describe("personal bests", () => {
  it("uses one shared mode key", async () => {
    prisma.personalBest.findUnique.mockResolvedValue(null);
    const response = { json: vi.fn() };

    await service.getPersonalBest(
      {
        user: { sub: "user-1" },
        validated: { mode: "time", length: 30, contentType: "words" },
      },
      response,
    );

    expect(prisma.personalBest.findUnique).toHaveBeenCalledWith({
      where: {
        userId_mode: {
          userId: "user-1",
          mode: "time:30:words",
        },
      },
    });
  });

  it("returns no ghost data for a new user", async () => {
    prisma.personalBest.findUnique.mockResolvedValue(null);
    const response = { json: vi.fn() };

    await service.getPersonalBest(
      {
        user: { sub: "user-1" },
        validated: { mode: "word", length: 25, contentType: "words" },
      },
      response,
    );

    expect(response.json).toHaveBeenCalledWith(null);
  });

  it("uses time:30:words as a shared mode key", async () => {
    prisma.personalBest.findUnique.mockResolvedValue(null);
    const response = { json: vi.fn() };

    await service.getPersonalBest(
      {
        user: { sub: "user-1" },
        validated: { mode: "time", length: 30, contentType: "words" },
      },
      response,
    );

    expect(prisma.personalBest.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_mode: {
            userId: "user-1",
            mode: "time:30:words",
          },
        },
      }),
    );
  });

  it("uses word:25:words as a shared mode key", async () => {
    prisma.personalBest.findUnique.mockResolvedValue(null);
    const response = { json: vi.fn() };

    await service.getPersonalBest(
      {
        user: { sub: "user-1" },
        validated: { mode: "word", length: 25, contentType: "words" },
      },
      response,
    );

    expect(prisma.personalBest.findUnique).toHaveBeenCalledWith({
      where: {
        userId_mode: {
          userId: "user-1",
          mode: "word:25:words",
        },
      },
    });
  });
});
