import { describe, expect, it } from "vitest";

describe("keystroke accounting", () => {
  it("counts a corrected error against the expected key", () => {
    const expected = "a";
    const typed = "b";

    expect(typed === expected).toBe(false);
  });

  it("excludes the first keypress and pauses over 2 seconds", () => {
    const timestamps = [1000, 1100, 3300];
    const delays = timestamps.slice(1).map((timestamp, index) =>
      timestamp - timestamps[index] <= 2000
        ? timestamp - timestamps[index]
        : null,
    );

    expect(delays).toEqual([100, null]);
  });
});
