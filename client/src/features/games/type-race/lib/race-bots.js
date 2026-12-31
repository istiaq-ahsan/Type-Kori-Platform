export const BOT_TARGETS = {
  easy: 30,
  medium: 50,
  hard: 70,
};

export function getBotTargets(recentAverageWpm = null) {
  if (recentAverageWpm === null) {
    return BOT_TARGETS;
  }

  return {
    easy: recentAverageWpm * 0.8,
    medium: recentAverageWpm,
    hard: recentAverageWpm * 1.15,
  };
}

export function botProgress(targetWpm, elapsedMs, seed = 0) {
  const variation = 0.92 + (Math.sin(elapsedMs / 900 + seed) + 1) * 0.04;
  return (targetWpm * variation * elapsedMs) / 60000;
}
