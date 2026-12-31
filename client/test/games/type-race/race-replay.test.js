import { describe, expect, it } from "vitest";
import { raceReplayPosition } from "../../../src/features/games/type-race/lib/race-replay";

describe("race replay", () => {
  it("reuses shared replay position logic", () => {
    expect(
      raceReplayPosition(
        [
          { position: 0, timestamp: 0 },
          { position: 1, timestamp: 100 },
        ],
        100,
      ),
    ).toBe(2);
  });
});
