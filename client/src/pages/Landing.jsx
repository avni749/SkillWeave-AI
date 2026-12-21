import { useState, useEffect } from 'react';
import '../components/landing/landingTheme.css';
import LandingNavbar from '../components/landing/LandingNavbar';
import HeroSection from '../components/landing/HeroSection';
import ProblemSolutionSection from '../components/landing/ProblemSolutionSection';
import CoreModulesSection from '../components/landing/CoreModulesSection';
import CollaborationWorkflowSection from '../components/landing/CollaborationWorkflowSection';
import UpcomingCapabilitiesSection from '../components/landing/UpcomingCapabilitiesSection';
import FinalCtaSection from '../components/landing/FinalCtaSection';
import LandingFooter from '../components/landing/LandingFooter';

const Landing = () => {
  const [darkMode, setDarkMode] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const syncTheme = () => {
      setDarkMode(document.documentElement.classList.contains('dark'));
    };
    window.addEventListener('storage', syncTheme);
    return () => window.removeEventListener('storage', syncTheme);
  }, []);

  const toggleTheme = () => {
    const nextDark = !darkMode;
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
    setDarkMode(nextDark);
  };

  return (
    <div className="landing-root min-h-screen flex flex-col">
      <LandingNavbar darkMode={darkMode} onToggleTheme={toggleTheme} />
      <main className="flex-1">
        <HeroSection />
        <ProblemSolutionSection />
        <CoreModulesSection />
        <CollaborationWorkflowSection />
        <UpcomingCapabilitiesSection />
        <FinalCtaSection />
      </main>
      <LandingFooter />
    </div>
  );
};

export default Landing;
