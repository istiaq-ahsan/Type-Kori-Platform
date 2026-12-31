import { Navigate, Route, Routes } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { PracticePage } from "../features/practice/pages/PracticePage";
import { GamesPage } from "../features/games/pages/GamesPage";
import { GamePage } from "../features/games/pages/GamePage";
import { RacePage } from "../features/race/pages/RacePage";
import { StatsPage } from "../features/stats/pages/StatsPage";
import { LeaderboardPage } from "../features/leaderboard/pages/LeaderboardPage";
import { ProfilePage } from "../features/profile/pages/ProfilePage";
import { SettingsPage } from "../features/settings/pages/SettingsPage";
import { AuthPage } from "../features/auth/pages/AuthPage";
import { TypeRacePage } from "../features/games/type-race/pages/TypeRacePage";

export function Router() {
  return (
    <div className="min-h-screen bg-bg text-typed">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Routes>
          <Route path="/" element={<PracticePage />} />
          <Route path="/games" element={<GamesPage />} />
          <Route path="/games/type-race" element={<TypeRacePage />} />
          <Route path="/games/:slug" element={<GamePage />} />
          <Route path="/race/:code" element={<RacePage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/u/:username" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
