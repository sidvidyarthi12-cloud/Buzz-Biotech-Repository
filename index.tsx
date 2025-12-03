import './prodErrorOverlay'; // MUST be the first import to catch initialization errors.
import './index.css'; // Import Tailwind CSS

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CareProvider } from './context/CareContext';
import Boot from './_Boot';
import ErrorBoundary from './components/ErrorBoundary';

const rootElement = document.getElementById('root');
if (!rootElement) {
  // If root isn't found, the overlay can't be attached to the body either.
  // We'll throw an error which should be caught by the global handler.
  throw new Error("Fatal: Could not find the root element to mount the application.");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <Boot>
        <AuthProvider>
          <CareProvider>
            <App />
          </CareProvider>
        </AuthProvider>
      </Boot>
    </ErrorBoundary>
  </React.StrictMode>
);