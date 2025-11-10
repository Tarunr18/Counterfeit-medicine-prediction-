import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import FeedbackForm from '../components/FeedbackForm';
import { saveFeedback } from '../utils/feedbackStorage';

function Feedback({ darkMode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { from = 'verification', mode = 'image', result = null } = location.state || {};

  const handleFeedbackSubmit = async (feedbackData) => {
    await saveFeedback({
      ...feedbackData,
      from,
      verificationMode: mode,
      verificationResult: result ? {
        isCounterfeit: result.isCounterfeit,
        confidence: result.confidence,
        verifiedFromExcel: result.verifiedFromExcel,
      } : null,
    });
    // Do not navigate immediately; allow FeedbackForm to show success state
  };

  return (
    <div className="container mx-auto max-w-3xl py-20 px-4 isolate">
      <div className={`${darkMode ? 'bg-black/30 border border-gray-700' : 'bg-white border border-gray-200'} backdrop-blur-lg p-8 rounded-xl shadow-xl`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Feedback</h2>
          <button onClick={() => navigate(-1)} className={`text-sm font-semibold py-2 px-4 rounded-lg transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'}`}>
            ← Back
          </button>
        </div>
        <p className={`${darkMode ? 'text-gray-300' : 'text-gray-600'} mb-4`}>
          Help us improve by sharing your experience.
        </p>
        <FeedbackForm
          darkMode={darkMode}
          feedbackType={from === 'report' ? 'report' : 'verification'}
          onSubmit={handleFeedbackSubmit}
        />
      </div>
    </div>
  );
}

export default Feedback;
