export function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function calculateWpm(correctCharacters, elapsedMs) {
  if (elapsedMs <= 0) {
    return 0;
  }

  const minutes = elapsedMs / 60000;
  return (correctCharacters / 5) / minutes;
}

export function calculateRawWpm(totalCharacters, elapsedMs) {
  return calculateWpm(totalCharacters, elapsedMs);
}

export function calculateAccuracy(correctKeystrokes, totalKeystrokes) {
  if (totalKeystrokes <= 0) {
    return 0;
  }

  return (correctKeystrokes / totalKeystrokes) * 100;
}

export function calculateConsistency(perSecondWpm) {
  if (perSecondWpm.length === 0) {
    return 0;
  }

  const mean =
    perSecondWpm.reduce((total, value) => total + value, 0) /
    perSecondWpm.length;

  if (mean === 0) {
    return 0;
  }

  const variance =
    perSecondWpm.reduce(
      (total, value) => total + (value - mean) ** 2,
      0,
    ) / perSecondWpm.length;
  const variation = (Math.sqrt(variance) / mean) * 100;

  return clamp(100 - variation, 0, 100);
}

export function calculateWeakKeyScore({
  errors,
  attempts,
  keyAverageDelay,
  userAverageDelay,
}) {
  if (attempts < 20 || attempts <= 0) {
    return null;
  }

  const errorRate = errors / attempts;
  const delayPenalty =
    userAverageDelay <= 0
      ? 0
      : clamp(
          (keyAverageDelay - userAverageDelay) / userAverageDelay,
          0,
          1,
        );

  return 0.6 * errorRate + 0.4 * delayPenalty;
}
