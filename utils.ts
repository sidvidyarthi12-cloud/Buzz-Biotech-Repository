/**
 * Removes parenthetical content from a medicine name for cleaner display.
 * e.g., "Vitamin C (Ascorbic Acid)" becomes "Vitamin C".
 * Also handles potential legacy data with extra spacing.
 * @param name The medicine name string.
 * @returns The cleaned name.
 */
export const cleanMedicineName = (name: string): string => {
  if (!name) return '';
  // This regex finds a space (optional), parentheses, and their content,
  // then another space (optional), and replaces it with a single space, then trims.
  return name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
};

/**
 * Formats a "HH:mm" time string into a 12-hour AM/PM format.
 * @param timeStr The 24-hour time string (e.g., "14:30").
 * @returns The formatted 12-hour time string (e.g., "2:30 PM").
 */
export const formatTime = (timeStr: string): string => {
  if (!timeStr || !timeStr.includes(':')) return timeStr;
  try {
    const [hours, minutes] = timeStr.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes)) return timeStr;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 || 12; // Convert hour 0 to 12
    return `${hours12}:${minutes.toString().padStart(2, '0')} ${ampm}`;
  } catch (e) {
    return timeStr; // Return original string if parsing fails
  }
};

type Schedulable = {
  scheduleType: 'daily' | 'weekly' | 'monthly';
  times: string[];
  weekdays?: number[];
  monthdays?: number[];
};

/**
 * Builds a friendly schedule description for a medicine.
 */
export const describeSchedule = (schedule: Schedulable): string => {
  let text = 'Daily';

  if (schedule.scheduleType === 'weekly') {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const selectedDays = schedule.weekdays?.map((day) => days[day]) ?? [];
    text = selectedDays.length ? `Weekly on ${selectedDays.join(', ')}` : 'Weekly';
  } else if (schedule.scheduleType === 'monthly') {
    const selectedDays = schedule.monthdays ?? [];
    text = selectedDays.length ? `Monthly on day(s) ${selectedDays.join(', ')}` : 'Monthly';
  }

  if (schedule.times?.length) {
    text += ` at ${schedule.times.map(formatTime).join(', ')}`;
  }

  return text;
};
