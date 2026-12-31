import { beforeEach, describe, expect, it } from "vitest";

const values = new Map();
globalThis.localStorage = {
  getItem(key) {
    return values.get(key) ?? null;
  },
  setItem(key, value) {
    values.set(key, value);
  },
  removeItem(key) {
    values.delete(key);
  },
};

const {
  clearGuestResults,
  readGuestResults,
  saveGuestResult,
} = await import("../../src/features/practice/lib/guest-results.js");

describe("guest result storage", () => {
  beforeEach(() => {
    clearGuestResults();
  });

  it("assigns unique client IDs", () => {
    const first = saveGuestResult({ wpm: 40 });
    const second = saveGuestResult({ wpm: 41 });

    expect(first.clientId).not.toBe(second.clientId);
    expect(readGuestResults()).toHaveLength(2);
  });

  it("clears stored guest results", () => {
    saveGuestResult({ wpm: 40 });
    clearGuestResults();

    expect(readGuestResults()).toEqual([]);
  });
});
