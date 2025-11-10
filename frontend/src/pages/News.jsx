import React from 'react';
import { useNavigate } from 'react-router-dom';
import NewsSliderSection from '../sections/NewsSliderSection';

function News({ darkMode }) {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto px-4 py-12">
      <div className={`${darkMode ? 'bg-black/30 border border-gray-700' : 'bg-white border border-gray-200'} backdrop-blur-lg p-8 rounded-xl shadow-xl mb-8`}>
        <div className="flex items-center justify-between mb-4">
          <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>News</h1>
          <button 
            onClick={() => navigate('/home')} 
            className={`text-sm font-semibold py-2 px-4 rounded-lg transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'}`}
          >
            ← Back to Home
          </button>
        </div>
      </div>
      <NewsSliderSection darkMode={darkMode} />
    </div>
  );
}

export default News;

