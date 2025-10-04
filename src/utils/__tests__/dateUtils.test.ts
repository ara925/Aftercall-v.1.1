import {
  formatDate,
  formatDateOnly,
  formatTimeOnly,
  formatDuration,
  formatDurationMs,
  getRelativeTime,
  isToday,
  isTomorrow,
  isPast,
  isFuture,
  getStartOfDay,
  getEndOfDay,
  addDays,
  addHours,
  addMinutes,
  formatForDateTimeLocal,
  formatForDateInput,
  formatDateRange,
  getTimezoneAbbr,
  utcToLocal,
  localToUtc,
  formatTimeForInput,
  formatDateTime,
  formatRelativeTime,
  isThisWeek,
  isThisMonth
} from '../dateUtils';

// Mock Date.now() for consistent testing
const mockDate = new Date('2024-01-15T10:30:00.000Z');
const originalDateNow = Date.now;

beforeAll(() => {
  jest.useFakeTimers();
  jest.setSystemTime(mockDate);
});

afterAll(() => {
  jest.useRealTimers();
  Date.now = originalDateNow;
});

describe('dateUtils', () => {
  describe('formatDate', () => {
    it('should format date with default options', () => {
      const date = new Date('2024-01-15T10:30:00');
      const result = formatDate(date);
      expect(result).toMatch(/Jan 15, 2024.*10:30/);
    });

    it('should format date string', () => {
      const result = formatDate('2024-01-15T10:30:00');
      expect(result).toMatch(/Jan 15, 2024.*10:30/);
    });

    it('should handle invalid date', () => {
      const result = formatDate('invalid-date');
      expect(result).toBe('Invalid Date');
    });

    it('should format with custom options', () => {
      const date = new Date('2024-01-15T10:30:00');
      const result = formatDate(date, { year: 'numeric', month: 'long' });
      expect(result).toMatch(/January 2024/);
    });
  });

  describe('formatDateOnly', () => {
    it('should format date without time', () => {
      const date = new Date('2024-01-15T10:30:00');
      const result = formatDateOnly(date);
      expect(result).toMatch(/Jan 15, 2024/);
      expect(result).not.toMatch(/10:30/);
    });
  });

  describe('formatTimeOnly', () => {
    it('should format time without date', () => {
      const date = new Date('2024-01-15T10:30:00');
      const result = formatTimeOnly(date);
      expect(result).toMatch(/10:30/);
      expect(result).not.toMatch(/Jan/);
    });
  });

  describe('formatDuration', () => {
    it('should format minutes only', () => {
      expect(formatDuration(30)).toBe('30m');
      expect(formatDuration(59)).toBe('59m');
    });

    it('should format hours only', () => {
      expect(formatDuration(60)).toBe('1h');
      expect(formatDuration(120)).toBe('2h');
    });

    it('should format hours and minutes', () => {
      expect(formatDuration(90)).toBe('1h 30m');
      expect(formatDuration(125)).toBe('2h 5m');
    });
  });

  describe('formatDurationMs', () => {
    it('should convert milliseconds to minutes and format', () => {
      expect(formatDurationMs(1800000)).toBe('30m'); // 30 minutes
      expect(formatDurationMs(5400000)).toBe('1h 30m'); // 90 minutes
    });
  });

  describe('getRelativeTime', () => {
    it('should return "now" for current time', () => {
      const result = getRelativeTime(mockDate);
      expect(result).toBe('now');
    });

    it('should return minutes ago', () => {
      const pastDate = new Date(mockDate.getTime() - 5 * 60 * 1000); // 5 minutes ago
      const result = getRelativeTime(pastDate);
      expect(result).toBe('5m ago');
    });

    it('should return hours ago', () => {
      const pastDate = new Date(mockDate.getTime() - 2 * 60 * 60 * 1000); // 2 hours ago
      const result = getRelativeTime(pastDate);
      expect(result).toBe('2h ago');
    });

    it('should return days ago', () => {
      const pastDate = new Date(mockDate.getTime() - 3 * 24 * 60 * 60 * 1000); // 3 days ago
      const result = getRelativeTime(pastDate);
      expect(result).toBe('3d ago');
    });

    it('should return future times', () => {
      const futureDate = new Date(mockDate.getTime() + 2 * 60 * 60 * 1000); // 2 hours from now
      const result = getRelativeTime(futureDate);
      expect(result).toBe('in 2h');
    });

    it('should return formatted date for distant dates', () => {
      const distantDate = new Date(mockDate.getTime() - 10 * 24 * 60 * 60 * 1000); // 10 days ago
      const result = getRelativeTime(distantDate);
      expect(result).toMatch(/Jan/);
    });
  });

  describe('isToday', () => {
    it('should return true for today', () => {
      expect(isToday(mockDate)).toBe(true);
      expect(isToday(mockDate.toISOString())).toBe(true);
    });

    it('should return false for other days', () => {
      const yesterday = new Date(mockDate.getTime() - 24 * 60 * 60 * 1000);
      expect(isToday(yesterday)).toBe(false);
    });
  });

  describe('isTomorrow', () => {
    it('should return true for tomorrow', () => {
      const tomorrow = new Date(mockDate.getTime() + 24 * 60 * 60 * 1000);
      expect(isTomorrow(tomorrow)).toBe(true);
    });

    it('should return false for today', () => {
      expect(isTomorrow(mockDate)).toBe(false);
    });
  });

  describe('isPast', () => {
    it('should return true for past dates', () => {
      const pastDate = new Date(mockDate.getTime() - 1000);
      expect(isPast(pastDate)).toBe(true);
    });

    it('should return false for future dates', () => {
      const futureDate = new Date(mockDate.getTime() + 1000);
      expect(isPast(futureDate)).toBe(false);
    });
  });

  describe('isFuture', () => {
    it('should return true for future dates', () => {
      const futureDate = new Date(mockDate.getTime() + 1000);
      expect(isFuture(futureDate)).toBe(true);
    });

    it('should return false for past dates', () => {
      const pastDate = new Date(mockDate.getTime() - 1000);
      expect(isFuture(pastDate)).toBe(false);
    });
  });

  describe('getStartOfDay', () => {
    it('should return start of day', () => {
      const date = new Date('2024-01-15T15:30:45.123');
      const result = getStartOfDay(date);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
    });

    it('should work with date strings', () => {
      const result = getStartOfDay('2024-01-15T15:30:45.123');
      expect(result.getHours()).toBe(0);
    });
  });

  describe('getEndOfDay', () => {
    it('should return end of day', () => {
      const date = new Date('2024-01-15T10:30:00');
      const result = getEndOfDay(date);
      expect(result.getHours()).toBe(23);
      expect(result.getMinutes()).toBe(59);
      expect(result.getSeconds()).toBe(59);
      expect(result.getMilliseconds()).toBe(999);
    });
  });

  describe('addDays', () => {
    it('should add positive days', () => {
      const date = new Date('2024-01-15');
      const result = addDays(date, 5);
      expect(result.getDate()).toBe(20);
    });

    it('should subtract days with negative input', () => {
      const date = new Date('2024-01-15');
      const result = addDays(date, -5);
      expect(result.getDate()).toBe(10);
    });

    it('should work with date strings', () => {
      const result = addDays('2024-01-15', 3);
      expect(result.getDate()).toBe(18);
    });
  });

  describe('addHours', () => {
    it('should add hours', () => {
      const date = new Date('2024-01-15T10:00:00');
      const result = addHours(date, 5);
      expect(result.getHours()).toBe(15);
    });

    it('should handle day overflow', () => {
      const date = new Date('2024-01-15T22:00:00');
      const result = addHours(date, 5);
      expect(result.getDate()).toBe(16);
      expect(result.getHours()).toBe(3);
    });
  });

  describe('addMinutes', () => {
    it('should add minutes', () => {
      const date = new Date('2024-01-15T10:30:00');
      const result = addMinutes(date, 45);
      expect(result.getMinutes()).toBe(15);
      expect(result.getHours()).toBe(11);
    });
  });

  describe('formatForDateTimeLocal', () => {
    it('should format for datetime-local input', () => {
      const date = new Date('2024-01-15T10:30:00');
      const result = formatForDateTimeLocal(date);
      expect(result).toBe('2024-01-15T10:30');
    });

    it('should handle invalid dates', () => {
      const result = formatForDateTimeLocal('invalid');
      expect(result).toBe('');
    });
  });

  describe('formatForDateInput', () => {
    it('should format for date input', () => {
      const date = new Date('2024-01-15T10:30:00');
      const result = formatForDateInput(date);
      expect(result).toBe('2024-01-15');
    });

    it('should handle invalid dates', () => {
      const result = formatForDateInput('invalid');
      expect(result).toBe('');
    });
  });

  describe('formatDateRange', () => {
    it('should format same day range', () => {
      const start = new Date('2024-01-15T10:00:00');
      const end = new Date('2024-01-15T15:00:00');
      const result = formatDateRange(start, end);
      expect(result).toMatch(/Jan 15, 2024.*10:00.*15:00/);
    });

    it('should format different day range', () => {
      const start = new Date('2024-01-15T10:00:00');
      const end = new Date('2024-01-16T15:00:00');
      const result = formatDateRange(start, end);
      expect(result).toMatch(/Jan 15, 2024.*Jan 16, 2024/);
    });
  });

  describe('getTimezoneAbbr', () => {
    it('should return timezone abbreviation', () => {
      const result = getTimezoneAbbr();
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('utcToLocal and localToUtc', () => {
    it('should convert UTC to local', () => {
      const utcDate = new Date('2024-01-15T10:00:00Z');
      const localDate = utcToLocal(utcDate);
      expect(localDate).toBeInstanceOf(Date);
    });

    it('should convert local to UTC', () => {
      const localDate = new Date('2024-01-15T10:00:00');
      const utcDate = localToUtc(localDate);
      expect(utcDate).toBeInstanceOf(Date);
    });
  });

  describe('formatTimeForInput', () => {
    it('should format time for input', () => {
      const date = new Date('2024-01-15T09:05:00');
      const result = formatTimeForInput(date);
      expect(result).toBe('09:05');
    });

    it('should handle invalid dates', () => {
      const result = formatTimeForInput('invalid');
      expect(result).toBe('');
    });
  });

  describe('formatDateTime', () => {
    it('should format date and time with 12-hour format', () => {
      const date = new Date('2024-01-15T14:30:00');
      const result = formatDateTime(date);
      expect(result).toMatch(/Jan 15, 2024.*2:30.*PM/);
    });
  });

  describe('formatRelativeTime', () => {
    it('should return "just now" for recent times', () => {
      const recentDate = new Date(mockDate.getTime() - 30000); // 30 seconds ago
      const result = formatRelativeTime(recentDate);
      expect(result).toBe('just now');
    });

    it('should return minutes ago', () => {
      const pastDate = new Date(mockDate.getTime() - 5 * 60 * 1000); // 5 minutes ago
      const result = formatRelativeTime(pastDate);
      expect(result).toBe('5 minutes ago');
    });

    it('should handle singular minute', () => {
      const pastDate = new Date(mockDate.getTime() - 60 * 1000); // 1 minute ago
      const result = formatRelativeTime(pastDate);
      expect(result).toBe('1 minute ago');
    });
  });

  describe('isThisWeek', () => {
    it('should return true for dates in current week', () => {
      // mockDate is Monday 2024-01-15, so test other days of the week
      const tuesday = new Date('2024-01-16T10:00:00');
      const sunday = new Date('2024-01-21T10:00:00');
      
      expect(isThisWeek(mockDate)).toBe(true);
      expect(isThisWeek(tuesday)).toBe(true);
      expect(isThisWeek(sunday)).toBe(true);
    });

    it('should return false for dates outside current week', () => {
      const lastWeek = new Date('2024-01-07T10:00:00');
      const nextWeek = new Date('2024-01-22T10:00:00');
      
      expect(isThisWeek(lastWeek)).toBe(false);
      expect(isThisWeek(nextWeek)).toBe(false);
    });
  });

  describe('isThisMonth', () => {
    it('should return true for dates in current month', () => {
      const sameMonth = new Date('2024-01-25T10:00:00');
      expect(isThisMonth(mockDate)).toBe(true);
      expect(isThisMonth(sameMonth)).toBe(true);
    });

    it('should return false for dates in different months', () => {
      const differentMonth = new Date('2024-02-15T10:00:00');
      const differentYear = new Date('2023-01-15T10:00:00');
      
      expect(isThisMonth(differentMonth)).toBe(false);
      expect(isThisMonth(differentYear)).toBe(false);
    });
  });
});