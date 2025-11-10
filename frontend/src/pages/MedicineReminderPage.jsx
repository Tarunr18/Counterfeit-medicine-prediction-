import React from 'react';
import MedicineReminderWidget from '../components/MedicineReminderWidget';

const MedicineReminderPage = ({ darkMode }) => {
  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <MedicineReminderWidget darkMode={darkMode} />
    </div>
  );
};

export default MedicineReminderPage;