import React from 'react';

const VeripillToolFooter = ({ darkMode }) => (
  <footer className={`${darkMode ? 'bg-gray-900 text-gray-300' : 'bg-gray-50 text-gray-700'} isolate`}>
    <div className="container mx-auto max-w-7xl px-4 py-12">
      <div className={`mt-12 border-t pt-6 text-center text-sm ${darkMode ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
        <p>&copy; {new Date().getFullYear()} Veripill Tools. All rights reserved.</p>
        <p className="text-sm mt-1">Disclaimer: This tool is for informational purposes only and is not a substitute for professional medical advice.</p>
      </div>
    </div>
  </footer>
);

export default VeripillToolFooter;
