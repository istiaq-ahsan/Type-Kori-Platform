import { describe, expect, it } from "vitest";
import { botProgress, getBotTargets } from "../../../src/features/games/type-race/lib/race-bots";

describe("race bots", () => {
  it("uses the requested difficulty targets", () => {
    expect(getBotTargets()).toEqual({
      easy: 30,
      medium: 50,
      hard: 70,
    });
  });

  it("scales targets for signed-in users with enough sessions", () => {
    expect(getBotTargets(60)).toEqual({
      easy: 48,
      medium: 60,
      hard: 69,
    });
  });

  it("advances with elapsed time", () => {
    expect(botProgress(30, 60000, 0)).toBeGreaterThan(0);
  });
});
