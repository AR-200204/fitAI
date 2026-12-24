import { useEffect, useState } from "react";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import BodyProfilePage from "./pages/BodyProfilePage.jsx";
import TryOnPage from "./pages/TryOnPage.jsx";
import ResultsPage from "./pages/ResultsPage.jsx";
import { getHealth, getProfile, getRecentSessions } from "./services/api.js";

export default function App() {
  const [activePage, setActivePage] = useState("landing");
  const [backendOk, setBackendOk] = useState(false);
  const [profile, setProfile] = useState(null);
  const [sessions, setSessions] = useState([]);

  // Uploaded photos stay in browser memory only (never persisted to disk)
  const [photos, setPhotos] = useState({ front: null, side: null, back: null });
  const [garmentPhoto, setGarmentPhoto] = useState(null);

  const [tryOnResult, setTryOnResult] = useState(null);
  const [fitResult, setFitResult] = useState(null);

  const refreshBackendData = async () => {
    try {
      await getHealth();
      setBackendOk(true);
      const [p, s] = await Promise.all([getProfile(), getRecentSessions(10)]);
      setProfile(p);
      setSessions(s);
    } catch {
      setBackendOk(false);
    }
  };

  useEffect(() => {
    refreshBackendData();
  }, []);

  const handlePhotoChange = (slot, data) => {
    setPhotos((prev) => ({ ...prev, [slot]: data }));
  };

  const handleSessionComplete = ({ tryOnResult: nextTryOn, fitResult: nextFit }) => {
    if (nextTryOn !== undefined) setTryOnResult(nextTryOn);
    if (nextFit !== undefined) setFitResult(nextFit);
    getRecentSessions(10)
      .then(setSessions)
      .catch(() => {});
  };

  const navigate = (page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar
        activePage={activePage}
        onNavigate={navigate}
        backendOk={backendOk}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {activePage === "landing" && <LandingPage onNavigate={navigate} />}
        {activePage === "dashboard" && (
          <DashboardPage
            profile={profile}
            sessions={sessions}
            onNavigate={navigate}
            backendOk={backendOk}
          />
        )}
        {activePage === "profile" && (
          <BodyProfilePage
            profile={profile}
            onProfileSaved={setProfile}
            photos={photos}
            onPhotoChange={handlePhotoChange}
          />
        )}
        {activePage === "tryon" && (
          <TryOnPage
            profile={profile}
            personPhoto={photos.front}
            onPersonPhotoChange={(data) => handlePhotoChange("front", data)}
            garmentPhoto={garmentPhoto}
            onGarmentPhotoChange={setGarmentPhoto}
            onSessionComplete={handleSessionComplete}
            onNavigate={navigate}
            tryOnResult={tryOnResult}
            fitResult={fitResult}
          />
        )}
        {activePage === "results" && (
          <ResultsPage
            tryOnResult={tryOnResult}
            fitResult={fitResult}
            onNavigate={navigate}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
