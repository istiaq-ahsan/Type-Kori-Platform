import { describe, expect, it } from "vitest";
import {
  createRaceState,
  RACE_STATE,
  raceReducer,
} from "../../../src/features/games/type-race/state/race-state";

describe("solo race state", () => {
  it("supports countdown, play, pause, resume and finish", () => {
    let state = raceReducer(createRaceState(), { type: "START" });
    state = raceReducer(state, { type: "COUNTDOWN", countdown: 0 });
    state = raceReducer(state, { type: "BEGIN", now: 1000 });
    state = raceReducer(state, { type: "PAUSE", now: 2000 });
    state = raceReducer(state, { type: "RESUME", now: 5000 });

    expect(state.status).toBe(RACE_STATE.PLAYING);
    expect(state.elapsedMs).toBe(1000);

    state = raceReducer(state, { type: "FINISH" });
    expect(state.status).toBe(RACE_STATE.OVER);
  });

  it("pauses and resumes with frozen elapsed time", () => {
    let state = raceReducer(createRaceState(), { type: "START" });
    state = raceReducer(state, { type: "BEGIN", now: 1000 });
    state = raceReducer(state, { type: "TICK", now: 2500 });
    state = raceReducer(state, { type: "PAUSE", now: 2500 });
    state = raceReducer(state, { type: "RESUME", now: 5000 });

    expect(state.elapsedMs).toBe(1500);
  });
});
