import React from 'react';
import { LogoIcon } from './icons';

const VeripillFooter = ({ darkMode }) => (
  <footer className={`${darkMode ? 'bg-gray-900 text-gray-300' : 'bg-gray-50 text-gray-700'} isolate`}>
    <div className="container mx-auto max-w-7xl px-4 py-12">
      <div className={`grid grid-cols-1 md:grid-cols-4 gap-8 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
        <div>
          <div className="flex items-center space-x-2 mb-4"><LogoIcon /><h1 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Veripill</h1></div>
          <p className="text-sm">Protecting your health with AI-powered medicine authentication. Trusted by healthcare professionals worldwide.</p>
          <div className="flex space-x-4 mt-4">
            <button type="button" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'} underline-offset-2 hover:underline`}>FB</button>
            <button type="button" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'} underline-offset-2 hover:underline`}>TW</button>
            <button type="button" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'} underline-offset-2 hover:underline`}>IN</button>
          </div>
        </div>
        <div>
          <h3 className={`font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Quick Links</h3>
          <ul className="space-y-2 text-sm">
            <li><a href="#features" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'}`}>Features</a></li>
            <li><a href="#howitworks" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'}`}>How It Works</a></li>
            <li><a href="#safety" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'}`}>Safety & Trust</a></li>
            <li><a href="#download" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'}`}>Web Tool</a></li>
          </ul>
        </div>
        <div>
          <h3 className={`font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Support</h3>
          <ul className="space-y-2 text-sm">
            <li><button type="button" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'}`}>Help Center</button></li>
            <li><button type="button" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'}`}>Contact Us</button></li>
            <li><button type="button" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'}`}>Privacy Policy</button></li>
            <li><button type="button" className={`${darkMode ? 'hover:text-white' : 'hover:text-gray-900'}`}>Terms of Service</button></li>
          </ul>
        </div>
        <div>
          <h3 className={`font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Contact Info</h3>
          <ul className="space-y-2 text-sm">
            <li>support@veripill.com</li>
            <li>+1 (555) 123-4567</li>
            <li>San Francisco, CA</li>
          </ul>
        </div>
      </div>
      <div className={`mt-12 border-t pt-6 text-center text-sm ${darkMode ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-500'}`}>
        <p>&copy; {new Date().getFullYear()} Veripill. All rights reserved.</p>
      </div>
    </div>
  </footer>
);

export default VeripillFooter;
