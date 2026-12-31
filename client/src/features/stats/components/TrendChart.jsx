import PropTypes from "prop-types";

export function TrendChart({ trends }) {
  const maxWpm = Math.max(1, ...trends.map((item) => item.wpm));

  return (
    <div className="flex h-48 items-end gap-1">
      {trends.map((item) => (
        <div
          key={item.date}
          title={`${item.date}: ${item.wpm.toFixed(1)} WPM`}
          className="flex-1 bg-accent"
          style={{ height: `${(item.wpm / maxWpm) * 100}%` }}
        />
      ))}
    </div>
  );
}

TrendChart.propTypes = {
  trends: PropTypes.arrayOf(
    PropTypes.shape({
      date: PropTypes.string.isRequired,
      wpm: PropTypes.number.isRequired,
    }),
  ).isRequired,
};
