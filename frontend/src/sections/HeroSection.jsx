import React from 'react';
import DemoVideo from '../components/DemoVideo';

const HeroSection = ({ darkMode, onNavigateToTool }) => {
  return (
    <section className="container mx-auto max-w-7xl px-4 pt-16 pb-20 isolate">
      <div className="text-center md:text-left">
        <p className="font-bold text-blue-400">Trusted Medicine Verification</p>
        <h2 className={`text-3xl md:text-5xl font-extrabold mt-2 leading-tight ${darkMode ? 'text-white' : 'text-gray-900'}`}>Detect Fake Medicines Instantly</h2>
        <p className={`mt-4 text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          Protect your health with AI-powered medicine authentication. Scan, verify, and ensure your medications are genuine and safe.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center md:justify-start space-y-4 sm:space-y-0 sm:space-x-4">
          <button onClick={() => onNavigateToTool('home')} className="w-full sm:w-auto bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-8 rounded-lg transition-all transform hover:scale-105 shadow-lg">
            Veripill 
          </button>
        </div>
      </div>
      
      {/* Demo Video in 2-column layout below */}
      <DemoVideo darkMode={darkMode} />
    </section>
  );
};

export default HeroSection;
