import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheckIcon } from '../components/icons';
import Breadcrumb from '../components/Breadcrumb';
import FeedbackForm from '../components/FeedbackForm';
import { saveFeedback } from '../utils/feedbackStorage';
import { prepareImageForModel, isSupportedFormat } from '../utils/imageConverter';

function Report({ darkMode }) {
  const navigate = useNavigate();
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [concerns, setConcerns] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      try {
        // Check if format is supported
        if (!isSupportedFormat(file)) {
          setError('Unsupported image format. Please use JPEG, PNG, WebP, or other common formats.');
          return;
        }
        
        setIsProcessing(true);
        setError('');
        
        // Convert and prepare image for model
        const { blob, dataUrl } = await prepareImageForModel(file);
        
        setImageFile(blob);
        setImagePreview(dataUrl);
        
        console.log(`Report image converted: ${file.type} -> ${blob.type}, Size: ${(blob.size / 1024).toFixed(2)} KB`);
      } catch (err) {
        console.error('Error processing image:', err);
        setError('Failed to process image. Please try another file.');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imagePreview || !concerns.trim()) {
      alert('Please provide both an image and your concerns.');
      return;
    }
    
    if (!imageFile) {
      alert('Please wait for image processing to complete.');
      return;
    }

    const formData = new FormData();
    formData.append('image', imageFile, 'report-image.jpg');
    formData.append('concerns', concerns);

    try {
      const response = await fetch('http://localhost:8000/api/report/', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setIsSubmitted(true);
        setShowFeedback(true);
      } else {
        alert('Failed to submit report. Please try again.');
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      alert('An error occurred. Please try again.');
    }
  };

  const handleFeedbackSubmit = async (feedbackData) => {
    await saveFeedback({
      ...feedbackData,
      from: 'report',
      verificationMode: 'report',
    });
  };

  const handleSkipFeedback = () => {
    navigate('/');
  };

  const breadcrumbItems = [
    { label: 'Home', link: '/' },
    { label: 'Report' }
  ];

  return (
    <div className="container mx-auto max-w-4xl py-20 px-4 isolate">
      <Breadcrumb items={breadcrumbItems} darkMode={darkMode} />
      {isSubmitted ? (
        <div className={`${darkMode ? 'bg-black/30 border border-gray-700' : 'bg-white border border-gray-200'} backdrop-blur-lg p-8 rounded-xl shadow-xl`}>
          <div className="text-center">
            <ShieldCheckIcon />
            <h2 className={`text-2xl font-bold mt-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Report Submitted</h2>
            <p className={`mt-4 text-base ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Thank you for helping keep our community safe. Our team will review your submission and take the necessary actions.</p>
          </div>
          {showFeedback && (
            <FeedbackForm
              darkMode={darkMode}
              feedbackType="report"
              onSubmit={handleFeedbackSubmit}
              onSkip={handleSkipFeedback}
            />
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={`${darkMode ? 'bg-black/30 border border-gray-700' : 'bg-white border border-gray-200'} backdrop-blur-lg p-8 rounded-xl shadow-xl`}>
          <h2 className={`text-2xl font-bold text-center ${darkMode ? 'text-white' : 'text-gray-900'}`}>Report Suspected Medicine</h2>
          <p className={`mt-2 text-center mb-8 text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Please upload an image of the suspected counterfeit medicine below.</p>
          <div className="mb-6 text-right">
            <button type="button" onClick={() => navigate('/')} className={`text-sm font-semibold py-2 px-4 rounded-lg transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'}`}>← Back to Home</button>
          </div>
          <div className="space-y-6">
            {error && (
              <div className={`p-3 rounded-lg ${darkMode ? 'bg-red-900/30 border border-red-800 text-red-200' : 'bg-red-50 border border-red-200 text-red-700'}`}>
                {error}
              </div>
            )}
            {isProcessing && (
              <div className={`p-3 rounded-lg ${darkMode ? 'bg-blue-900/30 border border-blue-800 text-blue-200' : 'bg-blue-50 border border-blue-200 text-blue-700'}`}>
                Processing image...
              </div>
            )}
            <div>
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Upload Image</label>
              <div className="flex items-center justify-center w-full">
                <label htmlFor="dropzone-file" className={`flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer ${darkMode ? 'border-gray-600 bg-gray-800/50 hover:bg-gray-800/80' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'}`}>
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="max-h-full max-w-full rounded-lg" />
                  ) : (
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <svg className={`w-8 h-8 mb-4 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"/></svg>
                      <p className={`mb-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}><span className="font-semibold">Click to upload</span> or drag and drop</p>
                      <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>PNG or JPG</p>
                    </div>
                  )}
                  <input id="dropzone-file" name="image" type="file" className="hidden" accept="image/*" onChange={handleImageChange} required />
                </label>
              </div>
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Concerns/Issues</label>
              <textarea
                value={concerns}
                onChange={(e) => setConcerns(e.target.value)}
                className={`w-full p-3 border rounded-lg ${darkMode ? 'bg-gray-800 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                rows="4"
                placeholder="Describe your concerns about the medicine..."
                required
              />
            </div>
          </div>
          <div className="mt-8 flex justify-end">
            <button type="submit" className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-8 rounded-lg transition-all transform hover:scale-105 shadow-lg">Submit Report</button>
          </div>
        </form>
      )}
    </div>
  );
}

export default Report;
