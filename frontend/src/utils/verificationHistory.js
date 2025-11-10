/**
 * Utility functions for managing verification history and cache
 * Stores verification results locally for quick access and analytics
 */

const STORAGE_KEY = 'veripill-verification-history';
const MAX_HISTORY_ITEMS = 100; // Limit to prevent excessive storage usage

const sanitizeHistoryRecords = (records = []) => {
  let changed = false;
  const sanitized = records.map((record) => {
    if (record && Object.prototype.hasOwnProperty.call(record, 'medicineInfo')) {
      const { medicineInfo, ...rest } = record;
      changed = true;
      return rest;
    }
    return record;
  });

  return { sanitized, changed };
};

/**
 * Get all verification history from localStorage
 * @returns {Array} Array of verification records
 */
export const getVerificationHistory = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    const { sanitized, changed } = sanitizeHistoryRecords(parsed);

    if (changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    }

    return sanitized;
  } catch (error) {
    console.error('Error reading verification history:', error);
    return [];
  }
};

/**
 * Save a verification result to history
 * @param {Object} verificationData - The verification result data
 * @returns {Promise<Object>} The saved verification record
 */
export const saveVerificationToHistory = (verificationData) => {
  try {
    const history = getVerificationHistory();
    
    const record = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      date: new Date().toLocaleString(),
      medicineName: verificationData.medicineName || 'Unknown',
      mode: verificationData.mode || 'image', // image, ocr, qr
      result: {
        isCounterfeit: verificationData.isCounterfeit,
        confidence: verificationData.confidence,
        message: verificationData.message,
        predictions: verificationData.predictions || [],
        verifiedFromExcel: verificationData.verifiedFromExcel || false,
      },
      imageDataUrl: verificationData.imageDataUrl || null, // Store thumbnail
    };
    
    // Add to beginning of array (most recent first)
    const updatedHistory = [record, ...history];
    
    // Limit history size
    if (updatedHistory.length > MAX_HISTORY_ITEMS) {
      updatedHistory.splice(MAX_HISTORY_ITEMS);
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
    return Promise.resolve(record);
  } catch (error) {
    console.error('Error saving verification to history:', error);
    return Promise.reject(error);
  }
};

/**
 * Search verification history by medicine name
 * @param {string} medicineName - Medicine name to search for
 * @returns {Array} Matching verification records
 */
export const searchHistory = (medicineName) => {
  const history = getVerificationHistory();
  const searchTerm = medicineName.toLowerCase().trim();
  
  return history.filter(record => 
    record.medicineName.toLowerCase().includes(searchTerm)
  );
};

/**
 * Get verification statistics
 * @returns {Object} Statistics object
 */
export const getVerificationStats = () => {
  const history = getVerificationHistory();
  
  if (history.length === 0) {
    return {
      total: 0,
      counterfeit: 0,
      genuine: 0,
      averageConfidence: 0,
      byMode: {},
      recentVerifications: [],
    };
  }
  
  const counterfeit = history.filter(r => r.result.isCounterfeit).length;
  const genuine = history.length - counterfeit;
  
  const totalConfidence = history.reduce((sum, r) => sum + (r.result.confidence || 0), 0);
  const averageConfidence = (totalConfidence / history.length).toFixed(2);
  
  // Group by mode
  const byMode = history.reduce((acc, record) => {
    const mode = record.mode || 'unknown';
    acc[mode] = (acc[mode] || 0) + 1;
    return acc;
  }, {});
  
  // Get recent verifications (last 10)
  const recentVerifications = history.slice(0, 10);
  
  return {
    total: history.length,
    counterfeit,
    genuine,
    averageConfidence: parseFloat(averageConfidence),
    byMode,
    recentVerifications,
  };
};

/**
 * Check if a medicine has been verified recently (within last 24 hours)
 * @param {string} medicineName - Medicine name to check
 * @returns {Object|null} Most recent verification or null
 */
export const getCachedVerification = (medicineName) => {
  const history = getVerificationHistory();
  const searchTerm = medicineName.toLowerCase().trim();
  const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
  
  const recentMatch = history.find(record => {
    const matchesName = record.medicineName.toLowerCase() === searchTerm;
    const isRecent = new Date(record.timestamp).getTime() > oneDayAgo;
    return matchesName && isRecent;
  });
  
  return recentMatch || null;
};

/**
 * Delete a verification record by ID
 * @param {string} id - Record ID to delete
 * @returns {boolean} Success status
 */
export const deleteVerification = (id) => {
  try {
    const history = getVerificationHistory();
    const updatedHistory = history.filter(record => record.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
    return true;
  } catch (error) {
    console.error('Error deleting verification:', error);
    return false;
  }
};

/**
 * Clear all verification history
 * @returns {boolean} Success status
 */
export const clearVerificationHistory = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing verification history:', error);
    return false;
  }
};

/**
 * Export verification history as JSON
 * @returns {boolean} Success status
 */
export const exportHistoryAsJSON = () => {
  try {
    const history = getVerificationHistory();
    const jsonString = JSON.stringify(history, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `veripill-history-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    return true;
  } catch (error) {
    console.error('Error exporting history:', error);
    return false;
  }
};

/**
 * Get verification history grouped by date
 * @returns {Object} History grouped by date
 */
export const getHistoryByDate = () => {
  const history = getVerificationHistory();
  
  return history.reduce((acc, record) => {
    const date = new Date(record.timestamp).toLocaleDateString();
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(record);
    return acc;
  }, {});
};
