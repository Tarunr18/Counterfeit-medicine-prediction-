import React, { useEffect, useState } from 'react';

const defaultNews = [
  {
    title: 'Global Surge in Fake Ozempic Pens Sparks Health Warnings',
    content:
      'Authorities in multiple countries have issued urgent alerts about counterfeit Ozempic pens, which contain insulin instead, leading to dangerous hypoglycemic shocks.',
    source: 'Reuters Health, 1 day ago',
    image:
      'https://live-production.wcms.abc-cdn.net.au/365ab18df411454e7cfb4b9952fc1d80?impolicy=wcms_crop_resize&cropH=2813&cropW=5000&xPos=0&yPos=48&width=862&height=485',
  },
  {
    title: "Interpol's Operation Pangea XVI Seizes $7 Million in Illicit Medicines",
    content:
      'A coordinated global crackdown has dismantled 30 criminal networks, resulting in the seizure of millions of potentially lethal counterfeit pills sold online.',
    source: 'Interpol Global News, 1 week ago',
    image:
      'https://www.interpol.int/var/interpol/storage/images/0/9/1/2/402190-2-eng-GB/c9995473100f-Operation-Pangea_Infographics-v2.jpg',
  },
  {
    title: 'FDA Unveils AI Initiative to Bolster Drug Supply Chain Security',
    content:
      'The U.S. FDA announced a new program utilizing AI to predict and intercept shipments of counterfeit pharmaceuticals before they enter the country.',
    source: 'FDA Press Office, 2 weeks ago',
    image:
      'https://cdn.sanity.io/images/0vv8moc6/pharmexec/22f5c264a5b15ff61f90a82f18d9d2e2c72e4ca2-1280x720.png?w=1280&max-h=720&fit=crop&auto=format',
  },
];

const NewsSliderSection = ({ darkMode, newsItems = defaultNews }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Automatically change slides every 3.5s
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % newsItems.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [newsItems.length]);

  return (
    <section
      id="news"
      className={`py-24 isolate ${
        darkMode ? 'bg-black' : 'bg-gray-50'
      }`}
    >
      <div className="container mx-auto max-w-7xl px-4 text-center">
        {/* Section title */}
        <h2
          className={`text-4xl font-extrabold ${
            darkMode ? 'text-white' : 'text-gray-900'
          }`}
        >
          The Global Fight Against Counterfeit Medicine
        </h2>

        <p
          className={`mt-4 max-w-3xl mx-auto text-lg ${
            darkMode ? 'text-gray-300' : 'text-gray-600'
          }`}
        >
          Stay informed with the latest developments and alerts from around the world.
        </p>

        {/* News container */}
        <div
          className={`mt-16 w-full max-w-5xl mx-auto rounded-xl border p-8 overflow-hidden relative h-[48rem] ${
            darkMode
              ? 'bg-gray-900/60 border-gray-700'
              : 'bg-white border-gray-200'
          }`}
        >
          {/* Animated scanner bar (optional visual effect) */}
          <div className="absolute top-4 left-0 right-0 mx-auto w-1/2 overflow-hidden">
            <div className="scanner-bar"></div>
          </div>

          {/* News slides */}
          {newsItems.map((item, index) => (
            <div
              key={index}
              className="absolute top-0 left-0 w-full h-full p-8 transition-opacity duration-1000 ease-in-out flex flex-col justify-center"
              style={{ opacity: index === currentIndex ? 1 : 0 }}
            >
              <h3
                className={`text-3xl font-bold ${
                  darkMode ? 'text-blue-400' : 'text-blue-600'
                }`}
              >
                {item.title}
              </h3>

              <p
                className={`mt-4 text-lg max-w-3xl mx-auto ${
                  darkMode ? 'text-gray-300' : 'text-gray-700'
                }`}
              >
                {item.content}
              </p>

              {/* ✅ Updated image (resized, centered, responsive) */}
              {item.image && (
                <img
                  src={item.image}
                  alt={item.title}
                  className="mx-auto mt-6 rounded-xl shadow-lg w-full max-w-3xl h-[22rem] md:h-[26rem] lg:h-[30rem] object-cover bg-gray-100 dark:bg-gray-800"
                />
              )}

              <p
                className={`mt-4 text-sm italic ${
                  darkMode ? 'text-gray-500' : 'text-gray-500'
                }`}
              >
                {item.source}
              </p>
            </div>
          ))}

          {/* Optional: Dots indicator */}
          <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2">
            {newsItems.map((_, index) => (
              <span
                key={index}
                className={`w-3 h-3 rounded-full transition-all ${
                  currentIndex === index
                    ? 'bg-blue-500 scale-110'
                    : 'bg-gray-400'
                }`}
              ></span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default NewsSliderSection;
