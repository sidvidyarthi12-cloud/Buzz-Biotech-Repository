

import React from 'react';
import { NavLink } from 'react-router-dom';

const NotFoundPage: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-4">
      <h1 className="text-6xl font-bold text-accent-blue">404</h1>
      <p className="text-2xl mt-4">Page Not Found</p>
      <p className="text-text-muted mt-2">Sorry, the page you are looking for does not exist.</p>
      <NavLink to="/home" className="mt-6 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors">
        Go to Home
      </NavLink>
    </div>
  );
};

export default NotFoundPage;