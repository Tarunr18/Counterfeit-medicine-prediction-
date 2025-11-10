import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CameraIcon, UploadIcon } from './icons';
import { prepareImageForModel, isSupportedFormat } from '../utils/imageConverter';
import { saveVerificationToHistory, getCachedVerification } from '../utils/verificationHistory';
import VerificationHistoryModal from './VerificationHistoryModal';

function VerificationPage({ darkMode, mode = 'image' }) {
  const [source, setSource] = useState(null);
  const [imageSrc, setImageSrc] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [medicineName, setMedicineName] = useState('');
  const [stream, setStream] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [cachedResult, setCachedResult] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  }, [stream]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(err => {
        console.error('Video play failed:', err);
        setError('Failed to start the camera view. Please try again.');
      });
    }
  }, [stream]);

  // Check for cached verification when medicine name changes
  useEffect(() => {
    if (medicineName.trim().length > 2) {
      const cached = getCachedVerification(medicineName.trim());
      if (cached) {
        setCachedResult(cached);
      } else {
        setCachedResult(null);
      }
    } else {
      setCachedResult(null);
    }
  }, [medicineName]);

  const handleStartCamera = async () => {
    stopCamera();
    setSource('camera');
    setImageSrc(null);
    setResult(null);
    setError('');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setStream(mediaStream);
    } catch (err) {
      console.error('Camera access denied:', err);
      setError('Could not access the camera. Please check permissions and try again.');
    }
  };

  const handleFileUpload = async (event) => {
    stopCamera();
    setSource('file');
    const file = event.target.files[0];
    if (file) {
      try {
        // Check if format is supported
        if (!isSupportedFormat(file)) {
          setError('Unsupported image format. Please use JPEG, PNG, WebP, or other common formats.');
          return;
        }
        
        setLoading(true);
        setError('Processing image...');
        
        // Convert and prepare image for model
        const { blob, dataUrl } = await prepareImageForModel(file);
        
        setImageFile(blob);
        setImageSrc(dataUrl);
        setError('');
        setResult(null);
        setMedicineName(''); // Reset medicine name when new image is uploaded
        
        console.log(`Image converted: ${file.type} -> ${blob.type}, Size: ${(blob.size / 1024).toFixed(2)} KB`);
      } catch (err) {
        console.error('Error processing image:', err);
        setError('Failed to process image. Please try another file.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCapture = async () => {
    if (videoRef.current) {
      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to JPEG for better model compatibility and smaller size
        canvas.toBlob(async (blob) => {
          try {
            // Prepare image for model analysis
            const { blob: convertedBlob, dataUrl } = await prepareImageForModel(blob);
            setImageFile(convertedBlob);
            setImageSrc(dataUrl);
            console.log(`Camera image captured and converted: ${(convertedBlob.size / 1024).toFixed(2)} KB`);
          } catch (err) {
            console.error('Error processing captured image:', err);
            // Fallback to original blob if conversion fails
            const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
            setImageSrc(dataUrl);
            setImageFile(blob);
          }
        }, 'image/jpeg', 0.92);
        
        stopCamera();
      } catch (err) {
        console.error('Error capturing image:', err);
        setError('Failed to capture image. Please try again.');
      }
    }
  };

  const handleGetMedicineInfo = async () => {
    const trimmed = medicineName.trim();
    if (!trimmed) {
      setError('Please enter a medicine name first.');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/medicine-info/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ medicine_name: trimmed }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${response.status}`);
      }
      const data = await response.json();
      // Merge into result so existing UI renders it
      setResult(prev => ({
        ...prev,
        medicine_info: {
          name: data.name,
          description: data.description,
          uses: data.uses,
          side_effects: data.side_effects,
          source: data.source,
        },
      }));
      setError('');
    } catch (err) {
      console.error('Error fetching medicine info:', err);
      setError(err.message || 'Failed to fetch medicine info.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!medicineName.trim()) {
      setError('Medicine name is required.');
      return;
    }
    setLoading(true);
    setResult(null);
    setError('');

    try {
      const formData = new FormData();
      if (imageFile) {
        // Convert Blob to File with proper filename and extension
        const file = imageFile instanceof File 
          ? imageFile 
          : new File([imageFile], 'captured-image.jpg', { type: 'image/jpeg' });
        formData.append('image', file);
      } else {
        setError('No image to submit. Please capture or upload an image.');
        setLoading(false);
        return;
      }
      formData.append('medicine_name', medicineName.trim());

      const response = await fetch('http://localhost:8000/api/predict/', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.error || 'Unknown error'}`);
      }

      const data = await response.json();

      if (data.error) {
        setError(data.error);
      } else {
        const verificationResult = {
          isCounterfeit: data.is_counterfeit,
          confidence: data.confidence_score,
          message: data.message,
          predictions: data.predictions || [],
          extractedTexts: data.predictions ? data.predictions.map(p => p.extracted_text).filter(t => t) : [],
          ocrExtracted: data.ocr_extracted || null,
          excelMatches: data.excel_matches || [],
          excelNumMatches: data.excel_num_matches || 0,
          manual_medicine_match: data.manual_medicine_match || null,
          verified_from_manual_name: !!data.verified_from_manual_name,
          manual_name_matches: data.manual_name_matches || [],
          matchStrategy: data.match_strategy || data.ocr_match_strategy || null,
          verifiedFromExcel: !!data.verified_from_excel,
          verified: !!data.verified,
          verification_details: data.verification_details || null,
          medicine_info: data.medicine_info || null,
          gemini_medicine_info: data.gemini_medicine_info || null,
          gemini_structured_info: data.gemini_structured_info || null,
          gemini_summary: data.gemini_summary || null,
        };
        
        setResult(verificationResult);
        
        // Save to history
        saveVerificationToHistory({
          medicineName: medicineName.trim(),
          mode: mode,
          isCounterfeit: data.is_counterfeit,
          confidence: data.confidence_score,
          message: data.message,
          predictions: data.predictions || [],
          verifiedFromExcel: !!data.verified_from_excel,
          imageDataUrl: imageSrc, // Store thumbnail
        }).catch(err => console.error('Failed to save to history:', err));
      }
    } catch (err) {
      console.error('Error during verification:', err);
      setError(err.message || 'Failed to connect to verification service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetState = () => {
    stopCamera();
    setImageSrc(null);
    setImageFile(null);
    setMedicineName('');
    setResult(null);
    setError('');
    setSource(null);
    if (fileInputRef.current) { fileInputRef.current.value = ""; }
  };

  // Derive UI labels and behavior based on mode
  const titles = {
    ocr: 'Text (OCR) Verification',
    qr: 'QR Scan Verification',
    image: 'Image Analysis Verification'
  };
  const descriptions = {
    ocr: 'Capture or upload a photo of the label to extract and verify text.',
    qr: 'Use your camera to scan the QR or barcode on the packaging.',
    image: 'Capture or upload a photo of the medicine for visual analysis.'
  };
  const isQR = mode === 'qr';

  return (
    <div className="container mx-auto max-w-4xl py-12 px-4 isolate">
      <div className={`${darkMode ? 'bg-black/30 border border-gray-700' : 'bg-white border border-gray-200'} backdrop-blur-lg p-8 rounded-xl shadow-xl`}>
        <div className="flex items-center justify-between mb-2">
          <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{titles[mode] || 'Verification'}</h2>
          <div className="flex gap-2">
            <button 
              onClick={() => setIsHistoryOpen(true)} 
              className={`text-sm font-semibold py-2 px-4 rounded-lg transition-all ${darkMode ? 'bg-blue-700 hover:bg-blue-600 text-white' : 'bg-blue-100 hover:bg-blue-200 text-blue-800 border border-blue-200'}`}
            >
              📜 History
            </button>
            <button onClick={() => navigate('/')} className={`text-sm font-semibold py-2 px-4 rounded-lg transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'}`}>← Back to Home</button>
          </div>
        </div>
        <p className={`mt-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>{descriptions[mode] || 'Take a picture or upload an image for verification.'}</p>

        {/* Controls: QR mode should emphasize camera scan; OCR & Image allow upload */}
        <div className={`mt-6 grid grid-cols-1 ${isQR ? 'md:grid-cols-1' : 'md:grid-cols-2'} gap-4`}>
          <button onClick={handleStartCamera} className="w-full flex items-center justify-center bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-300 transform hover:scale-110"><CameraIcon />{isQR ? 'Start Scanner' : 'Use Camera'}</button>
          {!isQR && (
            <React.Fragment>
              <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
              <button onClick={() => fileInputRef.current.click()} className={`w-full flex items-center justify-center font-semibold py-3 px-4 rounded-lg shadow-md transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 ${darkMode ? 'bg-gray-700 text-white hover:bg-gray-600 focus:ring-gray-500' : 'bg-gray-100 text-gray-800 hover:bg-gray-200 focus:ring-gray-300 border border-gray-200'}`}><UploadIcon />Upload Image</button>
            </React.Fragment>
          )}
        </div>
        {error && <div className={`mt-4 text-center p-3 rounded-lg ${darkMode ? 'text-red-300 bg-red-900/50' : 'text-red-700 bg-red-50 border border-red-200'}`}>{error}</div>}
        <div className="mt-6">
          {(source === 'camera' && stream && !imageSrc) && (
            <div className={`w-full p-2 border-2 border-dashed rounded-lg ${darkMode ? 'border-gray-600 bg-black' : 'border-gray-300 bg-gray-50'}`}>
              <video ref={videoRef} autoPlay playsInline muted className="w-full rounded-md" />
              {!isQR && (
                <button onClick={handleCapture} className="mt-4 w-full bg-blue-500 text-white font-bold py-3 rounded-lg hover:bg-blue-600 transition-all duration-300 transform hover:scale-110">Take Snapshot</button>
              )}
            </div>
          )}
          {imageSrc && (
            <div className="text-center">
              <p className={`font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Image Preview:</p>
              <img src={imageSrc} alt="Verification" className="mx-auto rounded-lg shadow-md max-h-96" />
              <div className="mt-4">
                <label htmlFor="medicine-name" className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                  Medicine Name (Required - helps with AI analysis):
                </label>
                <input
                  type="text"
                  id="medicine-name"
                  value={medicineName}
                  onChange={(e) => {
                    setMedicineName(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter medicine name..."
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'}`}
                />
                {cachedResult && (
                  <div className={`mt-2 p-2 rounded-lg text-sm ${darkMode ? 'bg-blue-900/30 border border-blue-800 text-blue-200' : 'bg-blue-50 border border-blue-200 text-blue-700'}`}>
                    💡 Found in history: Verified {new Date(cachedResult.timestamp).toLocaleDateString()} - 
                    <span className={cachedResult.result.isCounterfeit ? 'text-red-500 font-semibold' : 'text-green-500 font-semibold'}>
                      {cachedResult.result.isCounterfeit ? ' Counterfeit' : ' Genuine'}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleGetMedicineInfo}
                  disabled={loading}
                  className={`mt-2 w-full font-medium py-2 rounded-lg transition-all duration-300 ${darkMode ? 'bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-400' : 'bg-blue-100 text-blue-800 hover:bg-blue-200 disabled:bg-gray-200'}`}
                >
                  {loading ? 'Loading...' : 'Get Info'}
                </button>
              </div>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden"></canvas>
        </div>
        {imageSrc && (
          <div className={`mt-6 border-t pt-6 flex flex-col sm:flex-row gap-4 ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <button
              onClick={handleSubmit}
              disabled={loading || !medicineName.trim()}
              className="flex-1 w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition-all duration-300 transform hover:scale-110 disabled:scale-100 disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {loading ? <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-6 w-6 mx-auto"></div> : 'Start Verification'}
            </button>
            <button onClick={resetState} className={`flex-1 w-full font-bold py-3 rounded-lg transition-all duration-300 transform hover:scale-110 ${darkMode ? 'bg-gray-600 text-white hover:bg-gray-500' : 'bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-200'}`}>Reset</button>
          </div>
        )}
        {result && (
          <div className={`mt-6 p-4 rounded-lg border ${
            result.manual_medicine_match
              ? (result.verified_from_manual_name ? (darkMode ? 'bg-green-900/50 border-green-700' : 'bg-green-50 border-green-200') : (darkMode ? 'bg-red-900/50 border-red-700' : 'bg-red-50 border-red-200'))
              : (result.verifiedFromExcel || !result.isCounterfeit ? (darkMode ? 'bg-green-900/50 border-green-700' : 'bg-green-50 border-green-200') : (darkMode ? 'bg-red-900/50 border-red-700' : 'bg-red-50 border-red-200'))
          }`}>
            <h3 className={`text-lg font-bold ${darkMode ? (result.isCounterfeit ? 'text-red-200' : 'text-green-200') : (result.isCounterfeit ? 'text-red-700' : 'text-green-700')}`}>
              {result.manual_medicine_match
                ? (result.verified_from_manual_name ? 'Authenticated via Manual Input' : 'Not Authenticated via Manual Input')
                : (result.verified ? 'Verified: All Details Matched' : (result.verifiedFromExcel ? 'Partially Verified: Found in Medicine Dataset' : (result.isCounterfeit ? 'Alert: Potential Counterfeit' : 'Result: Likely Authentic')))
              }
            </h3>
            {!result.manual_medicine_match && (
              <p className={`mt-1 ${darkMode ? (result.isCounterfeit ? 'text-red-300' : 'text-green-300') : (result.isCounterfeit ? 'text-red-700' : 'text-green-700')}`}>
                Image Analysis Confidence: {result.confidence ? result.confidence.toFixed(2) : '0.00'}%
              </p>
            )}
            <p className={`mt-1 ${darkMode ? (result.isCounterfeit ? 'text-red-200' : 'text-green-200') : (result.isCounterfeit ? 'text-red-600' : 'text-green-600')}`}>{result.message}</p>

            {/* Verification Details */}
           

            {/* Medicine Information Section */}
            {result.medicine_info && (
              <div className="mt-6">
                <h4 className={`text-xl font-bold mb-4 ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>Medicine Information</h4>
                <div className={`p-4 rounded-lg border ${darkMode ? 'bg-blue-900/20 border-blue-700' : 'bg-blue-50 border-blue-200'}`}>
                  <h5 className={`text-lg font-semibold mb-3 ${darkMode ? 'text-blue-200' : 'text-blue-800'}`}>{result.medicine_info.name}</h5>
                  <div className="space-y-3">
                    <div>
                      <span className={`font-medium ${darkMode ? 'text-blue-300' : 'text-blue-700'}`}>Description:</span>
                      <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.medicine_info.description}</p>
                    </div>
                    {result.medicine_info.uses && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-green-300' : 'text-green-700'}`}>Uses:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.medicine_info.uses}</p>
                      </div>
                    )}
                    {result.medicine_info.side_effects && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-red-300' : 'text-red-700'}`}>Side Effects:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.medicine_info.side_effects}</p>
                      </div>
                    )}
                    {result.medicine_info.source && (
                      <div className="mt-3">
                        <a
                          href={result.medicine_info.source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`text-sm underline ${darkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}
                        >
                          View Source
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Gemini Medicine Information Section */}
            {result.gemini_medicine_info && (
              <div className="mt-6">
                <h4 className={`text-xl font-bold mb-4 ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>AI-Generated Medicine Insights</h4>
                <div className={`p-4 rounded-lg border ${darkMode ? 'bg-purple-900/20 border-purple-700' : 'bg-purple-50 border-purple-200'}`}>
                  <div className="space-y-3">
                    {result.gemini_medicine_info.primary_uses && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-purple-300' : 'text-purple-700'}`}>Primary Uses:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_medicine_info.primary_uses}</p>
                      </div>
                    )}
                    {result.gemini_medicine_info.common_conditions && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-purple-300' : 'text-purple-700'}`}>Common Conditions:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_medicine_info.common_conditions}</p>
                      </div>
                    )}
                    {result.gemini_medicine_info.effectiveness_period && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-purple-300' : 'text-purple-700'}`}>Effectiveness Period:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_medicine_info.effectiveness_period}</p>
                      </div>
                    )}
                    {result.gemini_medicine_info.expiry_safety && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-purple-300' : 'text-purple-700'}`}>Expiry Safety:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_medicine_info.expiry_safety}</p>
                      </div>
                    )}
                    {result.gemini_medicine_info.post_expiry_risks && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-red-300' : 'text-red-700'}`}>Post-Expiry Risks:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_medicine_info.post_expiry_risks}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Gemini Summary Section */}
            {result.gemini_summary && (
              <div className="mt-6">
                <h4 className={`text-xl font-bold mb-4 ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>AI-Generated Medicine Summary</h4>
                <div className={`p-4 rounded-lg border ${darkMode ? 'bg-teal-900/20 border-teal-700' : 'bg-teal-50 border-teal-200'}`}>
                  <p className={`${darkMode ? 'text-gray-300' : 'text-gray-600'} leading-relaxed`}>{result.gemini_summary}</p>
                </div>
              </div>
            )}

            {/* Gemini Structured Information Section */}
            {result.gemini_structured_info && (
              <div className="mt-6">
                <h4 className={`text-xl font-bold mb-4 ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>AI-Extracted Medicine Details</h4>
                <div className={`p-4 rounded-lg border ${darkMode ? 'bg-cyan-900/20 border-cyan-700' : 'bg-cyan-50 border-cyan-200'}`}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {result.gemini_structured_info.brand_name && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>Brand Name:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_structured_info.brand_name}</p>
                      </div>
                    )}
                    {result.gemini_structured_info.generic_name && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>Generic Name:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_structured_info.generic_name}</p>
                      </div>
                    )}
                    {result.gemini_structured_info.manufacturer && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>Manufacturer:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_structured_info.manufacturer}</p>
                      </div>
                    )}
                    {result.gemini_structured_info.batch_number && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>Batch Number:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_structured_info.batch_number}</p>
                      </div>
                    )}
                    {result.gemini_structured_info.expiry_date && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>Expiry Date:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_structured_info.expiry_date}</p>
                      </div>
                    )}
                    {result.gemini_structured_info.dosage && (
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>Dosage:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_structured_info.dosage}</p>
                      </div>
                    )}
                    {result.gemini_structured_info.indications && (
                      <div className="md:col-span-2">
                        <span className={`font-medium ${darkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>Indications:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_structured_info.indications}</p>
                      </div>
                    )}
                    {result.gemini_structured_info.side_effects && (
                      <div className="md:col-span-2">
                        <span className={`font-medium ${darkMode ? 'text-red-300' : 'text-red-700'}`}>Side Effects:</span>
                        <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{result.gemini_structured_info.side_effects}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Manual Medicine Name Match Results - PRIMARY AUTHENTICATION */}
            {result.manual_medicine_match && (
              <div className="mt-6">
                <h4 className={`text-xl font-bold mb-4 ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>Medicine Authentication Status</h4>
                <div className={`p-6 rounded-lg border-2 ${
                  result.manual_medicine_match.verified
                    ? (darkMode ? 'bg-green-900/20 border-green-600' : 'bg-green-50 border-green-400')
                    : (darkMode ? 'bg-red-900/20 border-red-600' : 'bg-red-50 border-red-400')
                }`}>
                  <div className="flex items-center mb-4">
                    <div className={`w-6 h-6 rounded-full mr-3 ${
                      result.manual_medicine_match.verified ? 'bg-green-500' : 'bg-red-500'
                    } flex items-center justify-center`}>
                      <span className="text-white text-sm font-bold">
                        {result.manual_medicine_match.verified ? '✓' : '✗'}
                      </span>
                    </div>
                    <div>
                      <h5 className={`text-lg font-semibold ${
                        result.manual_medicine_match.verified
                          ? (darkMode ? 'text-green-300' : 'text-green-800')
                          : (darkMode ? 'text-red-300' : 'text-red-800')
                      }`}>
                        {result.manual_medicine_match.verified ? 'AUTHENTICATED' : 'NOT AUTHENTICATED'}
                      </h5>
                      <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Medicine verification based on dataset lookup
                      </p>
                    </div>
                  </div>

                  <div className="mb-3">
                    <span className={`font-medium ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Entered Medicine Name:</span>
                    <p className={`mt-1 font-mono text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      "{result.manual_medicine_match.medicine_name}"
                    </p>
                  </div>

                  {result.manual_medicine_match.matched_brand && (
                    <div className="mb-3">
                      <span className={`font-medium ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Best Match Found:</span>
                      <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        {result.manual_medicine_match.matched_brand} ({result.manual_medicine_match.brand_score.toFixed(1)}% similarity)
                      </p>
                    </div>
                  )}

                  {result.manual_name_matches && result.manual_name_matches.length > 0 && (
                    <div className="mt-4">
                      <span className={`font-medium ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Dataset Records:</span>
                      <div className={`mt-2 p-3 rounded border ${
                        darkMode ? 'bg-gray-800 border-gray-600' : 'bg-gray-50 border-gray-200'
                      }`}>
                        {result.manual_name_matches.map((match, idx) => (
                          <div key={idx} className={`mb-2 pb-2 ${idx < result.manual_name_matches.length - 1 ? 'border-b border-gray-300' : ''}`}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                              <div><strong>Brand:</strong> {match['Brand Name']}</div>
                              <div><strong>Manufacturer:</strong> {match['Manufacturer']}</div>
                              <div><strong>Batch:</strong> {match['Batch number']}</div>
                              <div><strong>MFG Date:</strong> {match['Date of manufacturing']}</div>
                              <div className="md:col-span-2"><strong>Expiry Date:</strong> {match['Date of expiry']}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Manual Medicine Name Match Results - PRIMARY AUTHENTICATION */}
            {result.manual_medicine_match && (
              <div className="mt-6">
                <h4 className={`text-xl font-bold mb-4 ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>Medicine Authentication Status</h4>
                <div className={`p-6 rounded-lg border-2 ${
                  result.manual_medicine_match.verified
                    ? (darkMode ? 'bg-green-900/20 border-green-600' : 'bg-green-50 border-green-400')
                    : (darkMode ? 'bg-red-900/20 border-red-600' : 'bg-red-50 border-red-400')
                }`}>
                  <div className="flex items-center mb-4">
                    <div className={`w-6 h-6 rounded-full mr-3 ${
                      result.manual_medicine_match.verified ? 'bg-green-500' : 'bg-red-500'
                    } flex items-center justify-center`}>
                      <span className="text-white text-sm font-bold">
                        {result.manual_medicine_match.verified ? '✓' : '✗'}
                      </span>
                    </div>
                    <div>
                      <h5 className={`text-lg font-semibold ${
                        result.manual_medicine_match.verified
                          ? (darkMode ? 'text-green-300' : 'text-green-800')
                          : (darkMode ? 'text-red-300' : 'text-red-800')
                      }`}>
                        {result.manual_medicine_match.verified ? 'AUTHENTICATED' : 'NOT AUTHENTICATED'}
                      </h5>
                      <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Medicine verification based on dataset lookup
                      </p>
                    </div>
                  </div>

                  <div className="mb-3">
                    <span className={`font-medium ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Entered Medicine Name:</span>
                    <p className={`mt-1 font-mono text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      "{result.manual_medicine_match.medicine_name}"
                    </p>
                  </div>

                  {result.manual_medicine_match.matched_brand && (
                    <div className="mb-3">
                      <span className={`font-medium ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Best Match Found:</span>
                      <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        {result.manual_medicine_match.matched_brand} ({result.manual_medicine_match.brand_score.toFixed(1)}% similarity)
                      </p>
                    </div>
                  )}

                  {result.manual_name_matches && result.manual_name_matches.length > 0 && (
                    <div className="mt-4">
                      <span className={`font-medium ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Dataset Records:</span>
                      <div className={`mt-2 p-3 rounded border ${
                        darkMode ? 'bg-gray-800 border-gray-600' : 'bg-gray-50 border-gray-200'
                      }`}>
                        {result.manual_name_matches.map((match, idx) => (
                          <div key={idx} className={`text-sm ${idx < result.manual_name_matches.length - 1 ? 'border-b border-gray-700 pb-2 mb-2' : ''}`}>
                            <strong>Brand:</strong> {match['Brand Name']}, <strong>Manufacturer:</strong> {match['Manufacturer']}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* New Gemini Safety Analysis and Medicine Info from Predictions */}
            {result.predictions && result.predictions.some(p => p.safety_analysis || p.medicine_info) && (
              <div className="mt-6">
                <h4 className={`text-xl font-bold mb-4 ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>Gemini Analysis from Detected Regions</h4>
                {result.predictions.map((pred, index) => (
                  (pred.safety_analysis || pred.medicine_info) && (
                    <div key={index} className={`mb-4 p-4 rounded-lg border ${darkMode ? 'bg-indigo-900/20 border-indigo-700' : 'bg-indigo-50 border-indigo-200'}`}>
                      <h5 className={`text-lg font-semibold mb-3 ${darkMode ? 'text-indigo-200' : 'text-indigo-800'}`}>
                        Region {index + 1} ({pred.class_name || pred.class})
                      </h5>
                      {pred.safety_analysis && (
                        <div className="mb-3">
                          <span className={`font-medium ${darkMode ? 'text-orange-300' : 'text-orange-700'}`}>Safety Analysis:</span>
                          <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{pred.safety_analysis}</p>
                        </div>
                      )}
                      {pred.medicine_info && (
                        <div>
                          <span className={`font-medium ${darkMode ? 'text-green-300' : 'text-green-700'}`}>Medicine Information:</span>
                          <p className={`mt-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{pred.medicine_info}</p>
                        </div>
                      )}
                    </div>
                  )
                ))}
              </div>
            )}
            
          </div>
        )}
      </div>
      
      {/* Verification History Modal */}
      <VerificationHistoryModal
        darkMode={darkMode}
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelectVerification={(record) => {
          // Load verification from history
          setMedicineName(record.medicineName);
          if (record.imageDataUrl) {
            setImageSrc(record.imageDataUrl);
          }
          setResult(record.result);
          setIsHistoryOpen(false);
        }}
      />
    </div>
  );
}

export default VerificationPage;
