import { describe, expect, it } from "vitest";
import {
  calculateAccuracy,
  calculateConsistency,
  calculateRawWpm,
  calculateWeakKeyScore,
  calculateWpm,
} from "../../../shared/metrics.js";

describe("metric formulas", () => {
  it("returns zero metrics for zero elapsed time", () => {
    expect(calculateWpm(10, 0)).toBe(0);
    expect(calculateRawWpm(10, 0)).toBe(0);
  });

  it("returns zero accuracy and WPM for all errors", () => {
    expect(calculateAccuracy(0, 10)).toBe(0);
    expect(calculateWpm(0, 60000)).toBe(0);
  });

  it("returns zero consistency for an empty or zero-mean sample", () => {
    expect(calculateConsistency([])).toBe(0);
    expect(calculateConsistency([0, 0])).toBe(0);
  });

  it("returns a weak-key score only after enough attempts", () => {
    expect(
      calculateWeakKeyScore({
        errors: 10,
        attempts: 19,
        keyAverageDelay: 100,
        userAverageDelay: 100,
      }),
    ).toBeNull();

    expect(
      calculateWeakKeyScore({
        errors: 10,
        attempts: 20,
        keyAverageDelay: 150,
        userAverageDelay: 100,
      }),
    ).toBeCloseTo(0.5);
  });
});
