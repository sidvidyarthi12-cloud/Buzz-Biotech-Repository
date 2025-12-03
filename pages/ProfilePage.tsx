import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useCare } from '../hooks/useCare';
import { updateUserDoc } from '../services/firebase';
import { deleteAccount, signOut, sendEmailVerification, checkEmailVerified } from '../auth';
import Button from '../components/Button';
import ConfirmationModal from '../components/ConfirmationModal';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArchiveIcon, HistoryIcon, ChevronRightIcon, UsersIcon, RefreshIcon } from '../components/Icons';
import Snackbar from '../components/Snackbar';
import AuthModal from '../components/AuthModal';
import { 
  requestNotificationPermission, 
  deleteNotificationToken, 
  areNotificationsEnabled,
  setupForegroundMessageListener 
} from '../services/notifications';
import '/src/styles/profile.css';

const ProfileLink: React.FC<{ to: string, icon: React.ReactNode, children: React.ReactNode }> = ({ to, icon, children }) => (
  <NavLink to={to} className="profile-link">
    <div className="profile-link-icon">{icon}</div>
    <div className="profile-link-content">{children}</div>
    <ChevronRightIcon className="profile-link-chevron" />
  </NavLink>
);

const ProfilePage: React.FC = () => {
  const { user, userData, refreshUserData } = useAuth();
  const { isViewingAsCaregiver } = useCare();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [pushNotificationsEnabled, setPushNotificationsEnabled] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const navigate = useNavigate();
  
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"signin"|"signup">("signin");

  // Debug: Log when buttons are clicked
  const handleAuthModalOpen = (mode: "signin" | "signup") => {
    console.log('Opening auth modal with mode:', mode);
    setAuthMode(mode);
    setShowAuth(true);
  };

  // Removed the useEffect that called refreshUserData when modal closes
  // because AuthModal already calls it before closing

  // Check notification permission status on mount
  useEffect(() => {
    setPushNotificationsEnabled(areNotificationsEnabled());
    // Check email verification status
    checkEmailVerified().then(verified => setEmailVerified(verified));
  }, []);

  // Recheck email verification when user changes
  useEffect(() => {
    if (user && user.email) {
      checkEmailVerified().then(verified => setEmailVerified(verified));
    }
  }, [user]);

  // Set up foreground message listener
  useEffect(() => {
    const unsubscribe = setupForegroundMessageListener((payload) => {
      console.log('Received foreground message:', payload);
      // Show snackbar or update UI when notification received
      if (payload.notification?.body) {
        setSnackbar(payload.notification.body);
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleToggle = async (field: 'remindersOn' | 'largeText') => {
    if (!user || !userData || isViewingAsCaregiver) return;
    
    // Special handling for remindersOn toggle
    if (field === 'remindersOn') {
      const turningOn = !userData.remindersOn;
      
      if (turningOn) {
        // When turning on reminders, also request push notification permission
        console.log('🔔 Turning on reminders, requesting permission...');
        try {
          const success = await requestNotificationPermission();
          console.log('🔔 Permission result:', success);
          if (success) {
            await updateUserDoc(user.uid, { remindersOn: true });
            setPushNotificationsEnabled(true);
            setSnackbar('Reminders enabled! You\'ll receive push notifications.');
            console.log('✅ Reminders enabled and token registered');
          } else {
            console.log('❌ Permission denied or failed');
            setSnackbar('Please allow notifications in your browser/phone settings to enable reminders.');
            return; // Don't toggle if permission denied
          }
        } catch (error) {
          console.error('❌ Error enabling notifications:', error);
          setSnackbar('Failed to enable notifications. Please try again.');
          return;
        }
      } else {
        // When turning off reminders
        console.log('🔕 Turning off reminders');
        await updateUserDoc(user.uid, { remindersOn: false });
        setSnackbar('Reminders disabled');
      }
      
      await refreshUserData();
      return;
    }
    
    // For other toggles (like largeText)
    const newValue = !userData[field];
    await updateUserDoc(user.uid, { [field]: newValue });
    await refreshUserData();
  };

  const handlePushNotificationToggle = async () => {
    if (!user || isViewingAsCaregiver) {
      setSnackbar('Please sign in to enable push notifications');
      return;
    }

    try {
      if (pushNotificationsEnabled) {
        // Disable notifications
        // Optimistically update UI
        setPushNotificationsEnabled(false);
        await deleteNotificationToken();
        setSnackbar('Push notifications disabled');
      } else {
        // Enable notifications
        const success = await requestNotificationPermission();
        if (success) {
          // Optimistically update UI
          setPushNotificationsEnabled(true);
          // Persist to Firestore
          await updateUserDoc(user.uid, { remindersOn: true });
          setSnackbar('Push notifications enabled! You\'ll receive reminders 15 minutes before each dose.');
        } else {
          setSnackbar('Failed to enable push notifications. Please check your browser settings.');
        }
      }
    } catch (error) {
      console.error('Error toggling push notifications:', error);
      // Revert state on error
      setPushNotificationsEnabled(!pushNotificationsEnabled);
      setSnackbar('An error occurred. Please try again.');
    }
  };

  const handleResendVerification = async () => {
    try {
      setCheckingVerification(true);
      await sendEmailVerification();
      setSnackbar('Verification email sent! Check your inbox and spam folder.');
    } catch (error: any) {
      setSnackbar(error?.message || 'Failed to send verification email');
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleCheckVerification = async () => {
    try {
      setCheckingVerification(true);
      const verified = await checkEmailVerified();
      setEmailVerified(verified);
      if (verified) {
        setSnackbar('Email verified! ✓');
        await refreshUserData();
      } else {
        setSnackbar('Email not verified yet. Please check your inbox.');
      }
    } catch (error) {
      setSnackbar('Failed to check verification status');
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleThemeToggle = async () => {
    if(!user || !userData || isViewingAsCaregiver) return;
    const newTheme = userData.theme === 'light' ? 'dark' : 'light';
    await updateUserDoc(user.uid, { theme: newTheme });
    await refreshUserData();
  }
  
  const handleDeleteAccount = async () => {
    if(!user) return;
    try {
      await deleteAccount();
      navigate('/home', { replace: true });
    } catch (error) {
      console.error("Failed to delete account:", error);
      const message = error instanceof Error ? error.message : "An unknown error occurred.";
      setSnackbar(`Failed to delete account: ${message}`);
    } finally {
      setIsDeleteModalOpen(false);
    }
  }

  const isUserAnonymous = user?.isAnonymous ?? true;
  const userEmail = user?.email;

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="mx-auto px-6 py-8 max-w-4xl" style={{ background: 'transparent' }}>
      <header className="mb-8">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-4xl font-extrabold text-text-primary mb-3">Profile & Settings</h1>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', marginLeft: '1rem' }}>
            {isUserAnonymous && (
              <button
                onClick={() => handleAuthModalOpen('signup')}
                style={{
                  padding: '0.625rem 1.25rem',
                  borderRadius: '0.5rem',
                  backgroundColor: '#2F3A4A',
                  color: 'white',
                  fontWeight: 600,
                  fontSize: '0.9375rem',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Save
              </button>
            )}
            <button
              onClick={handleRefresh}
              style={{
                padding: '0.625rem',
                borderRadius: '0.5rem',
                backgroundColor: '#2F3A4A',
                color: 'white',
                fontWeight: 600,
                fontSize: '0.9375rem',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '2.5rem',
                height: '2.5rem'
              }}
              title="Refresh"
            >
              <RefreshIcon style={{ width: '1.25rem', height: '1.25rem' }} />
            </button>
          </div>
        </div>
        <div className="h-1 w-16 bg-primary-action rounded-full"></div>
      </header>
      
      <div className="space-y-6">
        {/* Email Verification Banner */}
        {user && user.email && !emailVerified && !isViewingAsCaregiver && !user.email.endsWith('@phone.auth') && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-yellow-800 dark:text-yellow-200 mb-1">
                  Email Not Verified
                </h3>
                <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-3">
                  Please verify your email address to secure your account. Check your inbox for the verification link.
                </p>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={handleResendVerification}
                    disabled={checkingVerification}
                  >
                    {checkingVerification ? "Sending..." : "Resend Email"}
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={handleCheckVerification}
                    disabled={checkingVerification}
                  >
                    I've Verified
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        <section className="profile-section">
          <div className="profile-section-header">
            <h2>Account</h2>
            <p className="text-text-muted">
              {userEmail
                ? (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span>Signed in as <span className="font-semibold text-text-primary">
                      {userEmail.endsWith('@phone.auth') 
                        ? userEmail.replace('@phone.auth', '').replace(/^\+?1/, '') // Remove @phone.auth and leading +1 or 1
                        : userEmail}
                    </span></span>
                    {emailVerified && !userEmail.endsWith('@phone.auth') && (
                      <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-full">
                        ✓ Verified
                      </span>
                    )}
                  </div>
                )
                : isUserAnonymous
                  ? "You're using the app as a guest"
                  : "You're not signed in"}
            </p>
            {!userEmail && (
              <p className="text-sm text-text-muted mt-2">
                Create a free account to keep your medicines saved across devices.
              </p>
            )}
          </div>
          
          <div className="profile-section-content">
            <div className="flex gap-3">
              {user && !isUserAnonymous ? (
                <button 
                  onClick={async () => { 
                    await signOut(); 
                    navigate('/home', { replace: true }); 
                  }}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    borderRadius: '0.5rem',
                    backgroundColor: '#2F3A4A',
                    color: 'white',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Sign out
                </button>
              ) : (
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button 
                    onClick={() => { 
                      console.log("Sign in button clicked"); 
                      setAuthMode("signin"); 
                      setShowAuth(true); 
                    }}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '0.5rem',
                      backgroundColor: '#2F3A4A',
                      color: 'white',
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  > 
                    Sign in
                  </button>
                  <button 
                    onClick={() => { 
                      console.log("Create account button clicked"); 
                      setAuthMode("signup"); 
                      setShowAuth(true); 
                    }}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '0.5rem',
                      backgroundColor: '#2F3A4A',
                      color: 'white',
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    Create account
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Quick Actions Section */}
        <section className="profile-section">
          <div className="profile-section-header">
            <h2>Quick Actions</h2>
          </div>
          <div className="profile-links-group">
            <ProfileLink to="/archived" icon={<ArchiveIcon />}>
              Archived Medicines
            </ProfileLink>
            <ProfileLink to="/history" icon={<HistoryIcon />}>
              History
            </ProfileLink>
            <ProfileLink to="/caregivers" icon={<UsersIcon />}>
              Caregivers
            </ProfileLink>
            <ProfileLink to="/care-for" icon={<UsersIcon />}>
              Care For Someone
            </ProfileLink>
          </div>
        </section>

        {/* Preferences Section */}
        <section className="profile-section">
          <div className="profile-section-header">
            <h2>Preferences</h2>
          </div>
          <div className="profile-section-content space-y-4">
            <div className="flex items-center justify-between">
              <label className="font-medium">Enable Reminders</label>
              <button
                className="toggle-switch"
                data-state={pushNotificationsEnabled ? "checked" : "unchecked"}
                disabled={!user || isViewingAsCaregiver}
                onClick={() => {
                    handlePushNotificationToggle();
                    // Force re-render or state update if needed, though handlePushNotificationToggle should handle it
                    // The issue might be that pushNotificationsEnabled isn't updating immediately
                }}
              >
                <span className="toggle-switch-thumb" />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <label className="font-medium">Large Text</label>
              <button
                className="toggle-switch"
                data-state={userData?.largeText ? "checked" : "unchecked"}
                disabled={!user || isViewingAsCaregiver}
                onClick={() => handleToggle('largeText')}
              >
                <span className="toggle-switch-thumb" />
              </button>
            </div>
            
            <div className="flex items-center justify-between">
              <label className="font-medium">Dark Theme</label>
              <button
                className="toggle-switch"
                data-state={userData?.theme === 'dark' ? "checked" : "unchecked"}
                disabled={!user || isViewingAsCaregiver}
                onClick={handleThemeToggle}
              >
                <span className="toggle-switch-thumb" />
              </button>
            </div>
          </div>
        </section>

        {/* Legal Section */}
        <section className="profile-section">
          <div className="profile-section-header">
            <h2>Legal</h2>
          </div>
          <div className="profile-links-group">
            <ProfileLink to="/terms" icon={<span>📋</span>}>
              Terms of Service
            </ProfileLink>
            <ProfileLink to="/privacy" icon={<span>🔒</span>}>
              Privacy Policy
            </ProfileLink>
          </div>
        </section>
      </div>

      {/* Modals */}
      {showAuth && (
        <AuthModal
          initialMode={authMode}
          onClose={() => setShowAuth(false)}
        />
      )}
      
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Account"
        confirmText="Yes, delete my account"
        cancelText="Cancel"
        variant="danger"
      >
        <p>Are you sure you want to delete your account? This action cannot be undone.</p>
      </ConfirmationModal>
      
      {snackbar && (
        <Snackbar
          message={snackbar}
          onClose={() => setSnackbar(null)}
        />
      )}
    </div>
  );
};

export default ProfilePage;
