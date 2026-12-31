import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { replayPositionAt } from "../lib/replay";

export function GhostCursor({
  replay,
  startTime,
  enabled,
  textContainer,
}) {
  const cursorRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!enabled || !replay || !startTime || !textContainer) {
      return undefined;
    }

    const update = () => {
      const position = replayPositionAt(replay, performance.now() - startTime);
      const target = textContainer.querySelector(
        `[data-character-index="${position}"]`,
      );
      const cursor = cursorRef.current;

      if (cursor) {
        if (target) {
          const containerRect = textContainer.getBoundingClientRect();
          const targetRect = target.getBoundingClientRect();
          cursor.style.transform = `translate(${targetRect.left - containerRect.left}px, ${targetRect.top - containerRect.top}px)`;
          cursor.style.opacity =
            position >= replay[replay.length - 1]?.position + 1
              ? "0.35"
              : "0.7";
          cursor.style.display = "block";
        } else {
          cursor.style.opacity = "0.35";
        }
      }

      frameRef.current = window.requestAnimationFrame(update);
    };

    const observer = new ResizeObserver(update);
    observer.observe(textContainer);
    frameRef.current = window.requestAnimationFrame(update);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frameRef.current);
    };
  }, [enabled, replay, startTime, textContainer]);

  return (
    <span
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none absolute h-8 w-0.5 bg-highlight"
      style={{ display: "none" }}
    />
  );
}

GhostCursor.propTypes = {
  replay: PropTypes.arrayOf(
    PropTypes.shape({
      position: PropTypes.number.isRequired,
      timestamp: PropTypes.number.isRequired,
    }),
  ),
  startTime: PropTypes.number,
  enabled: PropTypes.bool.isRequired,
  textContainer: PropTypes.object,
};
