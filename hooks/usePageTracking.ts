
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { logScreenView } from '../services/monitoring';

/**
 * A simple hook that logs screen views to the monitoring service
 * whenever the route changes.
 */
export const usePageTracking = () => {
  const location = useLocation();

  useEffect(() => {
    logScreenView(location.pathname);
  }, [location.pathname]);
};