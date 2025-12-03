import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import MedicinesPage from './pages/MedicinesPage';
import ProfilePage from './pages/ProfilePage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsOfServicePage from './pages/TermsOfServicePage';
import NotFoundPage from './pages/NotFoundPage';
import HistoryPage from './pages/HistoryPage';
import ArchivedMedicinesPage from './pages/ArchivedMedicinesPage';
import CaregiversPage from './pages/CaregiversPage';
import CareForPage from './pages/CareForPage';
import BottomNav from './components/BottomNav';
import Spinner from './components/Spinner';
import Button from './components/Button';
import Modal from './components/Modal';
import ViewModeBanner from './components/ViewModeBanner';
import Onboarding from './components/Onboarding';
import AuthModal from './components/AuthModal'; // Import AuthModal
import TermsAndVerification from './components/TermsAndVerification';
import { useAuth } from './hooks/useAuth';
import { useCare } from './hooks/useCare';
import { updateUserDoc } from './services/firebase';
import { usePageTracking } from './hooks/usePageTracking';
import { refreshNotificationToken } from './services/notifications';
import { logPWAInstalled, logPWALaunch, setUserProperties } from './services/analytics';
import { migrateTimeTo24HourFormat } from './services/migrations';
import AuthActionPage from './pages/AuthActionPage';

const RouteTracker: React.FC = () => {
    usePageTracking();
    return null;
}

const App: React.FC = () => {
  const { user, loading, userData, refreshUserData } = useAuth();
  const { isViewingAsCaregiver, myPatients } = useCare();
  const [tzModalOpen, setTzModalOpen] = useState(false);
  const [currentTimezone, setCurrentTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [onboardingCompletedOnDevice, setOnboardingCompletedOnDevice] = useState(false);

  // Handle chunk loading errors (when app updates and old chunks are gone)
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      const isChunkError = event.message?.includes('Failed to fetch dynamically imported module') ||
                          event.message?.includes('Importing a module script failed') ||
                          event.message?.includes('error loading dynamically imported module');
      
      if (isChunkError) {
        event.preventDefault();
        console.log('Chunk loading error detected, reloading page...');
        // Reload the page to get the latest version
        window.location.reload();
      }
    };

    window.addEventListener('error', handleError);
    
    // Also handle unhandled promise rejections for dynamic imports
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const error = event.reason?.message || event.reason?.toString() || '';
      const isChunkError = error.includes('Failed to fetch') || 
                          error.includes('dynamically imported module') ||
                          error.includes('Importing a module script failed');
      
      if (isChunkError) {
        event.preventDefault();
        console.log('Chunk loading error detected (promise), reloading page...');
        window.location.reload();
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Register service worker for push notifications
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/firebase-messaging-sw.js')
        .then((registration) => {
          console.log('Service Worker registered:', registration);
        })
        .catch((error) => {
          console.error('Service Worker registration failed:', error);
        });
    }
  }, []);

  // Refresh notification token when user logs in
  useEffect(() => {
    if (user && !user.isAnonymous) {
      refreshNotificationToken().catch(err => {
        console.error('Failed to refresh notification token:', err);
      });
      
      // Set user properties for analytics
      setUserProperties({ userId: user.uid });
    }
    
    // Run time format migration for all users
    if (user) {
      migrateTimeTo24HourFormat(user.uid).catch(err => {
        console.error('Time migration failed:', err);
      });
    }
  }, [user]);

  // Track PWA install and launch events
  useEffect(() => {
    // Detect if app is running as PWA
    const isPWA = window.matchMedia('(display-mode: standalone)').matches ||
                  (window.navigator as any).standalone === true;
    
    if (isPWA) {
      logPWALaunch();
    }

    // Listen for PWA install event
    window.addEventListener('appinstalled', () => {
      logPWAInstalled();
    });
  }, []);

  useEffect(() => {
    const completed = localStorage.getItem('onboardingCompleted') === 'true';
    setOnboardingCompletedOnDevice(completed);
    
    document.documentElement.classList.toggle('dark', userData?.theme === 'dark');
    document.documentElement.classList.toggle('large-text', userData?.largeText === true);

    // Timezone change detection
    if (user && userData && !userData.timeZonePref && !isViewingAsCaregiver) {
      const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detectedTz !== userData.timeZone) {
        setCurrentTimezone(detectedTz);
        setTzModalOpen(true);
      }
    }
  }, [user, userData, isViewingAsCaregiver]);
  
  // Allow access to Auth Action Page (Email Verification) without login
  // We check the hash directly because we are outside the Router here
  const isAuthAction = window.location.hash.includes('/auth/action');

  if (isAuthAction) {
    return (
      <HashRouter>
        <Routes>
          <Route path="/auth/action" element={<AuthActionPage />} />
        </Routes>
      </HashRouter>
    );
  }

  const handleTzPrefSelect = async (pref: 'keep' | 'shift') => {
      if (!user) return;
      // If they shift, we also update their stored timezone to the new one. 
      const updateData = pref === 'shift'
        ? { timeZonePref: pref, timeZone: currentTimezone }
        : { timeZonePref: pref };
      
      await updateUserDoc(user.uid, updateData);
      await refreshUserData();
      setTzModalOpen(false);
  }

  const handleOnboardingComplete = async () => {
    localStorage.setItem('onboardingCompleted', 'true');
    setOnboardingCompletedOnDevice(true);
    if (user) {
        await updateUserDoc(user.uid, { onboardingComplete: true });
        await refreshUserData();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Spinner size="lg" />
      </div>
    );
  };

  // Force login if no user
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center mb-8 absolute top-10">
          <h1 className="text-3xl font-bold text-primary mb-2">Buzz Biotech</h1>
          <p className="text-text-muted">Your personal medication assistant</p>
        </div>
        <AuthModal onClose={() => {}} initialMode="signin" />
      </div>
    );
  }

  // Force Terms Acceptance and Email Verification
  // Phone users (with @phone.auth emails) skip email verification since they verified via SMS
  // Also detect phone users with null email (if credential linking failed)
  const isPhoneUser = user?.email?.endsWith('@phone.auth') || (!user?.email && !user?.isAnonymous);
  const needsVerification = !isPhoneUser && !user.emailVerified;
  const showTermsAndVerification = user && !user.isAnonymous && (!userData?.termsAccepted || needsVerification);

  const showOnboarding = userData && !userData.onboardingComplete && !onboardingCompletedOnDevice;
  if (showOnboarding) {
    return (
      <>
        <Onboarding onComplete={handleOnboardingComplete} />
        {showTermsAndVerification && <TermsAndVerification onComplete={refreshUserData} />}
      </>
    );
  }

  const showViewerControl = myPatients && myPatients.length > 0;

  return (
    <HashRouter>
      <RouteTracker />
      {showTermsAndVerification && <TermsAndVerification onComplete={refreshUserData} />}
      <div className="min-h-screen font-sans bg-background text-foreground">
        {showViewerControl && <ViewModeBanner />}
        <main className={`pb-16 ${showViewerControl ? 'pt-12' : ''}`}>
          <Routes>
            <Route path="/" element={<Navigate to="/home" />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/medicines" element={<MedicinesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/archived" element={<ArchivedMedicinesPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsOfServicePage />} />
            <Route path="/caregivers" element={<CaregiversPage />} />
            <Route path="/care-for" element={<CareForPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        {user && !isViewingAsCaregiver && <BottomNav />}
      </div>
      <Modal
        isOpen={tzModalOpen}
        onClose={() => handleTzPrefSelect('keep')} // Default to keeping times
        title="Time Zone Changed"
      >
        <div className="space-y-4">
            <p>Your device's time zone has changed to <span className="font-semibold">{currentTimezone}</span>. How should we handle your medication times?</p>
            <div className="space-y-2">
              <Button className="w-full" onClick={() => handleTzPrefSelect('shift')}>
                  Shift Times to New Zone
              </Button>
              <Button className="w-full" variant="ghost" onClick={() => handleTzPrefSelect('keep')}>
                  Keep Original Clock Times
              </Button>
            </div>
        </div>
      </Modal>
    </HashRouter>
  );
};

export default App;