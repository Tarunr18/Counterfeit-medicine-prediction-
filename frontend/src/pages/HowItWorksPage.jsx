import React from 'react';

const HowItWorksSection = ({ darkMode }) => (
  <section id="howitworks" className="py-20 isolate">
    <div className="container mx-auto max-w-5xl px-4 text-center">
      <h2 className={`text-3xl font-extrabold ${darkMode ? 'text-white' : 'text-gray-900'}`}>How Veripill Works</h2>
      <p className={`mt-4 max-w-2xl mx-auto text-base ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
        Three simple steps to verify your medicines and protect your health.
      </p>
      <div className="mt-16 grid md:grid-cols-2 gap-12 items-start">
        <div className="grid grid-cols-1 gap-8 items-start relative">
          <div className="hidden md:block absolute top-10 left-0 w-full h-0.5">
            <svg width="100%" height="2" className={`stroke-current ${darkMode ? 'text-gray-700' : 'text-gray-300'}`}>
              <line x1="0" y1="1" x2="100%" y2="1" strokeWidth="2" strokeDasharray="8 8" />
            </svg>
          </div>
          <div className="relative flex flex-col items-center">
            <div className={`w-20 h-20 rounded-full border-2 flex items-center justify-center text-2xl font-bold z-10 ${darkMode ? 'bg-gray-900 border-blue-400 text-blue-400' : 'bg-blue-50 border-blue-400 text-blue-600'}`}>01</div>
            <h3 className={`mt-5 text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Scan Medicine</h3>
            <p className={`mt-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Simply open the app and scan your medicine packaging, pills, or prescription bottle using your phone's camera.</p>
          </div>
          <div className="relative flex flex-col items-center">
            <div className={`w-20 h-20 rounded-full border-2 flex items-center justify-center text-2xl font-bold z-10 ${darkMode ? 'bg-gray-900 border-blue-400 text-blue-400' : 'bg-blue-50 border-blue-400 text-blue-600'}`}>02</div>
            <h3 className={`mt-5 text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>AI Analysis</h3>
            <p className={`mt-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Our advanced AI instantly analyzes the visual features, text, and packaging details against our comprehensive database.</p>
          </div>
          <div className="relative flex flex-col items-center">
            <div className={`w-20 h-20 rounded-full border-2 flex items-center justify-center text-2xl font-bold z-10 ${darkMode ? 'bg-gray-900 border-blue-400 text-blue-400' : 'bg-blue-50 border-blue-400 text-blue-600'}`}>03</div>
            <h3 className={`mt-5 text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Get Results</h3>
            <p className={`mt-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Receive immediate verification results with detailed information about authenticity and safety recommendations.</p>
          </div>
        </div>
        <div className="flex justify-center items-center">
          <div className={`w-full max-w-md h-80 rounded-lg shadow-lg flex items-center justify-center ${darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <div className="text-center">
              <svg className={`w-16 h-16 mx-auto mb-4 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
              <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>App Screenshot Placeholder</p>
            </div>
          </div>
        </div>
      </div>
      <div className={`mt-12 inline-flex items-center px-4 py-2 rounded-full border ${darkMode ? 'bg-gray-900/60 border-gray-700 text-green-300' : 'bg-green-50 border-green-200 text-green-700'}`}>
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
        Average verification time: Under 3 seconds
      </div>
    </div>
  </section>
);

export default HowItWorksSection;
