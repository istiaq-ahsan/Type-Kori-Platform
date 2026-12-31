import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import PropTypes from "prop-types";
import {
  createSessionState,
  SESSION_STATUS,
  sessionReducer,
} from "../../../engine/session-state";
import { getSessionMetrics } from "../../../engine/metrics";
import { generateEnglishText } from "../word-list";
import {
  finishSession,
  startSession,
} from "../api/sessions-api";
import { saveGuestResult } from "../lib/guest-results";
import { getPersonalBest } from "../api/personal-bests-api";
import { GhostCursor } from "../components/GhostCursor";

const TIME_OPTIONS = [15, 30, 60, 120];
const WORD_OPTIONS = [10, 25, 50, 100];

function TypingSession({
  mode,
  length,
  onLengthChange,
  onTypingChange,
  text,
  sessionToken,
}) {
  const [now, setNow] = useState(() => Date.now());
  const [serverResult, setServerResult] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [ghostEnabled, setGhostEnabled] = useState(true);
  const [personalBest, setPersonalBest] = useState(null);
  const [typingStarted, setTypingStarted] = useState(false);
  const [textContainer, setTextContainer] = useState(null);
  const [ghostStartTime, setGhostStartTime] = useState(null);
  const submitted = useRef(false);
  const [state, dispatch] = useReducer(
    sessionReducer,
    {
      mode,
      durationMs: mode === "time" ? length * 1000 : null,
      targetWordCount: mode === "word" ? length : null,
      text,
    },
    createSessionState,
  );

  useEffect(() => {
    dispatch({
      type: "SELECT_MODE",
      mode,
      durationMs: mode === "time" ? length * 1000 : null,
      targetWordCount: mode === "word" ? length : null,
    });
  }, [length, mode]);

  useEffect(() => {
    if (state.status === SESSION_STATUS.LOADING) {
      dispatch({ type: "TEXT_RECEIVED", text });
    }
  }, [state.status, text]);

  useEffect(() => {
    if (state.status !== SESSION_STATUS.TYPING) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      dispatch({ type: "TICK", now: currentTime });
    }, 100);

    return () => window.clearInterval(timer);
  }, [state.status]);

  useEffect(() => {
    let cancelled = false;
    const requestMode = `${mode}:${length}:words`;

    if (typingStarted || state.status === SESSION_STATUS.TYPING) {
      return undefined;
    }

    getPersonalBest({ mode, length, contentType: "words" })
      .then((best) => {
        if (
          !cancelled &&
          !typingStarted &&
          state.status !== SESSION_STATUS.TYPING
        ) {
          setPersonalBest(
            best?.mode === requestMode ? best : null,
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPersonalBest(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [length, mode, state.status, typingStarted]);

  useEffect(() => {
    onTypingChange(state.status === SESSION_STATUS.TYPING);
  }, [onTypingChange, state.status]);

  const restart = useCallback(() => {
    setGhostStartTime(null);
    setTypingStarted(false);
    dispatch({ type: "RESTART" });
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Tab") {
        event.preventDefault();
        restart();
        return;
      }

      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.repeat ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (state.status === SESSION_STATUS.READY ||
          state.status === SESSION_STATUS.TYPING) {
        setTypingStarted(true);
        if (ghostStartTime === null) {
          setGhostStartTime(performance.now());
        }
        dispatch({
          type: "KEYSTROKE",
          key: event.key,
          now: Date.now(),
        });
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ghostStartTime, restart, state.status]);

  const elapsedMs =
    state.status === SESSION_STATUS.TYPING && state.startTime !== null
      ? Math.max(0, now - state.startTime)
      : state.elapsedMs;
  const metrics = getSessionMetrics(state, elapsedMs);
  const remainingMs =
    mode === "time" && state.startTime !== null
      ? Math.max(0, state.deadline - now)
      : null;

  useEffect(() => {
    if (
      state.status !== SESSION_STATUS.FINISHED ||
      submitted.current
    ) {
      return;
    }

    submitted.current = true;
    const payload = {
      sessionToken,
      keystrokes: state.keystrokes,
      finishedAt: Date.now(),
      finishedReason: state.finishedReason,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };

    if (!sessionToken) {
      saveGuestResult({
        source: "PRACTICE",
        mode: state.mode === "time"
          ? `time:${length}:words`
          : `word:${length}`,
        wpm: metrics.wpm,
        rawWpm: metrics.rawWpm,
        accuracy: metrics.accuracy,
        consistency: metrics.consistency,
        durationMs: state.elapsedMs,
        createdAt: new Date().toISOString(),
      });
      return;
    }

    finishSession(payload)
      .then(setServerResult)
      .catch((error) => {
        if (error.status === 401) {
          setSubmitError("Sign in again before saving this result.");
          return;
        }

        saveGuestResult({
          source: "PRACTICE",
          mode: state.mode === "time"
            ? `time:${length}:words`
            : `word:${length}`,
          wpm: metrics.wpm,
          rawWpm: metrics.rawWpm,
          accuracy: metrics.accuracy,
          consistency: metrics.consistency,
          durationMs: state.elapsedMs,
          createdAt: new Date().toISOString(),
        });
      });
  }, [length, metrics, sessionToken, state]);

  if (state.status === SESSION_STATUS.FINISHED) {
    return (
      <ResultScreen
        metrics={serverResult || metrics}
        onRestart={restart}
        finishedReason={state.finishedReason}
        submitError={submitError}
      />
    );
  }

  return (
    <section className="mx-auto max-w-5xl">
      <div
        className={`mb-8 transition-opacity duration-200 ${
          state.status === SESSION_STATUS.TYPING
            ? "pointer-events-none opacity-0"
            : "opacity-100"
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm text-untyped">English words</span>
          <span className="text-sm text-untyped">Tab to restart</span>
        </div>
        <div className="flex gap-2">
          {mode === "time"
            ? TIME_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`rounded-md px-3 py-1 ${
                    option === length
                      ? "bg-accent text-bg"
                      : "bg-surface text-untyped"
                  }`}
                  onClick={() => onLengthChange(option)}
                >
                  {option}s
                </button>
              ))
            : WORD_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`rounded-md px-3 py-1 ${
                    option === length
                      ? "bg-accent text-bg"
                      : "bg-surface text-untyped"
                  }`}
                  onClick={() => onLengthChange(option)}
                >
                  {option}
                </button>
              ))}
        </div>
      </div>

      <div className="mb-6 flex items-center justify-between text-sm text-untyped">
        <span>
          {remainingMs === null
            ? `${state.targetWordCount ?? ""} words`
            : `${Math.ceil(remainingMs / 1000)}s`}
        </span>
        <span>
          {metrics.wpm.toFixed(0)} WPM · {metrics.accuracy.toFixed(0)}%
        </span>
      </div>

      <label className="mb-3 flex items-center gap-2 text-sm text-untyped">
        <input
          type="checkbox"
          checked={ghostEnabled}
          onChange={(event) => setGhostEnabled(event.target.checked)}
        />
        Ghost cursor
      </label>
      <div className="relative" ref={setTextContainer}>
        <TypingText text={text} typedText={state.typedText} />
        {personalBest?.replay && (
          <GhostCursor
            replay={personalBest.replay}
            startTime={ghostStartTime}
            enabled={ghostEnabled}
            textContainer={textContainer}
          />
        )}
      </div>
      {!personalBest && (
        <p className="mt-3 text-sm text-untyped">
          Complete a verified practice session to unlock a ghost.
        </p>
      )}
      <p className="mt-6 text-sm text-untyped">
        Start typing to begin. Backspace is supported.
      </p>
    </section>
  );
}

TypingSession.propTypes = {
  mode: PropTypes.oneOf(["time", "word"]).isRequired,
  length: PropTypes.number.isRequired,
  onLengthChange: PropTypes.func.isRequired,
  onTypingChange: PropTypes.func.isRequired,
  text: PropTypes.string.isRequired,
  sessionToken: PropTypes.string,
  ghostEnabled: PropTypes.bool,
};

function TypingText({ text, typedText }) {
  return (
    <div
      aria-label="Typing test"
      className="select-none font-mono text-[28px] leading-[1.6] tracking-wide"
    >
      {[...text].map((character, index) => {
        let color = "text-untyped";

        if (index < typedText.length) {
          color =
            typedText[index] === character
              ? "text-typed"
              : "text-error underline";
        }

        return (
          <span
            key={`${index}-${character}`}
            data-character-index={index}
            className={color}
          >
            {character}
          </span>
        );
      })}
    </div>
  );
}

TypingText.propTypes = {
  text: PropTypes.string.isRequired,
  typedText: PropTypes.string.isRequired,
};

function ResultScreen({
  metrics,
  onRestart,
  finishedReason,
  submitError,
}) {
  return (
    <section className="mx-auto max-w-3xl text-center">
      <p className="mb-2 text-sm uppercase tracking-widest text-highlight">
        {finishedReason === "time" ? "Time complete" : "Text complete"}
      </p>
      <h1 className="mb-10 text-4xl">Result</h1>
      {submitError && (
        <p className="mb-6 text-sm text-error">{submitError}</p>
      )}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Metric label="WPM" value={metrics.wpm} />
        <Metric label="Raw WPM" value={metrics.rawWpm} />
        <Metric label="Accuracy" value={metrics.accuracy} suffix="%" />
        <Metric label="Consistency" value={metrics.consistency} suffix="%" />
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="mt-10 rounded-lg bg-accent px-5 py-3 font-medium text-bg"
      >
        Restart
      </button>
    </section>
  );
}

ResultScreen.propTypes = {
  metrics: PropTypes.shape({
    wpm: PropTypes.number.isRequired,
    rawWpm: PropTypes.number.isRequired,
    accuracy: PropTypes.number.isRequired,
    consistency: PropTypes.number.isRequired,
  }).isRequired,
  onRestart: PropTypes.func.isRequired,
  finishedReason: PropTypes.string.isRequired,
  submitError: PropTypes.string,
};

function Metric({ label, value, suffix = "" }) {
  return (
    <div className="rounded-lg bg-surface p-5">
      <div className="text-3xl font-semibold text-typed">
        {value.toFixed(1)}
        {suffix}
      </div>
      <div className="mt-1 text-sm text-untyped">{label}</div>
    </div>
  );
}

Metric.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.number.isRequired,
  suffix: PropTypes.string,
};

export function PracticePage() {
  const [mode, setMode] = useState("time");
  const [length, setLength] = useState(30);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [fallbackText, setFallbackText] = useState(() =>
    generateEnglishText(160),
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 1500);
    const payload =
      mode === "time"
        ? { mode, durationSeconds: length }
        : { mode, wordCount: length };

    startSession({ ...payload, signal: controller.signal })
      .then((data) => {
        setSessionData(data);
        setFallbackText(data.text);
        setSessionReady(true);
      })
      .catch(() => {
        setSessionData(null);
        setFallbackText(
          mode === "time"
            ? generateEnglishText(160)
            : generateEnglishText(length),
        );
        setSessionReady(true);
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [length, mode]);

  return (
    <div>
      <div
        className={`mb-8 flex justify-center gap-2 transition-opacity duration-200 ${
          isTyping ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setSessionReady(false);
            setMode("time");
            setLength(30);
          }}
          className={`rounded-md px-4 py-2 ${
            mode === "time" ? "bg-accent text-bg" : "bg-surface text-untyped"
          }`}
        >
          Time
        </button>
        <button
          type="button"
          onClick={() => {
            setSessionReady(false);
            setMode("word");
            setLength(25);
          }}
          className={`rounded-md px-4 py-2 ${
            mode === "word" ? "bg-accent text-bg" : "bg-surface text-untyped"
          }`}
        >
          Words
        </button>
      </div>

      {sessionReady ? (
        <TypingSession
          key={`${mode}-${length}`}
          mode={mode}
          length={length}
          onLengthChange={(value) => {
            setSessionReady(false);
            setLength(value);
          }}
          onTypingChange={setIsTyping}
          text={fallbackText}
          sessionToken={sessionData?.sessionToken ?? null}
        />
      ) : (
        <p className="text-center text-untyped">Preparing your test...</p>
      )}
    </div>
  );
}
