import React, { useState, useEffect } from 'react';
import { CloseIcon } from './icons';
import { getStoredFeedback, exportFeedbackAsJSON, clearStoredFeedback, getFeedbackStats } from '../utils/feedbackStorage';

function FeedbackModal({ darkMode, isOpen, onClose }) {
  const [feedback, setFeedback] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadFeedback();
    }
  }, [isOpen]);

  const loadFeedback = () => {
    const allFeedback = getStoredFeedback();
    setFeedback(allFeedback);
    setStats(getFeedbackStats());
  };

  const handleExport = () => {
    if (exportFeedbackAsJSON()) {
      alert('Feedback exported successfully!');
    } else {
      alert('Failed to export feedback.');
    }
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear all feedback? This action cannot be undone.')) {
      clearStoredFeedback();
      loadFeedback();
      alert('All feedback has been cleared.');
    }
  };

  const getRatingStars = (rating) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className={`relative w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-xl shadow-2xl ${
        darkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'
      }`}>
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${
          darkMode ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            User Feedback
          </h2>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors ${
              darkMode 
                ? 'hover:bg-gray-700 text-gray-300' 
                : 'hover:bg-gray-100 text-gray-600'
            }`}
          >
            <CloseIcon />
          </button>
        </div>

        {/* Stats */}
        {stats && stats.total > 0 && (
          <div className={`p-6 border-b ${
            darkMode ? 'border-gray-700 bg-gray-900/50' : 'border-gray-200 bg-gray-50'
          }`}>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className={`text-3xl font-bold ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                  {stats.total}
                </div>
                <div className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Total Feedback
                </div>
              </div>
              <div className="text-center">
                <div className={`text-3xl font-bold ${darkMode ? 'text-yellow-400' : 'text-yellow-600'}`}>
                  {stats.averageRating}
                </div>
                <div className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Avg Rating
                </div>
              </div>
              <div className="text-center">
                <div className={`text-3xl font-bold ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                  {stats.byType.verification || 0}
                </div>
                <div className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Verifications
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="overflow-y-auto max-h-[60vh] p-6">
          {feedback.length === 0 ? (
            <div className={`text-center py-12 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <p className="text-lg">No feedback collected yet.</p>
              <p className="text-sm mt-2">Feedback will appear here after users submit ratings.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {feedback.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-lg border ${
                    darkMode
                      ? 'bg-gray-900/50 border-gray-700'
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-yellow-400 text-lg`}>
                          {getRatingStars(item.rating)}
                        </span>
                        <span className={`text-sm font-semibold ${
                          darkMode ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          {item.rating === 1 ? 'Poor' : item.rating === 2 ? 'Fair' : item.rating === 3 ? 'Good' : item.rating === 4 ? 'Very Good' : 'Excellent'}
                        </span>
                      </div>
                      <div className={`text-xs mt-1 ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                        {item.type === 'verification' ? '🔍 Verification' : '📋 Report'} • {item.date}
                      </div>
                    </div>
                  </div>
                  {item.comment && (
                    <p className={`mt-2 text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      "{item.comment}"
                    </p>
                  )}
                  {item.verificationMode && (
                    <div className={`mt-2 text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                      Mode: {item.verificationMode}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`flex items-center justify-between p-6 border-t ${
          darkMode ? 'border-gray-700 bg-gray-900/50' : 'border-gray-200 bg-gray-50'
        }`}>
          <button
            onClick={handleClear}
            disabled={feedback.length === 0}
            className={`px-4 py-2 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
              darkMode
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-red-100 hover:bg-red-200 text-red-700'
            }`}
          >
            Clear All
          </button>
          <div className="flex gap-3">
            <button
              onClick={handleExport}
              disabled={feedback.length === 0}
              className={`px-4 py-2 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                darkMode
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              Export JSON
            </button>
            <button
              onClick={onClose}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                darkMode
                  ? 'bg-gray-700 hover:bg-gray-600 text-white'
                  : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
              }`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FeedbackModal;
