import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home/Home';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import AuthCallback from './pages/Auth/AuthCallback';
import Dashboard from './pages/Dashboard/Dashboard';
import Admin from './pages/Admin/Admin';
import Materials from './pages/Materials/Materials';
import MaterialValueDetail from './pages/Materials/MaterialValueDetail';
import MaterialDetail from './pages/Materials/MaterialDetail';
import Quiz from './pages/Quiz/Quiz';
import QuizPlay from './pages/Quiz/QuizPlay';
import QuizResult from './pages/Quiz/QuizResult';
import Simulations from './pages/Simulations/Simulations';
import SimulationDetail from './pages/Simulations/SimulationDetail';
import DailyChallenges from './pages/DailyChallenges/DailyChallenges';
import Achievements from './pages/Achievements/Achievements';
import "./pages/etika-navigation-overrides.css";
import Leaderboard from './pages/Leaderboard/Leaderboard';
import Profile from './pages/Profile/Profile';

function NotFound() {
  return (
    <div style={{ padding: '60px 24px', textAlign: 'center' }}>
      <h1>404 - Halaman Tidak Ditemukan</h1>
      <p>Halaman yang kamu cari tidak tersedia.</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        {/* AUTH */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* DASHBOARD & ADMIN */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/admin" element={<Admin />} />

        {/* MATERI */}
        <Route path="/materials" element={<Materials />} />
        <Route
          path="/materials/nilai/:valueSlug"
          element={<MaterialValueDetail />}
        />
        <Route path="/materials/:slug" element={<MaterialDetail />} />

        {/* KUIS */}
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/quiz/hasil/:attemptId" element={<QuizResult />} />
        <Route path="/quiz/:quizId" element={<QuizPlay />} />

        {/* SIMULASI */}
        <Route path="/simulations" element={<Simulations />} />
        <Route
          path="/simulations/:slug"
          element={<SimulationDetail />}
        />

        <Route
          path="/daily-challenges"
          element={<DailyChallenges />}
        />

        {/* POIN & PENCAPAIAN */}
        <Route path="/achievements" element={<Achievements />} />

        {/* PROFIL PENGGUNA */}
        <Route path="/profile" element={<Profile />} />

        {/* LEADERBOARD */}
        <Route path="/leaderboard" element={<Leaderboard />} />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
