export function replayPositionAt(replay, elapsedMs) {
  if (!Array.isArray(replay) || replay.length === 0) {
    return 0;
  }

  let position = 0;
  for (const point of replay) {
    if (point.timestamp <= elapsedMs) {
      position = point.position + 1;
    } else {
      break;
    }
  }
  return position;
}
