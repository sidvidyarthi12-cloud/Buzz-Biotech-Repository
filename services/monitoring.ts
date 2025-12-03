import { analytics } from '../firebaseConfig';

/**
 * Enhanced Firebase Monitoring Service
 * Includes Analytics, Error Tracking, and Performance Monitoring
 */

/**
 * Logs a custom event to Firebase Analytics.
 * @param eventName Name of the event.
 * @param params Optional parameters. Do not include PII.
 */
export const logEvent = (eventName: string, params?: Record<string, any>) => {
  try {
    analytics?.logEvent(eventName as any, params);
    console.log(`[ANALYTICS] Event: ${eventName}`, params || '');
  } catch (error) {
    console.error('[ANALYTICS] Failed to log event:', error);
  }
};

/**
 * Logs an error to the monitoring service with context.
 * Captures stack traces and user context for debugging.
 * @param error The error object.
 * @param context Additional context about the error.
 */
export const logError = (error: Error, context?: Record<string, any>) => {
  try {
    // Log to console for development
    console.error('[ERROR TRACKING]', error, context || '');
    
    // Send to Firebase Analytics as an error event
    analytics?.logEvent('exception', {
      description: error.message?.substring(0, 100) || 'Unknown error',
      fatal: false,
      error_name: error.name,
      error_stack: error.stack?.substring(0, 500),
      ...context,
    });
    
    // In production, you could also send to a dedicated error tracking service
    // like Sentry, LogRocket, or Firebase Crashlytics (when available for web)
  } catch (loggingError) {
    console.error('[ERROR TRACKING] Failed to log error:', loggingError);
  }
};

/**
 * Logs a fatal error (app crash) with full context.
 * @param error The error object.
 * @param context Additional context about the crash.
 */
export const logFatalError = (error: Error, context?: Record<string, any>) => {
  try {
    console.error('[FATAL ERROR]', error, context || '');
    
    // Send to Firebase Analytics as a fatal exception
    analytics?.logEvent('exception', {
      description: error.message?.substring(0, 100) || 'Fatal error',
      fatal: true,
      error_name: error.name,
      error_stack: error.stack?.substring(0, 500),
      timestamp: new Date().toISOString(),
      ...context,
    });
  } catch (loggingError) {
    console.error('[ERROR TRACKING] Failed to log fatal error:', loggingError);
  }
};

/**
 * Logs a screen view. This is useful for performance monitoring of screen transitions.
 * @param screenName The name of the screen being viewed.
 */
export const logScreenView = (screenName: string) => {
  try {
    analytics?.logEvent('screen_view' as any, {
      screen_name: screenName,
      page_location: window.location.pathname,
    });
    console.log(`[ANALYTICS] Screen View: ${screenName}`);
  } catch (error) {
    console.error('[ANALYTICS] Failed to log screen view:', error);
  }
};

/**
 * Logs performance timing data.
 * @param metricName Name of the performance metric.
 * @param duration Duration in milliseconds.
 */
export const logPerformance = (metricName: string, duration: number) => {
  try {
    analytics?.logEvent('timing_complete', {
      name: metricName,
      value: Math.round(duration),
    });
    console.log(`[PERFORMANCE] ${metricName}: ${duration}ms`);
  } catch (error) {
    console.error('[PERFORMANCE] Failed to log performance:', error);
  }
};

/**
 * Records a custom metric value.
 * @param metricName Name of the metric.
 * @param value Numeric value to record.
 */
export const recordMetric = (metricName: string, value: number) => {
  try {
    analytics?.logEvent(metricName as any, { value });
    console.log(`[METRIC] ${metricName}: ${value}`);
  } catch (error) {
    console.error('[METRIC] Failed to record metric:', error);
  }
};

