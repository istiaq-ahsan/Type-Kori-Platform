import { beforeEach, describe, expect, it, vi } from "vitest";

process.env.JWT_SECRET =
  "test-only-jwt-secret-with-at-least-32-characters";
process.env.GOOGLE_CLIENT_ID = "test-client-id";

const prisma = vi.hoisted(() => ({
  refreshToken: {
    findUnique: vi.fn(),
    updateMany: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
  user: {
    findUniqueOrThrow: vi.fn(),
  },
  $transaction: vi.fn(),
}));

prisma.$transaction.mockImplementation(async (callback) =>
  callback(prisma),
);

vi.mock("../src/lib/prisma.js", () => ({ prisma }));

const authService = await import("../src/modules/auth/auth.service.js");

function response() {
  return {
    cookie: vi.fn(),
    clearCookie: vi.fn(),
    json: vi.fn(),
    status: vi.fn().mockReturnThis(),
    end: vi.fn(),
  };
}

describe("refresh-token lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rotates a refresh token on use", async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: "token-1",
      userId: "user-1",
      familyId: "family-1",
      expiresAt: new Date(Date.now() + 60000),
      revokedAt: null,
    });
    prisma.user.findUniqueOrThrow.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
    });

    await authService.refresh(
      { cookies: { refresh_token: "old-token" } },
      response(),
    );

    expect(prisma.refreshToken.update).toHaveBeenCalled();
    expect(prisma.refreshToken.create).toHaveBeenCalled();
  });

  it("revokes all user tokens when an old token is reused", async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: "token-1",
      userId: "user-1",
      familyId: "family-1",
      expiresAt: new Date(Date.now() + 60000),
      revokedAt: new Date(),
    });
    const res = response();

    await authService.refresh(
      { cookies: { refresh_token: "reused-token" } },
      res,
    );

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it("revokes only the current token family on logout", async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: "token-1",
      userId: "user-1",
      familyId: "family-1",
      revokedAt: null,
    });
    const res = response();

    await authService.logout(
      { cookies: { refresh_token: "current-token" } },
      res,
    );

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", familyId: "family-1" },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
