import React from 'react';
import WhyChooseSection from '../sections/WhyChooseSection';
import Breadcrumb from '../components/Breadcrumb';

const FeaturesPage = ({ darkMode }) => {
  const breadcrumbItems = [
    { label: 'Home', link: '/' },
    { label: 'Features' }
  ];

  return (
    <div className="container mx-auto p-4">
      <Breadcrumb items={breadcrumbItems} darkMode={darkMode} />
      <WhyChooseSection darkMode={darkMode} />
    </div>
  );
};

export default FeaturesPage;
