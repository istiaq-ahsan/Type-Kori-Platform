import { useEffect, useState } from "react";
import { getDrill, getStats, getWeakKeys } from "../api/stats-api";
import { KeyboardHeatmap } from "../components/KeyboardHeatmap";
import { TrendChart } from "../components/TrendChart";
import { HistoryTable } from "../components/HistoryTable";

export function StatsPage() {
  const [days, setDays] = useState(30);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState(null);
  const [weakKeys, setWeakKeys] = useState(null);
  const [drill, setDrill] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      getStats({ days, page }),
      getWeakKeys(),
    ])
      .then(([nextStats, nextWeakKeys]) => {
        setStats(nextStats);
        setWeakKeys(nextWeakKeys);
      })
      .catch((loadError) => setError(loadError.message));
  }, [days, page]);

  async function handleDrill() {
    try {
      setDrill(await getDrill());
    } catch (loadError) {
      setError(loadError.message);
    }
  }

  if (error) {
    return <p className="text-error">{error}</p>;
  }

  if (!stats || !weakKeys) {
    return <p className="text-untyped">Loading dashboard...</p>;
  }

  const empty = stats.totalVerifiedSessions === 0;

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-4xl">Dashboard</h1>
        {empty && (
          <p className="mt-3 text-untyped">
            Complete a verified typing session to unlock trends and weak-key drills.
          </p>
        )}
      </header>

      {!empty && (
        <>
          <section>
            <div className="mb-4 flex gap-2">
              {[7, 30, 90].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDays(value)}
                  className={`rounded-md px-3 py-1 ${
                    days === value
                      ? "bg-accent text-bg"
                      : "bg-surface text-untyped"
                  }`}
                >
                  {value} days
                </button>
              ))}
            </div>
            <TrendChart trends={stats.trends} />
          </section>

          <section>
            <h2 className="mb-4 text-2xl">Keyboard heatmap</h2>
            <KeyboardHeatmap keys={weakKeys.keys} />
          </section>

          <section>
            {weakKeys.unlocked ? (
              <button
                type="button"
                onClick={handleDrill}
                className="rounded-md bg-accent px-4 py-2 text-bg"
              >
                Start weak-key drill
              </button>
            ) : (
              <p className="text-untyped">
                Complete at least 20 attempts per key to unlock a weak-key drill.
              </p>
            )}
            {drill && (
              <p className="mt-4 rounded-md bg-surface p-4 font-mono">
                {drill.text}
              </p>
            )}
          </section>
        </>
      )}

      <section>
        <h2 className="mb-4 text-2xl">History</h2>
        {stats.history.length > 0 ? (
          <>
            <HistoryTable history={stats.history} />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={
                  page * stats.pagination.pageSize >=
                  stats.pagination.total
                }
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          </>
        ) : (
          <p className="text-untyped">No typing history yet.</p>
        )}
      </section>
    </div>
  );
}
