import React from 'react';
import { Link } from 'react-router-dom';

const Breadcrumb = ({ items, darkMode }) => {
  return (
    <nav className="flex mb-4" aria-label="Breadcrumb">
      <ol className="inline-flex items-center space-x-1 md:space-x-3">
        {items.map((item, index) => (
          <li key={index} className="inline-flex items-center">
            {index > 0 && (
              <svg className={`w-3 h-3 mx-1 ${darkMode ? 'text-gray-400' : 'text-gray-400'}`} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 6 10">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m1 9 4-4-4-4"/>
              </svg>
            )}
            {item.link ? (
              <Link to={item.link} className={`inline-flex items-center text-sm font-medium hover:text-blue-600 ${darkMode ? 'text-gray-400 hover:text-blue-400' : 'text-gray-700 hover:text-blue-600'}`}>
                {item.icon && <span className="mr-2">{item.icon}</span>}
                {item.label}
              </Link>
            ) : (
              <span className={`inline-flex items-center text-sm font-medium ${darkMode ? 'text-gray-200' : 'text-gray-500'}`}>
                {item.icon && <span className="mr-2">{item.icon}</span>}
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
