export const SESSION_STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  READY: "ready",
  ERROR: "error",
  TYPING: "typing",
  FINISHED: "finished",
  SAVING: "saving",
  RESULT: "result",
};

export function createSessionState({
  mode = null,
  durationMs = null,
  targetWordCount = null,
  text = "",
  ranked = false,
} = {}) {
  return {
    status: SESSION_STATUS.IDLE,
    mode,
    durationMs,
    targetWordCount,
    text,
    ranked,
    keystrokes: [],
    typedText: "",
    startTime: null,
    deadline: null,
    elapsedMs: 0,
    finishedReason: null,
    error: null,
  };
}

function clearTypingState(state) {
  return {
    ...state,
    keystrokes: [],
    typedText: "",
    startTime: null,
    deadline: null,
    elapsedMs: 0,
    finishedReason: null,
  };
}

export function sessionReducer(state, action) {
  switch (action.type) {
    case "SELECT_MODE":
      if (state.status !== SESSION_STATUS.IDLE) {
        return state;
      }

      return {
        ...state,
        status: SESSION_STATUS.LOADING,
        mode: action.mode,
        durationMs: action.durationMs ?? state.durationMs,
        targetWordCount: action.targetWordCount ?? state.targetWordCount,
        ranked: action.ranked ?? state.ranked,
        error: null,
      };

    case "TEXT_RECEIVED":
      if (state.status !== SESSION_STATUS.LOADING) {
        return state;
      }

      return {
        ...state,
        status: SESSION_STATUS.READY,
        text: action.text,
      };

    case "REQUEST_FAILED":
      if (state.status !== SESSION_STATUS.LOADING) {
        return state;
      }

      return {
        ...state,
        status: SESSION_STATUS.ERROR,
        error: action.error ?? "Unable to load text",
      };

    case "RETRY":
      if (state.status !== SESSION_STATUS.ERROR) {
        return state;
      }

      return {
        ...state,
        status: SESSION_STATUS.LOADING,
        error: null,
      };

    case "KEYSTROKE":
      return handleKeystroke(state, action);

    case "TICK":
      if (
        state.status !== SESSION_STATUS.TYPING ||
        state.mode !== "time" ||
        state.deadline === null
      ) {
        return state;
      }

      return finishSession(
        state,
        action.now >= state.deadline ? "time" : null,
        action.now,
      );

    case "RESTART":
      if (
        (state.status !== SESSION_STATUS.TYPING &&
          state.status !== SESSION_STATUS.READY &&
          state.status !== SESSION_STATUS.FINISHED) ||
        state.ranked
      ) {
        return state;
      }

      return {
        ...clearTypingState(state),
        status: SESSION_STATUS.READY,
      };

    case "LEAVE":
      if (state.status !== SESSION_STATUS.TYPING) {
        return state;
      }

      return {
        ...clearTypingState(state),
        status: SESSION_STATUS.IDLE,
      };

    case "SUBMIT":
      if (state.status !== SESSION_STATUS.FINISHED) {
        return state;
      }

      return {
        ...state,
        status: SESSION_STATUS.SAVING,
      };

    case "SAVE_SUCCEEDED":
    case "SAVE_FAILED":
      if (state.status !== SESSION_STATUS.SAVING) {
        return state;
      }

      return {
        ...state,
        status: SESSION_STATUS.RESULT,
        saveError:
          action.type === "SAVE_FAILED"
            ? action.error ?? "Unable to save result"
            : null,
      };

    case "NEXT_TEST":
      if (state.status !== SESSION_STATUS.RESULT) {
        return state;
      }

      return {
        ...createSessionState(),
        status: SESSION_STATUS.LOADING,
      };

    default:
      return state;
  }
}

function handleKeystroke(state, action) {
  if (
    state.status !== SESSION_STATUS.READY &&
    state.status !== SESSION_STATUS.TYPING
  ) {
    return state;
  }

  const key = action.key;
  const now = action.now;
  const isBackspace = key === "Backspace";
  const isPrintable = typeof key === "string" && key.length === 1;

  if (!isBackspace && !isPrintable) {
    return state;
  }

  let nextState = state;

  if (state.status === SESSION_STATUS.READY) {
    nextState = {
      ...state,
      status: SESSION_STATUS.TYPING,
      startTime: now,
      deadline:
        state.mode === "time" && state.durationMs !== null
          ? now + state.durationMs
          : null,
    };
  }

  if (isBackspace) {
    const typedText = nextState.typedText.slice(0, -1);

    return {
      ...nextState,
      typedText,
      keystrokes: nextState.keystrokes.slice(0, -1),
    };
  }

  const position = nextState.typedText.length;
  const correct = key === nextState.text[position];
  const typedText = nextState.typedText + key;
  const keystrokes = [
    ...nextState.keystrokes,
    {
      key,
      correct,
      position,
      timestamp: now,
    },
  ];

  const completed =
    typedText.length >= nextState.text.length ||
    (nextState.mode === "word" &&
      nextState.targetWordCount !== null &&
      countWords(typedText) >= nextState.targetWordCount);

  nextState = {
    ...nextState,
    typedText,
    keystrokes,
  };

  return completed ? finishSession(nextState, "text", now) : nextState;
}

function finishSession(state, reason, now) {
  if (reason === null) {
    return state;
  }

  return {
    ...state,
    status: SESSION_STATUS.FINISHED,
    finishedReason: reason,
    elapsedMs:
      state.startTime === null ? 0 : Math.max(0, now - state.startTime),
  };
}

export function countWords(text) {
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}
