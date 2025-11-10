import React from 'react';
import NewsSliderSection from '../sections/NewsSliderSection';
import Breadcrumb from '../components/Breadcrumb';

const NewsPage = ({ darkMode }) => {
  const breadcrumbItems = [
    { label: 'Home', link: '/' },
    { label: 'News' }
  ];

  return (
    <div className="container mx-auto p-4">
      <Breadcrumb items={breadcrumbItems} darkMode={darkMode} />
      <NewsSliderSection darkMode={darkMode} />
    </div>
  );
};

export default NewsPage;
