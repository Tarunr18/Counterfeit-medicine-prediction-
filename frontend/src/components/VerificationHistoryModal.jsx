import React, { useState, useEffect } from 'react';
import { CloseIcon } from './icons';
import {
  getVerificationHistory,
  getVerificationStats,
  deleteVerification,
  clearVerificationHistory,
  exportHistoryAsJSON,
  searchHistory,
} from '../utils/verificationHistory';

function VerificationHistoryModal({ darkMode, isOpen, onClose, onSelectVerification }) {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredHistory, setFilteredHistory] = useState([]);

  useEffect(() => {
    if (isOpen) {
      loadHistory();
    }
  }, [isOpen]);

  useEffect(() => {
    if (searchTerm.trim()) {
      setFilteredHistory(searchHistory(searchTerm));
    } else {
      setFilteredHistory(history);
    }
  }, [searchTerm, history]);

  const loadHistory = () => {
    const allHistory = getVerificationHistory();
    setHistory(allHistory);
    setFilteredHistory(allHistory);
    setStats(getVerificationStats());
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this verification?')) {
      deleteVerification(id);
      loadHistory();
    }
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all verification history? This action cannot be undone.')) {
      clearVerificationHistory();
      loadHistory();
      alert('All verification history has been cleared.');
    }
  };

  const handleExport = () => {
    if (exportHistoryAsJSON()) {
      alert('History exported successfully!');
    } else {
      alert('Failed to export history.');
    }
  };

  const getResultBadge = (record) => {
    const isCounterfeit = record.result.isCounterfeit;
    const confidence = record.result.confidence || 0;
    
    return (
      <div className="flex items-center gap-2">
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
          isCounterfeit
            ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
            : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
        }`}>
          {isCounterfeit ? '⚠️ Counterfeit' : '✓ Genuine'}
        </span>
        <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
          {confidence}% confidence
        </span>
      </div>
    );
  };

  const getModeIcon = (mode) => {
    switch (mode) {
      case 'image':
        return '📷';
      case 'ocr':
        return '📝';
      case 'qr':
        return '🔲';
      default:
        return '🔍';
    }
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
      <div className={`relative w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-xl shadow-2xl ${
        darkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'
      }`}>
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${
          darkMode ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Verification History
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className={`text-3xl font-bold ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                  {stats.total}
                </div>
                <div className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Total Verifications
                </div>
              </div>
              <div className="text-center">
                <div className={`text-3xl font-bold ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                  {stats.genuine}
                </div>
                <div className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Genuine
                </div>
              </div>
              <div className="text-center">
                <div className={`text-3xl font-bold ${darkMode ? 'text-red-400' : 'text-red-600'}`}>
                  {stats.counterfeit}
                </div>
                <div className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Counterfeit
                </div>
              </div>
              <div className="text-center">
                <div className={`text-3xl font-bold ${darkMode ? 'text-yellow-400' : 'text-yellow-600'}`}>
                  {stats.averageConfidence}%
                </div>
                <div className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Avg Confidence
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className={`p-4 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <input
            type="text"
            placeholder="Search by medicine name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              darkMode
                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
            }`}
          />
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[50vh] p-6">
          {filteredHistory.length === 0 ? (
            <div className={`text-center py-12 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <p className="text-lg">
                {searchTerm ? 'No matching verifications found.' : 'No verification history yet.'}
              </p>
              <p className="text-sm mt-2">
                {searchTerm ? 'Try a different search term.' : 'Verified medicines will appear here.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHistory.map((record) => (
                <div
                  key={record.id}
                  className={`p-4 rounded-lg border ${
                    darkMode
                      ? 'bg-gray-900/50 border-gray-700 hover:bg-gray-900/70'
                      : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                  } transition-colors cursor-pointer`}
                  onClick={() => onSelectVerification && onSelectVerification(record)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xl">{getModeIcon(record.mode)}</span>
                        <h3 className={`text-lg font-semibold ${
                          darkMode ? 'text-white' : 'text-gray-900'
                        }`}>
                          {record.medicineName}
                        </h3>
                      </div>
                      
                      {getResultBadge(record)}
                      
                      <p className={`text-sm mt-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        {record.result.message}
                      </p>
                      
                      <div className={`text-xs mt-2 ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                        {record.date}
                      </div>
                    </div>
                    
                    {record.imageDataUrl && (
                      <img 
                        src={record.imageDataUrl} 
                        alt="Medicine"
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    )}
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(record.id);
                      }}
                      className={`p-2 rounded-lg transition-colors ${
                        darkMode
                          ? 'hover:bg-red-900/30 text-red-400'
                          : 'hover:bg-red-50 text-red-600'
                      }`}
                    >
                      🗑️
                    </button>
                  </div>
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
            onClick={handleClearAll}
            disabled={history.length === 0}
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
              disabled={history.length === 0}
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

export default VerificationHistoryModal;
