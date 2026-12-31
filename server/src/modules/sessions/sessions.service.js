import crypto from "node:crypto";
import { prisma } from "../../lib/prisma.js";
import {
  calculateAccuracy,
  calculateConsistency,
  calculateRawWpm,
  calculateWpm,
} from "../../../../shared/metrics.js";
import { signSessionToken, verifySessionToken } from "../../lib/session-token.js";

const WORDS = [
  "about",
  "above",
  "accept",
  "across",
  "action",
  "after",
  "again",
  "almost",
  "always",
  "among",
  "answer",
  "around",
  "because",
  "before",
  "begin",
  "better",
  "between",
  "build",
  "carry",
  "change",
  "city",
  "close",
  "common",
  "could",
  "course",
  "create",
  "current",
  "develop",
  "different",
  "direct",
  "during",
  "earth",
  "easy",
  "enough",
  "every",
  "example",
  "family",
  "field",
  "first",
  "follow",
  "friend",
  "future",
  "great",
  "group",
  "happy",
  "heart",
  "house",
  "human",
  "idea",
  "important",
  "inside",
  "interest",
  "large",
  "learn",
  "leave",
  "letter",
  "light",
  "little",
  "long",
  "look",
  "machine",
  "make",
  "minute",
  "move",
  "never",
  "night",
  "number",
  "often",
  "only",
  "other",
  "people",
  "person",
  "place",
  "point",
  "possible",
  "power",
  "present",
  "problem",
  "program",
  "public",
  "question",
  "right",
  "river",
  "room",
  "school",
  "second",
  "seem",
  "simple",
  "small",
  "special",
  "start",
  "story",
  "study",
  "system",
  "their",
  "there",
  "thing",
  "think",
  "through",
  "today",
  "together",
  "until",
  "water",
  "where",
  "while",
  "world",
  "write",
  "year",
  "young",
];

function createText(mode, durationSeconds, wordCount) {
  const count = mode === "time" ? 160 : wordCount;
  return Array.from(
    { length: count },
    (_, index) => WORDS[index % WORDS.length],
  ).join(" ");
}

function calculatePerSecondWpm(keystrokes, elapsedMs) {
  const seconds = Math.max(1, Math.ceil(elapsedMs / 1000));
  const buckets = Array(seconds).fill(0);
  const start = keystrokes[0].timestamp;

  for (const keystroke of keystrokes) {
    const second = Math.floor((keystroke.timestamp - start) / 1000);
    if (second >= 0 && second < buckets.length && keystroke.correct) {
      buckets[second] += 1;
    }
  }

  return buckets.map((correct) => calculateWpm(correct, 1000));
}

function scoreSession(text, keystrokes, elapsedMs) {
  const firstTimestamp = keystrokes[0].timestamp;
  const scoredKeystrokes = keystrokes.map((keystroke) => ({
    ...keystroke,
    correct: keystroke.key === text[keystroke.position],
  }));
  const correctCharacters = scoredKeystrokes.filter(
    (keystroke) => keystroke.correct,
  ).length;
  const totalCharacters = scoredKeystrokes.length;

  return {
    wpm: calculateWpm(correctCharacters, elapsedMs),
    rawWpm: calculateRawWpm(totalCharacters, elapsedMs),
    accuracy: calculateAccuracy(correctCharacters, totalCharacters),
    consistency: calculateConsistency(
      calculatePerSecondWpm(
        scoredKeystrokes.map((keystroke) => ({
          ...keystroke,
          timestamp: keystroke.timestamp - firstTimestamp,
        })),
        elapsedMs,
      ),
    ),
  };
}

function getKeystrokeTokens(text, keystrokes) {
  const tokens = [];

  for (let index = 0; index < keystrokes.length; index += 1) {
    const keystroke = keystrokes[index];
    const expectedKey = text[keystroke.position] || keystroke.expectedKey;
    const previous = index > 0 ? keystrokes[index - 1] : null;
    const delay =
      previous && keystroke.timestamp - previous.timestamp <= 2000
        ? keystroke.timestamp - previous.timestamp
        : null;

    tokens.push({
      token: expectedKey,
      error: keystroke.key !== expectedKey,
      delay,
    });

    if (index > 0) {
      const pair = `${text[keystrokes[index - 1].position] || ""}${expectedKey}`;
      const pairPrevious = keystrokes[index - 1];
      const pairDelay =
        keystroke.timestamp - pairPrevious.timestamp <= 2000
          ? keystroke.timestamp - pairPrevious.timestamp
          : null;

      tokens.push({
        token: pair,
        error: keystroke.key !== expectedKey,
        delay: pairDelay,
      });
    }
  }

  return tokens;
}

export async function startSession(request, response) {
  if (request.authError) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }

  const { mode, durationSeconds, wordCount, source = "PRACTICE" } =
    request.validated;
  const durationMs =
    mode === "time" ? durationSeconds * 1000 : 0;
  const text = createText(mode, durationSeconds, wordCount);
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.issuedSession.create({
    data: {
      id,
      userId: request.user?.sub ?? null,
      text,
      source,
      mode: mode === "time"
        ? `time:${durationSeconds}:words`
        : `word:${wordCount}:words`,
      durationMs,
      targetWordCount: mode === "word" ? wordCount : null,
      drill: request.validated.drill ?? false,
      paused: request.validated.paused ?? false,
      expiresAt,
    },
  });

  response.status(201).json({
    sessionToken: signSessionToken({
      jti: id,
      sub: request.user?.sub ?? "guest",
    }),
    text,
    expiresAt,
  });
}

export async function finishSession(request, response) {
  if (request.authError) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }

  let claims;
  try {
    claims = verifySessionToken(request.validated.sessionToken);
  } catch {
    response.status(401).json({ error: "Invalid or expired session token" });
    return;
  }

  const issuedSession = await prisma.issuedSession.findUnique({
    where: { id: claims.jti },
  });

  if (!issuedSession) {
    response.status(404).json({ error: "Session not found" });
    return;
  }

  if (
    issuedSession.expiresAt <= new Date() ||
    (issuedSession.userId && issuedSession.userId !== request.user?.sub)
  ) {
    response.status(403).json({ error: "Session token is not valid for this user" });
    return;
  }

  const existingResult =
    issuedSession.consumedAt && issuedSession.result
      ? issuedSession.result
      : issuedSession.consumedAt && issuedSession.resultId
        ? await prisma.typingSession.findUnique({
            where: { id: issuedSession.resultId },
          })
        : null;

  if (existingResult) {
    response.json(existingResult);
    return;
  }

  const { keystrokes, finishedAt, finishedReason } = request.validated;
  const firstTimestamp = Math.min(...keystrokes.map((key) => key.timestamp));
  const lastTimestamp = Math.max(...keystrokes.map((key) => key.timestamp));
  const elapsedMs = finishedAt - firstTimestamp;
  const orderedPositions = keystrokes.map((key) => key.position);
  const expectedPositions = orderedPositions.map((_, index) => index);

  if (
    firstTimestamp > finishedAt ||
    lastTimestamp > finishedAt ||
    elapsedMs < 0 ||
    JSON.stringify(orderedPositions) !== JSON.stringify(expectedPositions)
  ) {
    response.status(400).json({ error: "Invalid keystroke timing" });
    return;
  }

  if (
    issuedSession.source === "PRACTICE" &&
    finishedReason === "time" &&
    (elapsedMs < issuedSession.durationMs - 2000 ||
      elapsedMs > issuedSession.durationMs + 5000)
  ) {
    response.status(400).json({ error: "Invalid session timing" });
    return;
  }

  if (
    finishedReason === "text" &&
    issuedSession.targetWordCount &&
    keystrokes.map((keystroke) => keystroke.key).join("").trim().split(/\s+/).length <
      issuedSession.targetWordCount
  ) {
    response.status(400).json({ error: "Session is incomplete" });
    return;
  }

  const metrics = scoreSession(
    issuedSession.text,
    keystrokes,
    elapsedMs,
  );
  const resultId = issuedSession.id;
  const verified =
    Boolean(issuedSession.userId) && !request.validated.paused;
  const resultPayload = {
    id: resultId,
    ...metrics,
    durationMs: elapsedMs,
    verified,
    drill: issuedSession.drill,
    paused: request.validated.paused ?? false,
  };

  const result = await prisma.$transaction(async (transaction) => {
    const consumed = await transaction.issuedSession.updateMany({
      where: {
        id: issuedSession.id,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
        resultId,
        result: issuedSession.userId ? undefined : resultPayload,
      },
    });

    if (consumed.count === 0) {
      return transaction.typingSession.findUnique({
        where: { id: resultId },
      });
    }

    if (!issuedSession.userId) {
      return resultPayload;
    }

    const typingSession = await transaction.typingSession.create({
      data: {
        id: resultId,
        userId: issuedSession.userId,
        mode: issuedSession.mode,
        wpm: metrics.wpm,
        rawWpm: metrics.rawWpm,
        accuracy: metrics.accuracy,
        consistency: metrics.consistency,
        durationMs: elapsedMs,
        verified,
        paused: request.validated.paused ?? false,
        source: issuedSession.source,
      },
    });

    if (!verified) {
      return typingSession;
    }

    if (
      !issuedSession.drill &&
      issuedSession.source === "PRACTICE" &&
      issuedSession.userId
    ) {
      const replay = keystrokes.map((keystroke) => ({
        position: keystroke.position,
        timestamp: keystroke.timestamp - firstTimestamp,
      }));
      const existingBest = await transaction.personalBest.findUnique({
        where: {
          userId_mode: {
            userId: issuedSession.userId,
            mode: issuedSession.mode,
          },
        },
      });
      const shouldReplace =
        !existingBest ||
        Math.round(metrics.wpm * 100) >
          Math.round(existingBest.wpm * 100) ||
        (Math.round(metrics.wpm * 100) ===
          Math.round(existingBest.wpm * 100) &&
          metrics.accuracy > existingBest.accuracy);

      if (shouldReplace) {
        await transaction.personalBest.upsert({
          where: {
            userId_mode: {
              userId: issuedSession.userId,
              mode: issuedSession.mode,
            },
          },
          create: {
            userId: issuedSession.userId,
            mode: issuedSession.mode,
            sessionId: typingSession.id,
            replay,
            wpm: metrics.wpm,
            accuracy: metrics.accuracy,
          },
          update: {
            sessionId: typingSession.id,
            replay,
            wpm: metrics.wpm,
            accuracy: metrics.accuracy,
          },
        });
      }
    }

    const tokenStats =
      issuedSession.drill ||
      request.validated.paused ||
      issuedSession.userId === null
        ? []
        : getKeystrokeTokens(
          issuedSession.text,
          keystrokes,
        );
    const singleKeyDelays = tokenStats
      .filter((item) => item.token.length === 1 && item.delay !== null)
      .map((item) => item.delay);
    const pairDelays = tokenStats
      .filter((item) => item.token.length === 2 && item.delay !== null)
      .map((item) => item.delay);
    const userAverageDelay =
      singleKeyDelays.length > 0
        ? singleKeyDelays.reduce((sum, delay) => sum + delay, 0) /
          singleKeyDelays.length
        : 0;
    const userPairAverageDelay =
      pairDelays.length > 0
        ? pairDelays.reduce((sum, delay) => sum + delay, 0) /
          pairDelays.length
        : 0;

    for (const item of tokenStats) {
      const averageDelay =
        item.token.length === 1
          ? userAverageDelay
          : userPairAverageDelay;

      await transaction.keyStat.upsert({
        where: {
          userId_token: {
            userId: issuedSession.userId,
            token: item.token,
          },
        },
        create: {
          userId: issuedSession.userId,
          token: item.token,
          attempts: 1,
          errors: item.error ? 1 : 0,
          totalDelayMs: item.delay ?? 0,
        },
        update: {
          attempts: { increment: 1 },
          errors: item.error ? { increment: 1 } : undefined,
          totalDelayMs:
            item.delay === null
              ? undefined
              : { increment: item.delay },
        },
      });
    }

    await transaction.user.update({
      where: { id: issuedSession.userId },
      data: {
        timezone: request.validated.timezone || "UTC",
      },
    });

    return typingSession;
  });

  response.json(result);
}

export async function importGuestResults(request, response) {
  const results = request.validated.results;
  const imported = await prisma.$transaction(async (transaction) => {
    const existing = await transaction.typingSession.findMany({
      where: {
        guestClientId: {
          in: results.map((result) => result.clientId),
        },
      },
      select: { guestClientId: true },
    });
    const existingIds = new Set(existing.map((item) => item.guestClientId));

    const created = [];
    for (const result of results) {
      if (existingIds.has(result.clientId)) {
        continue;
      }

      created.push(
        await transaction.typingSession.create({
          data: {
            userId: request.user.sub,
            guestClientId: result.clientId,
            source: result.source,
            mode: result.mode,
            wpm: result.wpm,
            rawWpm: result.rawWpm,
            accuracy: result.accuracy,
            consistency: result.consistency,
            durationMs: result.durationMs,
            verified: false,
          },
        }),
      );
    }

    return created;
  });

  response.status(201).json({ imported: imported.length });
}
