import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';

// Shared Components
import VeripillHeader from './components/VeripillHeader';
import VeripillFooter from './components/VeripillFooter';
import Chatbot from './components/Chatbot';
import ChatbotFAB from './components/ChatbotFAB';
import StyleInjector from './components/Styles';

// Page Components
import Home from './pages/Home';
import VeripillTool from './pages/VeripillTool';
import Report from './pages/Report';
import FeaturesPage from './pages/FeaturesPage';
import NewsPage from './pages/NewsPage';
import HowItWorksPage from './pages/HowItWorksPage';
import MedicineReminderPage from './pages/MedicineReminderPage';
import Feedback from './pages/Feedback';
import Splash from './pages/Splash';

function AppRoutes() {
  const [darkMode, setDarkMode] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleToggleDarkMode = () => {
    setDarkMode(prev => !prev);
  };

  useEffect(() => {
    try {
      localStorage.setItem('veripill-theme', darkMode ? 'dark' : 'light');
    } catch {}
  }, [darkMode]);

  // Check if current route is splash page
  const isSplashPage = location.pathname === '/';

  return (
    <>
      <StyleInjector />
      {isSplashPage ? (
        // Splash page without header/footer
        <Routes>
          <Route
            path="/"
            element={<Splash darkMode={darkMode} />}
          />
        </Routes>
      ) : (
        // All other pages with header/footer
        <div className={`min-h-screen ${darkMode ? "dark bg-gray-900 text-white" : "light-theme-bg text-gray-800"}`}>
          <VeripillHeader darkMode={darkMode} toggleDarkMode={handleToggleDarkMode} />
          <Routes>
            <Route
              path="/home"
              element={<Home darkMode={darkMode} onNavigateToTool={() => navigate('/tool')} />}
            />
            <Route
              path="/tool/*"
              element={<VeripillTool darkMode={darkMode} />}
            />
            <Route
              path="/report"
              element={<Report darkMode={darkMode} />}
            />
            <Route
              path="/features"
              element={<FeaturesPage darkMode={darkMode} />}
            />
            <Route
              path="/news"
              element={<NewsPage darkMode={darkMode} />}
            />
            <Route
              path="/how-it-works"
              element={<HowItWorksPage darkMode={darkMode} />}
            />
            <Route
              path="/medicine-reminder"
              element={<MedicineReminderPage darkMode={darkMode} />}
            />
            <Route
              path="/feedback"
              element={<Feedback darkMode={darkMode} />}
            />
          </Routes>
          <VeripillFooter darkMode={darkMode} />
          <Chatbot darkMode={darkMode} isChatOpen={isChatOpen} setIsChatOpen={setIsChatOpen} />
          <ChatbotFAB onClick={() => setIsChatOpen(!isChatOpen)} />
        </div>
      )}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
