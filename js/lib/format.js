// Pure helpers for dates and numbers (no React, no browser APIs), so they can be tested with node --test.
// Calendar dates are "YYYY-MM-DD" strings in the user's time zone, as the API sends them (contract 3.5).

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const WEEKDAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const CATEGORIES = ['health', 'fitness', 'study', 'mindfulness', 'productivity', 'finance', 'social', 'other'];

const toUtc = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

// "mon" ... "sun" for a YYYY-MM-DD date.
export function weekdayOf(date) {
  return WEEKDAYS[(toUtc(date).getUTCDay() + 6) % 7];
}

// "YYYY-MM" plus n months.
export function addMonths(month, n) {
  const [y, m] = month.split('-').map(Number);
  const index = y * 12 + (m - 1) + n;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

export const monthIndex = (month) => {
  const [y, m] = month.split('-').map(Number);
  return y * 12 + (m - 1);
};

export const monthLabel = (month) => {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

// The month of a local Date, e.g. "2026-11".
export const monthOf = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

// Column headings for the calendar, starting on the user's chosen day.
export function weekdayHeadings(weekStartsOn = 'sunday') {
  const order = weekStartsOn === 'monday' ? WEEKDAYS : ['sun', ...WEEKDAYS.slice(0, 6)];
  return order.map((d) => ({ key: d, short: WEEKDAY_NAMES[d].slice(0, 3) }));
}

// Turns the API's list of days into weeks of 7 cells (null = a padding cell outside the month).
export function monthGrid(days, weekStartsOn = 'sunday') {
  if (!days.length) return [];
  const order = weekdayHeadings(weekStartsOn).map((d) => d.key);
  const cells = Array(order.indexOf(weekdayOf(days[0].date))).fill(null).concat(days);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

// "Sat 21 Nov" for 2026-11-21.
export function shortDate(date) {
  const d = toUtc(date);
  return `${WEEKDAY_NAMES[weekdayOf(date)].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

// 0.78 -> "78%". null (no data yet, contract 5.4) -> "—".
export const percent = (rate) => (rate === null || rate === undefined ? '—' : `${Math.round(rate * 100)}%`);

// "3 minutes ago", "2 days ago" from an ISO timestamp.
export function timeAgo(iso, now = Date.now()) {
  if (!iso) return 'never';
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  const steps = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [Infinity, 'day'],
  ];
  let value = seconds;
  for (const [size, unit] of steps) {
    if (value < size) return value === 0 && unit === 'second' ? 'just now' : `${value} ${unit}${value === 1 ? '' : 's'} ago`;
    value = Math.floor(value / size);
  }
  return '';
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
