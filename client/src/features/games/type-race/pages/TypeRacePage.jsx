import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  createSessionState,
  SESSION_STATUS,
  sessionReducer,
} from "../../../../engine/session-state";
import { getSessionMetrics } from "../../../../engine/metrics";
import { generateEnglishText } from "../../../practice/word-list";
import { getPersonalBest } from "../../../practice/api/personal-bests-api";
import { startSession, finishSession } from "../../../practice/api/sessions-api";
import { saveGuestResult } from "../../../practice/lib/guest-results";
import { RaceCanvas } from "../components/RaceCanvas";
import { botProgress, getBotTargets } from "../lib/race-bots";
import { raceReplayPosition } from "../lib/race-replay";
import {
  createRaceState,
  RACE_STATE,
  raceReducer,
} from "../state/race-state";

const WORD_OPTIONS = [10, 25, 50, 100];

export function TypeRacePage() {
  const [race, dispatchRace] = useReducer(
    raceReducer,
    undefined,
    createRaceState,
  );
  const [wordCount, setWordCount] = useState(25);
  const [difficulty, setDifficulty] = useState("medium");
  const [text, setText] = useState(() => generateEnglishText(wordCount));
  const [sessionToken, setSessionToken] = useState(null);
  const [personalBest, setPersonalBest] = useState(null);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [rankings, setRankings] = useState([]);
  const [sessionState, dispatchSession] = useReducer(
    sessionReducer,
    {
      mode: "word",
      targetWordCount: wordCount,
      text,
    },
    createSessionState,
  );
  const startRef = useRef(null);
  const pausedRef = useRef(null);
  const reducedMotion = useMemo(
    () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  useEffect(() => {
    startSession({
      mode: "word",
      wordCount,
      source: "GAME",
    })
      .then((session) => {
        setText(session.text);
        setSessionToken(session.sessionToken);
        dispatchSession({
          type: "TEXT_RECEIVED",
          text: session.text,
        });
      })
      .catch(() => {
        setText(generateEnglishText(wordCount));
        setSessionToken(null);
        dispatchSession({
          type: "TEXT_RECEIVED",
          text: generateEnglishText(wordCount),
        });
      });

    getPersonalBest({
      mode: "word",
      length: wordCount,
      contentType: "words",
    })
      .then(setPersonalBest)
      .catch(() => setPersonalBest(null));
  }, [wordCount]);

  useEffect(() => {
    if (race.status !== RACE_STATE.COUNTDOWN) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      dispatchRace({
        type: "COUNTDOWN",
        countdown: race.countdown - 1,
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [race.countdown, race.status]);

  useEffect(() => {
    if (
      race.status === RACE_STATE.COUNTDOWN &&
      race.countdown === 0
    ) {
      dispatchRace({ type: "BEGIN", now: Date.now() });
    }
  }, [race.countdown, race.status]);

  useEffect(() => {
    if (race.status !== RACE_STATE.PLAYING) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      dispatchRace({
        type: "TICK",
        now: Date.now(),
      });
    }, 50);

    return () => window.clearInterval(timer);
  }, [race.status]);

  useEffect(() => {
    function handleVisibility() {
      if (document.hidden && race.status === RACE_STATE.PLAYING) {
        pausedRef.current = Date.now();
        setPaused(true);
        dispatchRace({ type: "PAUSE", now: Date.now() });
      }
    }

    function handleKey(event) {
      if (event.key === "Escape" && race.status === RACE_STATE.PLAYING) {
        pausedRef.current = Date.now();
        setPaused(true);
        dispatchRace({ type: "PAUSE", now: Date.now() });
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("keydown", handleKey);
    };
  }, [race.status]);

  function handleKeyDown(event) {
    if (
      race.status !== RACE_STATE.PLAYING ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }

    dispatchSession({
      type: "KEYSTROKE",
      key: event.key,
      now: Date.now(),
    });
  }

  useEffect(() => {
    if (sessionState.status === SESSION_STATUS.FINISHED) {
      const activeElapsedMs = race.elapsedMs;
      const metrics = getSessionMetrics(sessionState, activeElapsedMs);
      window.setTimeout(() => {
        setResult(metrics);
        setRankings([
          { name: "You", position: 1, progress: 1 },
          { name: "Bots", position: 2, progress: 1 },
        ]);
        dispatchRace({ type: "FINISH" });
      }, 0);

      if (sessionToken) {
        finishSession({
          sessionToken,
          keystrokes: sessionState.keystrokes,
          finishedAt: Date.now(),
          finishedReason: "text",
          paused,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }).catch((finishError) => {
          saveGuestResult({
            source: "GAME",
            mode: `word:${wordCount}:words`,
            wpm: metrics.wpm,
            rawWpm: metrics.rawWpm,
            accuracy: metrics.accuracy,
            consistency: metrics.consistency,
            durationMs: activeElapsedMs,
            createdAt: new Date().toISOString(),
            paused,
          });
          setError(
            finishError.status === 401
              ? "Your session expired. The race was saved locally as unverified."
              : "The race could not be saved. It was kept locally as unverified.",
          );
        });
      } else {
        saveGuestResult({
          source: "GAME",
          mode: `word:${wordCount}:words`,
          wpm: metrics.wpm,
          rawWpm: metrics.rawWpm,
          accuracy: metrics.accuracy,
          consistency: metrics.consistency,
          durationMs: activeElapsedMs,
          createdAt: new Date().toISOString(),
          paused,
        });
      }
    }
  }, [paused, race.elapsedMs, sessionState, sessionToken, wordCount]);

  const elapsedMs = race.elapsedMs;
  const targetWpm = getBotTargets()[difficulty];
  const botProgressValue = botProgress(targetWpm, elapsedMs);
  const ghostPosition = personalBest
    ? raceReplayPosition(personalBest.replay, elapsedMs)
    : 0;
  const competitors = [
    {
      name: "You",
      progress: sessionState.typedText.length / text.length,
      color: "#7C6CFF",
    },
    {
      name: difficulty,
      progress: Math.min(1, botProgressValue / text.length),
      color: "#39FF88",
    },
    ...(personalBest
      ? [{
          name: "Ghost",
          progress: Math.min(1, ghostPosition / text.length),
          color: "#2EE6C5",
        }]
      : []),
  ];

  return (
    <section>
      {race.status === RACE_STATE.MENU && (
        <div className="space-y-4">
          <h1>Type Race</h1>
          <select
            value={wordCount}
            onChange={(event) => setWordCount(Number(event.target.value))}
          >
            {WORD_OPTIONS.map((count) => (
              <option key={count} value={count}>
                {count} words
              </option>
            ))}
          </select>
          <select
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
          >
            {["easy", "medium", "hard"].map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
          <p>
            Bot target: {targetWpm} WPM
          </p>
          <button type="button" onClick={() => dispatchRace({ type: "START" })}>
            Start
          </button>
        </div>
      )}

      {race.status === RACE_STATE.COUNTDOWN && (
        <p className="text-6xl">{race.countdown}</p>
      )}

      {race.status === RACE_STATE.PLAYING && (
        <div onKeyDown={handleKeyDown}>
          <RaceCanvas
            competitors={competitors}
            reducedMotion={reducedMotion}
          />
          <p className="mt-4 font-mono text-[28px]">{text}</p>
          <p>
            {getSessionMetrics(sessionState, elapsedMs).wpm.toFixed(0)} WPM
          </p>
        </div>
      )}

      {race.status === RACE_STATE.PAUSED && (
        <div>
          <p>Paused, unranked</p>
          <button
            type="button"
            onClick={() => {
              dispatchRace({ type: "RESUME", now: Date.now() });
              setPaused(true);
            }}
          >
            Resume
          </button>
          <button
            type="button"
            onClick={() => dispatchRace({ type: "QUIT" })}
          >
            Quit
          </button>
        </div>
      )}

      {race.status === RACE_STATE.OVER && result && (
        <div>
          <h1>Result</h1>
          {paused && <p>Paused, unranked</p>}
          <p>{result.wpm.toFixed(1)} WPM</p>
          <p>{result.accuracy.toFixed(1)}% accuracy</p>
          <ul>
            {rankings.map((ranking) => (
              <li key={ranking.name}>{ranking.position}. {ranking.name}</li>
            ))}
          </ul>
          {error && <p>{error}</p>}
          <a href="/stats">Weak-key drill</a>
        </div>
      )}
    </section>
  );
}
