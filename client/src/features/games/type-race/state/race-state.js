export const RACE_STATE = {
  MENU: "menu",
  COUNTDOWN: "countdown",
  PLAYING: "playing",
  PAUSED: "paused",
  OVER: "over",
};

export function createRaceState() {
  return {
    status: RACE_STATE.MENU,
    countdown: 3,
    elapsedMs: 0,
    pausedMs: 0,
  };
}

export function raceReducer(state, action) {
  switch (action.type) {
    case "START":
      return {
        ...state,
        status: RACE_STATE.COUNTDOWN,
        countdown: 3,
        elapsedMs: 0,
        pausedMs: 0,
      };
    case "COUNTDOWN":
      return state.status === RACE_STATE.COUNTDOWN
        ? { ...state, countdown: Math.max(0, action.countdown) }
        : state;
    case "BEGIN":
      return state.status === RACE_STATE.COUNTDOWN
        ? {
            ...state,
            status: RACE_STATE.PLAYING,
            startedAt: action.now,
          }
        : state;
    case "PAUSE":
      return state.status === RACE_STATE.PLAYING
        ? {
            ...state,
            status: RACE_STATE.PAUSED,
            pausedMs: action.now,
            elapsedMs: action.now - state.startedAt,
          }
        : state;
    case "RESUME":
      return state.status === RACE_STATE.PAUSED
        ? {
            ...state,
            status: RACE_STATE.PLAYING,
            startedAt:
              action.now - state.elapsedMs,
          }
        : state;
    case "TICK":
      return state.status === RACE_STATE.PLAYING
        ? {
            ...state,
            elapsedMs: action.now - (state.startedAt ?? action.now),
          }
        : state;
    case "FINISH":
      return state.status === RACE_STATE.PLAYING
        ? { ...state, status: RACE_STATE.OVER }
        : state;
    case "QUIT":
      return createRaceState();
    default:
      return state;
  }
}
