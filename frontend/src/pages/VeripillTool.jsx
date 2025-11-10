import React from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';

import VeripillToolHeader from '../components/VeripillToolHeader';
import VeripillToolHomePage from '../components/VeripillToolHomePage';
import VerificationPage from '../components/VerificationPage';
import VeripillToolFooter from '../components/VeripillToolFooter';

function VeripillTool({ darkMode }) {
  const navigate = useNavigate();

  const handleToolNavigation = (pageId) => {
    if (!pageId || pageId === 'home') {
      navigate('/tool');
    } else {
      navigate(`/tool/${pageId}`);
    }
  };

  const breadcrumbItems = [
    { label: 'Home', link: '/' },
    { label: 'Veripill Tool' }
  ];

  return (
    <div className={`${darkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-800'} min-h-screen flex flex-col`}>
      <Breadcrumb items={breadcrumbItems} darkMode={darkMode} />
      <VeripillToolHeader darkMode={darkMode} onNavigate={handleToolNavigation} />
      <main className="flex-grow">
        <Routes>
          <Route index element={<VeripillToolHomePage darkMode={darkMode} onNavigate={handleToolNavigation} />} />
          <Route path="ocr" element={<VerificationPage darkMode={darkMode} mode="ocr" />} />
          <Route path="qr" element={<VerificationPage darkMode={darkMode} mode="qr" />} />
          <Route path="image" element={<VerificationPage darkMode={darkMode} mode="image" />} />
          <Route path="*" element={<VeripillToolHomePage darkMode={darkMode} onNavigate={handleToolNavigation} />} />
        </Routes>
      </main>
      <VeripillToolFooter darkMode={darkMode} />
    </div>
  );
}

export default VeripillTool;
