/**
 * Triggers a light haptic feedback if the browser supports it.
 * Respects user's system settings (does nothing if disabled).
 */
export const triggerHaptic = () => {
  if (typeof navigator.vibrate === 'function') {
    // A short vibration (50ms) is typically a light tap.
    navigator.vibrate(50);
  }
};
