import { analytics } from '../firebaseConfig';

/**
 * Analytics Events - Track user interactions and app usage
 */

// User Authentication Events
export const logSignUp = (method: string) => {
  analytics?.logEvent('sign_up', { method });
};

export const logLogin = (method: string) => {
  analytics?.logEvent('login', { method });
};

export const logLogout = () => {
  analytics?.logEvent('logout', {});
};

// Medicine Management Events
export const logAddMedicine = (medicineData: {
  hasImage?: boolean;
  hasDosage?: boolean;
  timesCount?: number;
}) => {
  analytics?.logEvent('add_medicine', {
    has_image: medicineData.hasImage || false,
    has_dosage: medicineData.hasDosage || false,
    times_count: medicineData.timesCount || 0,
  });
};

export const logEditMedicine = () => {
  analytics?.logEvent('edit_medicine', {});
};

export const logArchiveMedicine = () => {
  analytics?.logEvent('archive_medicine', {});
};

export const logUnarchiveMedicine = () => {
  analytics?.logEvent('unarchive_medicine', {});
};

export const logDeleteMedicine = () => {
  analytics?.logEvent('delete_medicine', {});
};

// Dose Tracking Events
export const logTakeDose = (medicineData: {
  onTime?: boolean;
  source?: 'scheduled' | 'manual' | 'notification';
}) => {
  analytics?.logEvent('take_dose', {
    on_time: medicineData.onTime || false,
    source: medicineData.source || 'manual',
  });
};

export const logSkipDose = (reason?: string) => {
  analytics?.logEvent('skip_dose', { reason: reason || 'not_specified' });
};

export const logUndoDose = () => {
  analytics?.logEvent('undo_dose', {});
};

// Camera Scan Events
export const logScanStart = () => {
  analytics?.logEvent('scan_start', {});
};

export const logScanSuccess = (detectedData: {
  hasName?: boolean;
  hasDosage?: boolean;
  confidence?: number;
}) => {
  analytics?.logEvent('scan_success', {
    has_name: detectedData.hasName || false,
    has_dosage: detectedData.hasDosage || false,
    confidence: detectedData.confidence || 0,
  });
};

export const logScanFailure = (reason: string) => {
  analytics?.logEvent('scan_failure', { reason });
};

// Caregiver Features Events
export const logCreateInvite = () => {
  analytics?.logEvent('create_caregiver_invite', {});
};

export const logRedeemInvite = () => {
  analytics?.logEvent('redeem_caregiver_invite', {});
};

export const logUpdateRelationship = (status: string) => {
  analytics?.logEvent('update_relationship', { status });
};

export const logSwitchCareProfile = () => {
  analytics?.logEvent('switch_care_profile', {});
};

// Notification Events
export const logEnableNotifications = () => {
  analytics?.logEvent('enable_notifications', {});
};

export const logDisableNotifications = () => {
  analytics?.logEvent('disable_notifications', {});
};

export const logNotificationReceived = () => {
  analytics?.logEvent('notification_received', {});
};

export const logNotificationClicked = () => {
  analytics?.logEvent('notification_clicked', {});
};

// PWA Events
export const logPWAInstallPrompt = () => {
  analytics?.logEvent('pwa_install_prompt', {});
};

export const logPWAInstalled = () => {
  analytics?.logEvent('pwa_installed', {});
};

export const logPWALaunch = () => {
  analytics?.logEvent('pwa_launch', {});
};

// Settings Events
export const logChangeTimezone = (newTimezone: string) => {
  analytics?.logEvent('change_timezone', { timezone: newTimezone });
};

export const logToggleReminders = (enabled: boolean) => {
  analytics?.logEvent('toggle_reminders', { enabled });
};

// Page View Events
export const logPageView = (pageName: string) => {
  analytics?.logEvent('page_view', {
    page_title: pageName,
    page_location: window.location.pathname,
  });
};

// Error Events (for user-facing errors, not crashes)
export const logUserError = (errorType: string, errorMessage: string) => {
  analytics?.logEvent('user_error', {
    error_type: errorType,
    error_message: errorMessage.substring(0, 100), // Limit length
  });
};

// Set user properties
export const setUserProperties = (properties: {
  userId?: string;
  hasCaregivers?: boolean;
  hasPatients?: boolean;
  medicineCount?: number;
}) => {
  if (!analytics) return;
  
  if (properties.userId) {
    analytics.setUserId(properties.userId);
  }
  
  if (properties.hasCaregivers !== undefined) {
    analytics.setUserProperties({ has_caregivers: properties.hasCaregivers });
  }
  
  if (properties.hasPatients !== undefined) {
    analytics.setUserProperties({ has_patients: properties.hasPatients });
  }
  
  if (properties.medicineCount !== undefined) {
    analytics.setUserProperties({ medicine_count: properties.medicineCount });
  }
};
