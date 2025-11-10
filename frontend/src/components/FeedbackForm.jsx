import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function FeedbackForm({ darkMode, onSubmit, onSkip, feedbackType = 'verification' }) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [nextEnabled, setNextEnabled] = useState(false);
  const navigate = useNavigate();

  // After success, wait 3 seconds before enabling Next button
  useEffect(() => {
    let timer;
    if (isSuccess) {
      timer = setTimeout(() => setNextEnabled(true), 3000);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [isSuccess]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      alert('Please provide a rating');
      return;
    }

    setIsSubmitting(true);
    const feedbackData = {
      type: feedbackType,
      rating,
      comment: comment.trim(),
      timestamp: new Date().toISOString(),
      date: new Date().toLocaleString(),
    };

    try {
      await onSubmit(feedbackData);
      // Show success and lock the form
      setIsSuccess(true);
      setNextEnabled(false);
      // Reset form inputs
      setRating(0);
      setComment('');
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert('Failed to save feedback. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStar = (starValue) => {
    const isActive = starValue <= (hoveredRating || rating);
    return (
      <button
        key={starValue}
        type="button"
        className={`text-2xl transition-all transform hover:scale-110 ${
          isActive
            ? 'text-yellow-400'
            : darkMode
            ? 'text-gray-600'
            : 'text-gray-300'
        }`}
        onClick={() => setRating(starValue)}
        onMouseEnter={() => setHoveredRating(starValue)}
        onMouseLeave={() => setHoveredRating(0)}
      >
        ★
      </button>
    );
  };

  return (
    <div className={`mt-6 p-6 rounded-lg border ${
      darkMode 
        ? 'bg-gray-800/50 border-gray-700' 
        : 'bg-gray-50 border-gray-200'
    }`}>
      <h4 className={`text-lg font-semibold mb-3 ${
        darkMode ? 'text-white' : 'text-gray-900'
      }`}>
        Share Your Experience
      </h4>
      <p className={`text-sm mb-4 ${
        darkMode ? 'text-gray-300' : 'text-gray-600'
      }`}>
        How was your {feedbackType === 'verification' ? 'verification' : 'report submission'} experience?
      </p>

      {isSuccess ? (
        <div className={`rounded-lg p-4 mb-2 border ${
          darkMode
            ? 'bg-green-900/30 border-green-800 text-green-200'
            : 'bg-green-50 border-green-200 text-green-800'
        }`}>
          <div className="flex items-center justify-between gap-4">
            <span className="font-medium">Your feedback was successfully saved! Thank you 😊</span>
            <button
              type="button"
              onClick={() => navigate('/tool/image')}
              disabled={!nextEnabled}
              className={`px-4 py-2 rounded-lg font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                darkMode
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              {nextEnabled ? 'Next' : 'Next (3s)'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className={`block text-sm font-medium mb-2 ${
              darkMode ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Rating <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(renderStar)}
              {rating > 0 && (
                <span className={`ml-2 text-sm ${
                  darkMode ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  {rating === 1 ? 'Poor' : rating === 2 ? 'Fair' : rating === 3 ? 'Good' : rating === 4 ? 'Very Good' : 'Excellent'}
                </span>
              )}
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="feedback-comment" className={`block text-sm font-medium mb-2 ${
              darkMode ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Comments (Optional)
            </label>
            <textarea
              id="feedback-comment"
              rows="3"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us more about your experience..."
              className={`w-full px-3 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
              }`}
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isSubmitting || rating === 0}
              className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all transform hover:scale-105 disabled:scale-100 disabled:opacity-50 disabled:cursor-not-allowed ${
                darkMode
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className={`py-2 px-4 rounded-lg font-semibold transition-all ${
                  darkMode
                    ? 'bg-gray-700 hover:bg-gray-600 text-white'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'
                }`}
              >
                Skip
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

export default FeedbackForm;
