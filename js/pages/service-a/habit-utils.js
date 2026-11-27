// service-a (Ahmed): small helpers for the habit pages, taken from his standalone app (data.js).
// The demo data and his own gateway client are gone: every call now goes through js/lib/api.js.
import { session } from '../../lib/session.js';

export const categories = ['health', 'fitness', 'study', 'mindfulness', 'productivity', 'finance', 'social', 'other'];
export const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const symbols = { study: '▤', fitness: '✦', health: '✚', mindfulness: '◈', productivity: '☷', finance: '◉', social: '♧', other: '◇' };
export const label = (value) => (value ? value[0].toUpperCase() + value.slice(1) : '');
export const catalog = categories.map((id) => ({ id, label: label(id) }));
export const PAGE_SIZE = 9;

const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

// Today's date (YYYY-MM-DD) in the signed-in user's time zone.
export function localDate(zone = (session.user && session.user.timezone) || browserZone()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date());
  const part = (type) => parts.find((entry) => entry.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function addDays(date, days) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function formatDate(date, options = { month: 'short', day: 'numeric' }) {
  return new Intl.DateTimeFormat('en', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

export function scheduleLabel(schedule) {
  if (!schedule) return '';
  if (schedule.type === 'weekdays') return weekdays.filter((day) => schedule.days.includes(day)).map(label).join(', ');
  if (schedule.type === 'times_per_week') return `${schedule.count} times per week`;
  return 'Every day';
}

// The most useful message for an API error: the first invalid field ("name — Required"), as Ahmed's app showed.
export function explain(failure) {
  const detail = failure && failure.details && failure.details[0];
  if (detail && detail.field && detail.issue) return `${detail.field} — ${detail.issue}`;
  return (failure && failure.message) || 'Something went wrong. Please try again.';
}
