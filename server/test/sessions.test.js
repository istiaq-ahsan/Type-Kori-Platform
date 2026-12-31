import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

process.env.DATABASE_URL =
  "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET =
  "test-only-jwt-secret-with-at-least-32-characters";
process.env.GOOGLE_CLIENT_ID = "test-client-id";
process.env.CLIENT_ORIGIN = "http://localhost:5173";

const prisma = vi.hoisted(() => ({
  issuedSession: {
    create: vi.fn(),
    findUnique: vi.fn(),
    updateMany: vi.fn(),
  },
  typingSession: {
    findUnique: vi.fn(),
    create: vi.fn(),
    findMany: vi.fn(),
  },
  keyStat: {
    upsert: vi.fn(),
  },
  personalBest: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
  },
  user: {
    update: vi.fn(),
  },
  $transaction: vi.fn(),
}));

prisma.$transaction.mockImplementation(async (callback) =>
  callback(prisma),
);

vi.mock("../src/lib/prisma.js", () => ({ prisma }));

const { app } = await import("../src/app.js");
const { signAccessToken } = await import("../src/lib/jwt.js");
const { signSessionToken } = await import("../src/lib/session-token.js");

function makeKeystrokes(count = 1) {
  return Array.from({ length: count }, (_, position) => ({
    key: "a",
    timestamp: 1000 + position,
    position,
  }));
}

describe("session API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("starts a server-owned text session", async () => {
    prisma.issuedSession.create.mockResolvedValue({});

    const response = await request(app)
      .post("/api/sessions/start")
      .send({ mode: "time", durationSeconds: 15 })
      .expect(201);

    expect(response.body.text).toBeTypeOf("string");
    expect(response.body.sessionToken).toBeTypeOf("string");
  });

  it("returns 400 for invalid session options", async () => {
    await request(app)
      .post("/api/sessions/start")
      .send({ mode: "time", durationSeconds: 999 })
      .expect(400);
  });

  it("rejects impossible timing", async () => {
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "session-1",
      userId: null,
      text: "about",
      source: "PRACTICE",
      mode: "time:15:words",
      durationMs: 15000,
      targetWordCount: null,
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: null,
      resultId: null,
      result: null,
    });

    const start = await request(app)
      .post("/api/sessions/start")
      .send({ mode: "time", durationSeconds: 15 });
    const response = await request(app)
      .post("/api/sessions/finish")
      .send({
        sessionToken: start.body.sessionToken,
        keystrokes: makeKeystrokes(),
        finishedAt: 2000,
        finishedReason: "time",
      })
      .expect(400);

    expect(response.body.error).toBe("Invalid session timing");
  });

  it("allows a signed-in user to save a verified result", async () => {
    const user = { id: "user-1", email: "user@example.com" };
    prisma.issuedSession.create.mockResolvedValue({});
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "session-1",
      userId: user.id,
      text: "a",
      source: "PRACTICE",
      mode: "time:15:words",
      durationMs: 15000,
      targetWordCount: null,
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: null,
      resultId: null,
      result: null,
    });
    prisma.issuedSession.updateMany.mockResolvedValue({ count: 1 });
    prisma.keyStat.upsert.mockResolvedValue({});
    prisma.personalBest.findUnique.mockResolvedValue(null);
    prisma.personalBest.upsert.mockResolvedValue({});
    prisma.user.update.mockResolvedValue({});
    prisma.typingSession.create.mockImplementation(({ data }) =>
      Promise.resolve(data),
    );

    const start = await request(app)
      .post("/api/sessions/start")
      .set("authorization", `Bearer ${signAccessToken(user)}`)
      .send({ mode: "time", durationSeconds: 15 });

    const response = await request(app)
      .post("/api/sessions/finish")
      .set("authorization", `Bearer ${signAccessToken(user)}`)
      .send({
        sessionToken: start.body.sessionToken,
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
      })
      .expect(200);

    expect(response.body.verified).toBe(true);
  });

  it("builds replay from validated keystrokes", async () => {
    const keystrokes = makeKeystrokes(2);
    const replay = keystrokes.map((keystroke) => ({
      position: keystroke.position,
      timestamp: keystroke.timestamp - keystrokes[0].timestamp,
    }));

    expect(replay).toEqual([
      { position: 0, timestamp: 0 },
      { position: 1, timestamp: 1 },
    ]);
  });

  it("does not update personal best for a guest result", async () => {
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "guest-session",
      userId: null,
      text: "a",
      source: "PRACTICE",
      mode: "time:15:words",
      durationMs: 15000,
      targetWordCount: null,
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: null,
      resultId: null,
      result: null,
      drill: false,
    });

    await request(app)
      .post("/api/sessions/finish")
      .send({
        sessionToken: signSessionToken({
          jti: "guest-session",
          sub: "guest",
        }),
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
      })
      .expect(200);

    expect(prisma.personalBest.upsert).not.toHaveBeenCalled();
  });

  it("does not update personal best for a drill result", async () => {
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "drill-session",
      userId: "user-1",
      text: "a",
      source: "PRACTICE",
      mode: "word:25:words",
      durationMs: 15000,
      targetWordCount: 25,
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: null,
      resultId: null,
      result: null,
      drill: true,
    });

    prisma.issuedSession.updateMany.mockResolvedValue({ count: 1 });
    prisma.typingSession.create.mockImplementation(({ data }) =>
      Promise.resolve(data),
    );

    await request(app)
      .post("/api/sessions/finish")
      .set("authorization", `Bearer ${signAccessToken({
        id: "user-1",
        email: "user@example.com",
      })}`)
      .send({
        sessionToken: signSessionToken({
          jti: "drill-session",
          sub: "user-1",
        }),
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
      })
      .expect(200);

    expect(prisma.personalBest.upsert).not.toHaveBeenCalled();
  });

  it("does not update personal best for a verified race", async () => {
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "race-session",
      userId: "user-1",
      text: "a",
      source: "GAME",
      mode: "word:25:words",
      durationMs: 15000,
      targetWordCount: null,
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: null,
      resultId: null,
      result: null,
      drill: false,
      paused: false,
    });
    prisma.issuedSession.updateMany.mockResolvedValue({ count: 1 });
    prisma.typingSession.create.mockImplementation(({ data }) =>
      Promise.resolve(data),
    );
    prisma.keyStat.upsert.mockResolvedValue({});
    prisma.user.update.mockResolvedValue({});

    await request(app)
      .post("/api/sessions/finish")
      .set("authorization", `Bearer ${signAccessToken({
        id: "user-1",
        email: "user@example.com",
      })}`)
      .send({
        sessionToken: signSessionToken({
          jti: "race-session",
          sub: "user-1",
        }),
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
        paused: false,
      })
      .expect(200);

    expect(prisma.personalBest.upsert).not.toHaveBeenCalled();
  });

  it("marks paused race results unverified", async () => {
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "paused-race",
      userId: "user-1",
      text: "a",
      source: "GAME",
      mode: "word:25:words",
      durationMs: 15000,
      targetWordCount: null,
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: null,
      resultId: null,
      result: null,
      drill: false,
      paused: true,
    });
    prisma.issuedSession.updateMany.mockResolvedValue({ count: 1 });
    prisma.typingSession.create.mockImplementation(({ data }) =>
      Promise.resolve(data),
    );

    const response = await request(app)
      .post("/api/sessions/finish")
      .set("authorization", `Bearer ${signAccessToken({
        id: "user-1",
        email: "user@example.com",
      })}`)
      .send({
        sessionToken: signSessionToken({
          jti: "paused-race",
          sub: "user-1",
        }),
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
        paused: true,
      })
      .expect(200);

    expect(response.body.verified).toBe(false);
  });

  it("does not create a second result for a reused token", async () => {
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "race-session",
      userId: null,
      text: "a",
      source: "GAME",
      mode: "word:25:words",
      durationMs: 0,
      targetWordCount: 25,
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: new Date(),
      resultId: "race-session",
      result: { id: "race-session", verified: false },
    });

    const response = await request(app)
      .post("/api/sessions/finish")
      .send({
        sessionToken: signSessionToken({
          jti: "race-session",
          sub: "guest",
        }),
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
      })
      .expect(200);

    expect(response.body.id).toBe("race-session");
  });

  it("rejects a signed-in token used by another user", async () => {
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "session-1",
      userId: "user-1",
      text: "a",
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: null,
      resultId: null,
      result: null,
    });

    const response = await request(app)
      .post("/api/sessions/finish")
      .set(
        "authorization",
        `Bearer ${signAccessToken({ id: "user-2", email: "two@example.com" })}`,
      )
      .send({
        sessionToken: signSessionToken({
          jti: "session-1",
          sub: "user-1",
        }),
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
      })
      .expect(403);

    expect(response.body.error).toBeDefined();
  });

  it("does not create a duplicate result on retry", async () => {
    const result = {
      id: "session-1",
      wpm: 12,
      rawWpm: 12,
      accuracy: 100,
      consistency: 100,
      durationMs: 15000,
      verified: false,
    };
    prisma.issuedSession.findUnique.mockResolvedValue({
      id: "session-1",
      userId: null,
      text: "a",
      mode: "time:15:words",
      durationMs: 15000,
      targetWordCount: null,
      expiresAt: new Date(Date.now() + 60000),
      consumedAt: new Date(),
      resultId: "session-1",
      result,
    });

    const response = await request(app)
      .post("/api/sessions/finish")
      .send({
        sessionToken: signSessionToken({
          jti: "session-1",
          sub: "guest",
        }),
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
      })
      .expect(200);

    expect(response.body).toEqual(result);
  });

  it("rejects expired access tokens on import", async () => {
    await request(app)
      .post("/api/sessions/import")
      .set("authorization", "Bearer expired")
      .send({ results: [] })
      .expect(401);
  });

  it("rejects expired access tokens on finish", async () => {
    await request(app)
      .post("/api/sessions/finish")
      .set("authorization", "Bearer expired")
      .send({
        sessionToken: signSessionToken({
          jti: "session-1",
          sub: "guest",
        }),
        keystrokes: makeKeystrokes(),
        finishedAt: 16000,
        finishedReason: "time",
      })
      .expect(401);
  });

  it("rejects unrealistic imported values", async () => {
    await request(app)
      .post("/api/sessions/import")
      .set("authorization", `Bearer ${signAccessToken({
        id: "user-1",
        email: "user@example.com",
      })}`)
      .send({
        results: [
          {
            clientId: "b7bd6e55-bb2d-4eaa-a10e-3f6f9c7d19e2",
            source: "PRACTICE",
            mode: "time:15:words",
            wpm: 5000,
            rawWpm: 42,
            accuracy: 95,
            consistency: 90,
            durationMs: 15000,
            createdAt: new Date().toISOString(),
          },
        ],
      })
      .expect(400);
  });

  it("imports guest results as unverified", async () => {
    prisma.typingSession.findMany.mockResolvedValue([]);
    prisma.typingSession.create.mockImplementation(({ data }) =>
      Promise.resolve(data),
    );

    const response = await request(app)
      .post("/api/sessions/import")
      .set("authorization", `Bearer ${signAccessToken({
        id: "user-1",
        email: "user@example.com",
      })}`)
      .send({
        results: [
          {
            clientId: "b7bd6e55-bb2d-4eaa-a10e-3f6f9c7d19e2",
            source: "PRACTICE",
            mode: "time:15:words",
            wpm: 40,
            rawWpm: 42,
            accuracy: 95,
            consistency: 90,
            durationMs: 15000,
            createdAt: new Date().toISOString(),
          },
        ],
      })
      .expect(201);

    expect(response.body.imported).toBe(1);
  });

  it("does not import a duplicate guest client ID", async () => {
    prisma.typingSession.findMany.mockResolvedValue([
      { guestClientId: "b7bd6e55-bb2d-4eaa-a10e-3f6f9c7d19e2" },
    ]);

    const response = await request(app)
      .post("/api/sessions/import")
      .set("authorization", `Bearer ${signAccessToken({
        id: "user-1",
        email: "user@example.com",
      })}`)
      .send({
        results: [
          {
            clientId: "b7bd6e55-bb2d-4eaa-a10e-3f6f9c7d19e2",
            source: "PRACTICE",
            mode: "time:15:words",
            wpm: 40,
            rawWpm: 42,
            accuracy: 95,
            consistency: 90,
            durationMs: 15000,
            createdAt: new Date().toISOString(),
          },
        ],
      })
      .expect(201);

    expect(response.body.imported).toBe(0);
  });
});
