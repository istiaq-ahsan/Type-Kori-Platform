import { prisma } from "../../lib/prisma.js";
import { calculateWeakKeyScore } from "../../../../shared/metrics.js";

function getDateRange(days) {
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - days);
  return { start, end };
}

export async function getStats(request, response) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: request.user.sub },
  });
  const { days, page, pageSize } = request.validated;
  const { start, end } = getDateRange(Number(days));
  const skip = (page - 1) * pageSize;

  const [sessions, total, totalHistory, history] = await prisma.$transaction([
    prisma.typingSession.findMany({
      where: {
        userId: user.id,
        verified: true,
        createdAt: { gte: start, lte: end },
      },
      select: {
        id: true,
        wpm: true,
        rawWpm: true,
        accuracy: true,
        consistency: true,
        durationMs: true,
        mode: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.typingSession.count({
      where: {
        userId: user.id,
        verified: true,
      },
    }),
    prisma.typingSession.count({
      where: { userId: user.id },
    }),
    prisma.typingSession.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        wpm: true,
        rawWpm: true,
        accuracy: true,
        consistency: true,
        durationMs: true,
        mode: true,
        verified: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
  ]);

  const trends = [];
  const localDateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: user.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const localDateKey = (date) => {
    const parts = localDateFormatter.formatToParts(date);
    const values = Object.fromEntries(
      parts
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, part.value]),
    );
    return `${values.year}-${values.month}-${values.day}`;
  };
  for (let offset = Number(days) - 1; offset >= 0; offset -= 1) {
    const date = new Date(end);
    date.setUTCDate(date.getUTCDate() - offset);
    const daySessions = sessions.filter(
      (session) =>
        localDateKey(session.createdAt) === localDateKey(date),
    );
    trends.push({
      date: localDateKey(date),
      wpm:
        daySessions.length > 0
          ? daySessions.reduce((sum, item) => sum + item.wpm, 0) /
            daySessions.length
          : 0,
      sessions: daySessions.length,
    });
  }

  response.json({
    timezone: user.timezone,
    totalVerifiedSessions: total,
    trends,
    history,
    pagination: {
      page,
      pageSize,
      total: totalHistory,
    },
  });
}

export async function getWeakKeys(request, response) {
  const userId = request.user.sub;
  const keyStats = await prisma.keyStat.findMany({
    where: { userId },
  });
  const singleKeys = keyStats.filter((item) => item.token.length === 1);
  const pairs = keyStats.filter((item) => item.token.length === 2);

  const singleAttemptCount = singleKeys.reduce(
    (sum, item) => sum + item.attempts,
    0,
  );
  const pairAttemptCount = pairs.reduce(
    (sum, item) => sum + item.attempts,
    0,
  );
  const singleAverageDelay =
    singleAttemptCount > 0
      ? singleKeys.reduce(
          (sum, item) => sum + Number(item.totalDelayMs),
          0,
        ) / singleAttemptCount
      : 0;
  const pairAverageDelay =
    pairAttemptCount > 0
      ? pairs.reduce(
          (sum, item) => sum + Number(item.totalDelayMs),
          0,
        ) / pairAttemptCount
      : 0;

  function mapScores(items, averageDelay) {
    return items
      .map((item) => ({
        token: item.token,
        attempts: item.attempts,
        errors: item.errors,
        averageDelayMs:
          item.attempts > 0
            ? Number(item.totalDelayMs) / item.attempts
            : 0,
        score: calculateWeakKeyScore({
          errors: item.errors,
          attempts: item.attempts,
          keyAverageDelay:
            item.attempts > 0
              ? Number(item.totalDelayMs) / item.attempts
              : 0,
          userAverageDelay: averageDelay,
        }),
      }))
      .filter((item) => item.attempts >= 20)
      .sort((a, b) => b.score - a.score);
  }

  response.json({
    keys: mapScores(singleKeys, singleAverageDelay),
    pairs: mapScores(pairs, pairAverageDelay),
    unlocked: singleKeys.some((item) => item.attempts >= 20),
  });
}
