// service-b (Teeba): pure helpers for the streaks pages (no React, no browser APIs), tested with node --test.
// Dates are "YYYY-MM-DD" strings in the user's own time zone (contract 3.5). Never build "today" with
// toISOString(): that is UTC, so for a user in Cairo it is still "yesterday" until 02:00.
import { plural, shortDate } from '../../lib/format.js';

export const MAX_PAST_DAYS = 7; // same window as streaks-service (constants.js): today and the 7 days before

// The reasons streaks-service sends from GET /api/missed-notes/reasons, used until that call answers.
export const FALLBACK_REASONS = [
  { id: 'forgot', label: 'I forgot' },
  { id: 'too_busy', label: 'I was too busy' },
  { id: 'unwell', label: "I wasn't feeling well" },
  { id: 'low_motivation', label: "I wasn't motivated" },
  { id: 'other', label: 'Other' },
];

export const CATEGORY_SYMBOLS = { study: '▤', fitness: '✦', health: '✚', mindfulness: '◈', productivity: '☷', finance: '◉', social: '♧', other: '◇' };
export const symbolFor = (category) => CATEGORY_SYMBOLS[category] || CATEGORY_SYMBOLS.other;

// Today's date in an IANA time zone, e.g. todayIn('Africa/Cairo') -> "2026-11-28".
export function todayIn(timeZone, now = new Date()) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  }
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

// The days a user may check in on, newest first: [{ date, label }] with "Today" and "Yesterday".
export function checkInDays(today, count = MAX_PAST_DAYS + 1) {
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(today, -i);
    return { date, label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : shortDate(date) };
  });
}

export const inWindow = (date, today) => date <= today && date >= addDays(today, -MAX_PAST_DAYS);

// "12 days" / "1 week": a times_per_week streak counts weeks (Streak.unit, contract-issues.md #7).
export const streakLabel = (n, unit = 'days') => plural(n, unit === 'weeks' ? 'week' : 'day');

// The line under a checklist item's name.
export function itemSummary(item) {
  if (item.weekProgress) return `${item.weekProgress.done} of ${item.weekProgress.target} this week`;
  if (item.challenge) return `Challenge · ${plural(item.challenge.daysLeft, 'day')} left`;
  if (item.currentStreak) return `${streakLabel(item.currentStreak)} in a row`;
  return 'Start a streak today';
}

// Optimistic tick / untick: the item as it should look before the server answers.
export function toggledItem(item) {
  const done = !item.done;
  const weekProgress = item.weekProgress
    ? { ...item.weekProgress, done: Math.max(0, item.weekProgress.done + (done ? 1 : -1)) }
    : null;
  return { ...item, done, checkinId: done ? item.checkinId : null, weekProgress };
}

// Puts the server's answer to POST / DELETE /api/checkins into the item (no refetch needed).
export function mergeCheckinResult(item, result) {
  const next = { ...item };
  if (result && result.checkin) next.checkinId = result.checkin.id;
  if (result && result.streak) next.currentStreak = result.streak.currentStreak;
  if (result && result.challengeProgress) {
    const p = result.challengeProgress;
    next.challenge = { deadline: p.deadline, daysLeft: p.daysLeft, completionRate: p.completionRate };
  }
  return next;
}

export const summarize = (items) => ({ due: items.length, done: items.filter((i) => i.done).length });

// Challenge progress towards the pass mark: completedDays out of every due day of the challenge.
export const PASS_RATE = 0.8; // CHALLENGE_PASS_RATE in streaks-service
export function challengeProgress(c) {
  const total = c.dueDaysTotal || 0;
  const share = total ? c.completedDays / total : 0;
  const needed = Math.ceil(total * PASS_RATE);
  return { share, needed, stillNeeded: Math.max(0, needed - c.completedDays) };
}

export function challengeBadge(c) {
  if (c.state === 'ended') return c.result === 'passed' ? { tone: 'passed', text: 'Passed' } : { tone: 'failed', text: 'Not passed' };
  if (c.state === 'upcoming') return { tone: 'upcoming', text: 'Starts soon' };
  return { tone: 'active', text: 'Active' };
}

export const reasonLabel = (reasons, id) => (reasons.find((r) => r.id === id) || { label: id || 'No reason' }).label;

// Checks the missed-note form the same way streaks-service does (schemas.js), so the user sees it at once.
export function noteProblems({ reasonCode, note }) {
  const text = (note || '').trim();
  if (!reasonCode) return 'Choose a reason.';
  if (reasonCode === 'other' && !text) return 'Please write what got in the way when you choose "Other".';
  if (text.length > 500) return 'The note can be at most 500 characters.';
  return null;
}

// "Not now" on a missed-day prompt is remembered in this browser (README: remember "not now" locally).
export const pendingKey = (p) => `${p.habitId}|${p.date}`;
