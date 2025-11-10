import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

function Splash({ darkMode }) {
  const navigate = useNavigate();
  const [isExiting, setIsExiting] = useState(false);

  const videoUrl =
    'https://media.istockphoto.com/id/1194467255/video/the-store-thats-got-your-wellness-covered.mp4?s=mp4-640x640-is&k=20&c=liNVfh3LdEXil3kpubhKuu8407tnv9vLUDR96YX4Gdo= ';

  const handleClick = () => {
    setIsExiting(true);
    setTimeout(() => {
      navigate('/home');
    }, 1000); // Matches animation duration
  };

  return (
    <AnimatePresence>
      {!isExiting && (
        <motion.div
          key="splash"
          className="relative min-h-screen w-full overflow-hidden"
          initial={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.1 }}
          transition={{ duration: 1, ease: 'easeInOut' }}
        >
          <video
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
            src={videoUrl}
          />
          <div className="absolute inset-0 bg-black/55" />

          <div className="relative z-10 min-h-screen w-full flex items-center justify-center">
            <div className="text-center px-6">
              <h1 className="text-4xl md:text-6xl font-extrabold text-white drop-shadow mb-6">
                Fight Counterfeit Medicines
              </h1>
              <p className="text-white/90 text-lg md:text-xl max-w-2xl mx-auto mb-10">
                Verify authenticity and keep your family safe. Start your Veripill journey now.
              </p>
              <button
                onClick={handleClick}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl transition-all transform hover:scale-105 shadow-lg"
              >
                Let's Start
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Splash;
