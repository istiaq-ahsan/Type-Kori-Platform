import PropTypes from "prop-types";

const KEYBOARD_ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
];

export function KeyboardHeatmap({ keys }) {
  const statsByKey = new Map(keys.map((key) => [key.token, key]));

  return (
    <div className="space-y-2">
      {KEYBOARD_ROWS.map((row) => (
        <div key={row.join()} className="flex justify-center gap-2">
          {row.map((key) => {
            const stat = statsByKey.get(key);
            const status =
              !stat || stat.attempts < 20
                ? "Not enough data"
                : stat.score > 0.6
                  ? "Weak"
                  : stat.score > 0.3
                    ? "Needs practice"
                    : "Good";

            return (
              <div
                key={key}
                title={`${key}: ${status}`}
                className="flex h-14 w-14 flex-col items-center justify-center rounded-md bg-surface text-sm"
              >
                <span>{key}</span>
                {status === "Not enough data" && (
                  <span className="text-[9px] text-untyped">No data</span>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

KeyboardHeatmap.propTypes = {
  keys: PropTypes.arrayOf(
    PropTypes.shape({
      token: PropTypes.string.isRequired,
      attempts: PropTypes.number.isRequired,
      score: PropTypes.number,
    }),
  ).isRequired,
};
