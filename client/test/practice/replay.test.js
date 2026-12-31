import { describe, expect, it } from "vitest";
import { replayPositionAt } from "../../src/features/practice/lib/replay";

describe("ghost replay", () => {
  it("starts at the first keypress", () => {
    const replay = [
      { position: 0, timestamp: 0 },
      { position: 1, timestamp: 100 },
    ];

    expect(replayPositionAt(replay, -1)).toBe(0);
    expect(replayPositionAt(replay, 0)).toBe(1);
  });

  it("stops at the final replay position", () => {
    const replay = [
      { position: 0, timestamp: 0 },
      { position: 1, timestamp: 100 },
    ];

    expect(replayPositionAt(replay, 10000)).toBe(2);
  });

  it("ignores replay points before the first keypress", () => {
    const replay = [
      { position: 0, timestamp: 0 },
      { position: 1, timestamp: 100 },
    ];

    expect(replayPositionAt(replay, -100)).toBe(0);
  });

  it("keeps the ghost at the last position after replay completion", () => {
    const replay = [
      { position: 0, timestamp: 0 },
      { position: 1, timestamp: 100 },
    ];

    expect(replayPositionAt(replay, 1000)).toBe(2);
  });
});
