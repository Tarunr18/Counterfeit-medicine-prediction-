import React from 'react';

import HeroSection from '../sections/HeroSection';
import HowItWorksSection from '../sections/HowItWorksSection';
import CtaSection from '../sections/CtaSection';

const Home = ({ darkMode, onNavigateToTool }) => {
  return (
    <div className="container mx-auto p-4">
      <HeroSection darkMode={darkMode} onNavigateToTool={onNavigateToTool} />
      <HowItWorksSection darkMode={darkMode} />
      <CtaSection darkMode={darkMode} onNavigateToTool={onNavigateToTool} />
    </div>
  );
};

export default Home;
