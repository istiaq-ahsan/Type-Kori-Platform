import PropTypes from "prop-types";

export function HistoryTable({ history }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="text-untyped">
            <th className="p-3">Date</th>
            <th className="p-3">Mode</th>
            <th className="p-3">WPM</th>
            <th className="p-3">Accuracy</th>
            <th className="p-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {history.map((item) => (
            <tr key={item.id} className="border-t border-untyped/20">
              <td className="p-3">
                {new Date(item.createdAt).toLocaleDateString()}
              </td>
              <td className="p-3">{item.mode}</td>
              <td className="p-3">{item.wpm.toFixed(1)}</td>
              <td className="p-3">{item.accuracy.toFixed(1)}%</td>
              <td className="p-3">
                {item.verified ? "Verified" : "Unverified"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

HistoryTable.propTypes = {
  history: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      createdAt: PropTypes.string.isRequired,
      mode: PropTypes.string.isRequired,
      wpm: PropTypes.number.isRequired,
      accuracy: PropTypes.number.isRequired,
      verified: PropTypes.bool.isRequired,
    }),
  ).isRequired,
};
