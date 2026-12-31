import {
  calculateAccuracy,
  calculateConsistency,
  calculateRawWpm,
  calculateWpm,
} from "../../../shared/metrics.js";

export function getSessionMetrics(state, elapsedMs = state.elapsedMs) {
  const correctCharacters = state.keystrokes.filter(
    (keystroke) => keystroke.correct,
  ).length;
  const totalCharacters = state.keystrokes.length;
  return {
    wpm: calculateWpm(correctCharacters, elapsedMs),
    rawWpm: calculateRawWpm(totalCharacters, elapsedMs),
    accuracy: calculateAccuracy(correctCharacters, totalCharacters),
    consistency: calculateConsistency(
      calculatePerSecondWpm(state.keystrokes, elapsedMs, state.startTime),
    ),
  };
}

export function calculatePerSecondWpm(keystrokes, elapsedMs, startTime = 0) {
  const secondCount =
    elapsedMs <= 0 ? 0 : Math.max(1, Math.ceil(elapsedMs / 1000));
  const seconds = Array(secondCount).fill(0);

  for (const keystroke of keystrokes) {
    const second = Math.floor((keystroke.timestamp - startTime) / 1000);
    if (second >= 0 && second < seconds.length) {
      if (keystroke.correct) {
        seconds[second] += 1;
      }
    }
  }

  return seconds.map((correctCharacters) =>
    calculateWpm(correctCharacters, 1000),
  );
}
