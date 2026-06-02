import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HomePage from "./pages/HomePage";
import ExploreIdeasPage from "./pages/ExploreIdeasPage";
import SkillRoadmapsPage from "./pages/SkillRoadmapsPage";
import BuildRoadmapPage from "./pages/BuildRoadmapPage";
import DashboardPage from "./pages/DashboardPage";
import AuthPage from "./pages/AuthPage";

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen text-slate-100">
        <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 sm:px-6 lg:px-8">
          <Navbar />
          <main className="flex-1 py-8 sm:py-12">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/explore-ideas" element={<ExploreIdeasPage />} />
              <Route path="/skill-roadmaps" element={<SkillRoadmapsPage />} />
              <Route path="/build-my-roadmap" element={<BuildRoadmapPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/auth" element={<AuthPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </div>
    </AuthProvider>
  );
}

export default App;
