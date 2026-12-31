import { describe, expect, it } from "vitest";
import {
  createSessionState,
  sessionReducer,
  SESSION_STATUS,
} from "../../src/engine/session-state.js";

function readySession(overrides = {}) {
  let state = createSessionState({
    mode: "time",
    durationMs: 30000,
    text: "cat",
    ...overrides,
  });

  state = sessionReducer(state, { type: "SELECT_MODE", mode: "time" });
  state = sessionReducer(state, { type: "TEXT_RECEIVED", text: "cat" });
  return state;
}

describe("typing session state", () => {
  it("starts the timer on the first keypress", () => {
    const state = readySession();
    const next = sessionReducer(state, {
      type: "KEYSTROKE",
      key: "c",
      now: 1000,
    });

    expect(next.status).toBe(SESSION_STATUS.TYPING);
    expect(next.startTime).toBe(1000);
    expect(next.deadline).toBe(31000);
  });

  it("handles backspace by removing the last keystroke", () => {
    let state = readySession();
    state = sessionReducer(state, {
      type: "KEYSTROKE",
      key: "c",
      now: 1000,
    });
    state = sessionReducer(state, {
      type: "KEYSTROKE",
      key: "Backspace",
      now: 1100,
    });

    expect(state.typedText).toBe("");
    expect(state.keystrokes).toHaveLength(0);
  });

  it("finishes a time mode session when time is up", () => {
    let state = readySession();
    state = sessionReducer(state, {
      type: "KEYSTROKE",
      key: "c",
      now: 1000,
    });
    state = sessionReducer(state, { type: "TICK", now: 31000 });

    expect(state.status).toBe(SESSION_STATUS.FINISHED);
    expect(state.finishedReason).toBe("time");
  });

  it("finishes a word mode session at the target word count", () => {
    let state = createSessionState({
      mode: "word",
      targetWordCount: 2,
      text: "one two",
    });
    state = sessionReducer(state, {
      type: "SELECT_MODE",
      mode: "word",
      targetWordCount: 2,
    });
    state = sessionReducer(state, {
      type: "TEXT_RECEIVED",
      text: "one two",
    });

    for (const [index, key] of [..."one two"].entries()) {
      state = sessionReducer(state, {
        type: "KEYSTROKE",
        key,
        now: 1000 + index,
      });
    }

    expect(state.status).toBe(SESSION_STATUS.FINISHED);
    expect(state.finishedReason).toBe("text");
  });

  it("does not restart a ranked daily attempt", () => {
    let state = readySession({ ranked: true });
    state = sessionReducer(state, {
      type: "KEYSTROKE",
      key: "c",
      now: 1000,
    });
    const restarted = sessionReducer(state, { type: "RESTART" });

    expect(restarted).toBe(state);
  });
});
