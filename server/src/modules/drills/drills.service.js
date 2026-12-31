import { prisma } from "../../lib/prisma.js";
import { calculateWeakKeyScore } from "../../../../shared/metrics.js";

const NORMAL_WORDS = [
  "about",
  "after",
  "again",
  "because",
  "before",
  "better",
  "change",
  "create",
  "different",
  "family",
  "future",
  "great",
  "house",
  "important",
  "learn",
  "light",
  "little",
  "minute",
  "people",
  "person",
  "place",
  "possible",
  "present",
  "problem",
  "program",
  "public",
  "right",
  "school",
  "special",
  "system",
  "their",
  "through",
  "today",
  "together",
  "where",
  "world",
  "write",
  "young",
];

export async function getDrill(request, response) {
  const stats = await prisma.keyStat.findMany({
    where: { userId: request.user.sub },
  });
  const singleKeys = stats.filter((item) => item.token.length === 1);
  const averageDelay =
    singleKeys.reduce((sum, item) => sum + Number(item.totalDelayMs), 0) /
    Math.max(
      1,
      singleKeys.reduce((sum, item) => sum + item.attempts, 0),
    );
  const weakKeys = singleKeys
    .map((item) => ({
      token: item.token,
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
    .filter((item) => item.score !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((item) => item.token);

  const drillWords = [];
  for (let index = 0; index < request.validated.wordCount; index += 1) {
    if (weakKeys.length > 0 && index % 3 === 0) {
      const character = weakKeys[index % weakKeys.length];
      drillWords.push(
        NORMAL_WORDS.find((word) => word.includes(character)) ||
          `${character}word`,
      );
    } else {
      drillWords.push(NORMAL_WORDS[index % NORMAL_WORDS.length]);
    }
  }

  response.json({
    text: drillWords.join(" "),
    weakKeys,
  });
}
