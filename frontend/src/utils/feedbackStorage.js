/**
 * Utility functions for storing and managing user feedback locally
 */

const STORAGE_KEY = 'veripill-feedback';
const EXPORT_FILENAME = 'veripill-feedback.json';

/**
 * Get all feedback from localStorage
 */
export const getStoredFeedback = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error reading feedback from storage:', error);
    return [];
  }
};

/**
 * Save feedback to localStorage
 */
export const saveFeedback = (feedbackData) => {
  try {
    const existingFeedback = getStoredFeedback();
    const updatedFeedback = [
      ...existingFeedback,
      {
        id: Date.now().toString(),
        ...feedbackData,
      },
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedFeedback));
    return Promise.resolve(updatedFeedback);
  } catch (error) {
    console.error('Error saving feedback:', error);
    return Promise.reject(error);
  }
};

/**
 * Export all feedback as JSON file
 */
export const exportFeedbackAsJSON = () => {
  try {
    const feedback = getStoredFeedback();
    const jsonString = JSON.stringify(feedback, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = EXPORT_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    console.error('Error exporting feedback:', error);
    return false;
  }
};

/**
 * Clear all stored feedback
 */
export const clearStoredFeedback = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing feedback:', error);
    return false;
  }
};

/**
 * Get feedback statistics
 */
export const getFeedbackStats = () => {
  const feedback = getStoredFeedback();
  if (feedback.length === 0) {
    return {
      total: 0,
      averageRating: 0,
      byType: {},
    };
  }

  const total = feedback.length;
  const sumRatings = feedback.reduce((sum, f) => sum + (f.rating || 0), 0);
  const averageRating = sumRatings / total;

  const byType = feedback.reduce((acc, f) => {
    const type = f.type || 'unknown';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  return {
    total,
    averageRating: Math.round(averageRating * 10) / 10,
    byType,
  };
};
