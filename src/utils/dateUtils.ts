/**
 * Utility functions for date and time formatting
 */

/**
 * Format a date string or Date object to a human-readable format
 * @param date - Date string or Date object
 * @param options - Intl.DateTimeFormatOptions for customization
 * @returns Formatted date string
 */
export const formatDate = (
  date: string | Date,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }
): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date';
  }
  
  return new Intl.DateTimeFormat('en-US', options).format(dateObj);
};

/**
 * Format a date to just the date part (no time)
 * @param date - Date string or Date object
 * @returns Formatted date string
 */
export const formatDateOnly = (date: string | Date): string => {
  return formatDate(date, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

/**
 * Format a date to just the time part (no date)
 * @param date - Date string or Date object
 * @returns Formatted time string
 */
export const formatTimeOnly = (date: string | Date): string => {
  return formatDate(date, {
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Format duration in minutes to a human-readable string
 * @param minutes - Duration in minutes
 * @returns Formatted duration string
 */
export const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours}h`;
  }
  
  return `${hours}h ${remainingMinutes}m`;
};

/**
 * Format duration in milliseconds to a human-readable string
 * @param milliseconds - Duration in milliseconds
 * @returns Formatted duration string
 */
export const formatDurationMs = (milliseconds: number): string => {
  const minutes = Math.floor(milliseconds / (1000 * 60));
  return formatDuration(minutes);
};

/**
 * Get relative time string (e.g., "2 hours ago", "in 3 days")
 * @param date - Date string or Date object
 * @returns Relative time string
 */
export const getRelativeTime = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = dateObj.getTime() - now.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (Math.abs(diffMinutes) < 1) {
    return 'now';
  }
  
  if (Math.abs(diffMinutes) < 60) {
    return diffMinutes > 0 ? `in ${diffMinutes}m` : `${Math.abs(diffMinutes)}m ago`;
  }
  
  if (Math.abs(diffHours) < 24) {
    return diffHours > 0 ? `in ${diffHours}h` : `${Math.abs(diffHours)}h ago`;
  }
  
  if (Math.abs(diffDays) < 7) {
    return diffDays > 0 ? `in ${diffDays}d` : `${Math.abs(diffDays)}d ago`;
  }
  
  // For longer periods, just show the formatted date
  return formatDate(dateObj);
};

/**
 * Check if a date is today
 * @param date - Date string or Date object
 * @returns True if the date is today
 */
export const isToday = (date: string | Date): boolean => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const today = new Date();
  
  return (
    dateObj.getDate() === today.getDate() &&
    dateObj.getMonth() === today.getMonth() &&
    dateObj.getFullYear() === today.getFullYear()
  );
};

/**
 * Check if a date is tomorrow
 * @param date - Date string or Date object
 * @returns True if the date is tomorrow
 */
export const isTomorrow = (date: string | Date): boolean => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return (
    dateObj.getDate() === tomorrow.getDate() &&
    dateObj.getMonth() === tomorrow.getMonth() &&
    dateObj.getFullYear() === tomorrow.getFullYear()
  );
};

/**
 * Check if a date is in the past
 * @param date - Date string or Date object
 * @returns True if the date is in the past
 */
export const isPast = (date: string | Date): boolean => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.getTime() < new Date().getTime();
};

/**
 * Check if a date is in the future
 * @param date - Date string or Date object
 * @returns True if the date is in the future
 */
export const isFuture = (date: string | Date): boolean => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.getTime() > new Date().getTime();
};

/**
 * Get the start of day for a given date
 * @param date - Date string or Date object
 * @returns Date object set to start of day
 */
export const getStartOfDay = (date: string | Date): Date => {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date);
  dateObj.setHours(0, 0, 0, 0);
  return dateObj;
};

/**
 * Get the end of day for a given date
 * @param date - Date string or Date object
 * @returns Date object set to end of day
 */
export const getEndOfDay = (date: string | Date): Date => {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date);
  dateObj.setHours(23, 59, 59, 999);
  return dateObj;
};

/**
 * Add days to a date
 * @param date - Date string or Date object
 * @param days - Number of days to add (can be negative)
 * @returns New Date object
 */
export const addDays = (date: string | Date, days: number): Date => {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date);
  dateObj.setDate(dateObj.getDate() + days);
  return dateObj;
};

/**
 * Add hours to a date
 * @param date - Date string or Date object
 * @param hours - Number of hours to add (can be negative)
 * @returns New Date object
 */
export const addHours = (date: string | Date, hours: number): Date => {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date);
  dateObj.setHours(dateObj.getHours() + hours);
  return dateObj;
};

/**
 * Add minutes to a date
 * @param date - Date string or Date object
 * @param minutes - Number of minutes to add (can be negative)
 * @returns New Date object
 */
export const addMinutes = (date: string | Date, minutes: number): Date => {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date);
  dateObj.setMinutes(dateObj.getMinutes() + minutes);
  return dateObj;
};

/**
 * Format a date for HTML datetime-local input
 * @param date - Date string or Date object
 * @returns Formatted string for datetime-local input
 */
export const formatForDateTimeLocal = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return '';
  }
  
  // Format: YYYY-MM-DDTHH:MM
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  const hours = String(dateObj.getHours()).padStart(2, '0');
  const minutes = String(dateObj.getMinutes()).padStart(2, '0');
  
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

/**
 * Format a date for HTML date input
 * @param date - Date string or Date object
 * @returns Formatted string for date input
 */
export const formatForDateInput = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return '';
  }
  
  // Format: YYYY-MM-DD
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
};

/**
 * Get a user-friendly date range string
 * @param startDate - Start date
 * @param endDate - End date
 * @returns Formatted date range string
 */
export const formatDateRange = (startDate: string | Date, endDate: string | Date): string => {
  const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
  const end = typeof endDate === 'string' ? new Date(endDate) : endDate;
  
  // Same day
  if (getStartOfDay(start).getTime() === getStartOfDay(end).getTime()) {
    return `${formatDateOnly(start)} ${formatTimeOnly(start)} - ${formatTimeOnly(end)}`;
  }
  
  // Different days
  return `${formatDate(start)} - ${formatDate(end)}`;
};

/**
 * Get timezone abbreviation
 * @returns Timezone abbreviation (e.g., 'PST', 'EST')
 */
export const getTimezoneAbbr = (): string => {
  const date = new Date();
  const timeZoneName = date.toLocaleDateString('en', {
    day: '2-digit',
    timeZoneName: 'short'
  }).substring(4);
  
  return timeZoneName;
};

/**
 * Convert UTC date to local timezone
 * @param utcDate - UTC date string or Date object
 * @returns Local Date object
 */
export const utcToLocal = (utcDate: string | Date): Date => {
  const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
  return new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
};

/**
 * Convert local date to UTC
 * @param localDate - Local date string or Date object
 * @returns UTC Date object
 */
export const localToUtc = (localDate: string | Date): Date => {
  const date = typeof localDate === 'string' ? new Date(localDate) : localDate;
  return new Date(date.getTime() + (date.getTimezoneOffset() * 60000));
};

/**
 * Format a date for HTML date input (alias for formatForDateInput)
 * @param date - Date string or Date object
 * @returns Formatted string for date input (YYYY-MM-DD)
 */
export const formatDateForInput = formatForDateInput;

/**
 * Format a time for HTML time input
 * @param date - Date string or Date object
 * @returns Formatted string for time input (HH:MM)
 */
export const formatTimeForInput = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return '';
  }
  
  // Format: HH:MM
  const hours = String(dateObj.getHours()).padStart(2, '0');
  const minutes = String(dateObj.getMinutes()).padStart(2, '0');
  
  return `${hours}:${minutes}`;
};

/**
 * Format time (alias for formatTimeOnly)
 * @param date - Date string or Date object
 * @returns Formatted time string
 */
export const formatTime = formatTimeOnly;

/**
 * Format a date and time to a human-readable string with 12-hour format
 * @param date - Date string or Date object
 * @returns Formatted date and time string
 */
export const formatDateTime = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

/**
 * Format relative time with more detailed output
 * @param date - Date string or Date object
 * @returns Formatted relative time string
 */
export const formatRelativeTime = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return 'just now';
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  } else {
    return formatDate(d);
  }
};

/**
 * Check if a date is within the current week
 * @param date - Date string or Date object
 * @returns True if the date is within this week
 */
export const isThisWeek = (date: Date | string): boolean => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);
  
  return d >= startOfWeek && d <= endOfWeek;
};

/**
 * Check if a date is in this month
 * @param date - Date string or Date object
 * @returns True if the date is within this month
 */
export const isThisMonth = (date: Date | string): boolean => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
};