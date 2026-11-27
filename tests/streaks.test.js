// service-b (Teeba): helpers of the streaks pages. Run with:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  todayIn, addDays, checkInDays, inWindow, streakLabel, itemSummary, toggledItem, mergeCheckinResult,
  summarize, challengeProgress, challengeBadge, reasonLabel, noteProblems, FALLBACK_REASONS, pendingKey,
} from '../js/pages/service-b/logic.js';

test('todayIn uses the user time zone, not UTC', () => {
  const lateUtc = new Date('2026-11-27T23:30:00Z');           // already the 28th in Cairo (UTC+2)
  assert.equal(todayIn('Africa/Cairo', lateUtc), '2026-11-28');
  assert.equal(todayIn('UTC', lateUtc), '2026-11-27');
  assert.equal(todayIn('America/New_York', lateUtc), '2026-11-27');
});

test('addDays crosses months and years', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('check-in window: today and the 7 days before', () => {
  const days = checkInDays('2026-11-28');
  assert.equal(days.length, 8);
  assert.deepEqual(days.slice(0, 2).map((d) => d.label), ['Today', 'Yesterday']);
  assert.equal(days[7].date, '2026-11-21');
  assert.ok(inWindow('2026-11-21', '2026-11-28'));
  assert.ok(!inWindow('2026-11-20', '2026-11-28'));
  assert.ok(!inWindow('2026-11-29', '2026-11-28'));
});

test('streak labels use weeks for times_per_week habits', () => {
  assert.equal(streakLabel(1), '1 day');
  assert.equal(streakLabel(12, 'days'), '12 days');
  assert.equal(streakLabel(3, 'weeks'), '3 weeks');
});

test('item summary line', () => {
  assert.equal(itemSummary({ weekProgress: { done: 2, target: 3 } }), '2 of 3 this week');
  assert.equal(itemSummary({ challenge: { daysLeft: 1 } }), 'Challenge · 1 day left');
  assert.equal(itemSummary({ currentStreak: 4 }), '4 days in a row');
  assert.equal(itemSummary({ currentStreak: 0 }), 'Start a streak today');
});

test('optimistic toggle, then the server answer is merged in', () => {
  const item = { habitId: 'h1', done: false, checkinId: null, currentStreak: 2, weekProgress: { done: 1, target: 3 } };
  const ticked = toggledItem(item);
  assert.equal(ticked.done, true);
  assert.equal(ticked.weekProgress.done, 2);
  assert.equal(item.done, false, 'the original is not changed (needed for rollback)');
  const merged = mergeCheckinResult(ticked, { checkin: { id: 'c9' }, streak: { currentStreak: 3 }, challengeProgress: null });
  assert.equal(merged.checkinId, 'c9');
  assert.equal(merged.currentStreak, 3);
  const unticked = toggledItem(merged);
  assert.equal(unticked.checkinId, null);
  assert.equal(unticked.weekProgress.done, 1);
  assert.deepEqual(summarize([merged, item]), { due: 2, done: 1 });
});

test('challenge progress and pass mark (80%)', () => {
  assert.deepEqual(challengeProgress({ completedDays: 6, dueDaysTotal: 10 }), { share: 0.6, needed: 8, stillNeeded: 2 });
  assert.equal(challengeProgress({ completedDays: 0, dueDaysTotal: 0 }).share, 0);
  assert.equal(challengeBadge({ state: 'ended', result: 'passed' }).text, 'Passed');
  assert.equal(challengeBadge({ state: 'ended', result: 'failed' }).tone, 'failed');
  assert.equal(challengeBadge({ state: 'upcoming' }).tone, 'upcoming');
});

test('missed-note form rules match streaks-service', () => {
  assert.equal(noteProblems({ reasonCode: 'forgot', note: '' }), null);
  assert.match(noteProblems({ reasonCode: 'other', note: '   ' }), /Other/);
  assert.match(noteProblems({ reasonCode: 'too_busy', note: 'x'.repeat(501) }), /500/);
  assert.equal(reasonLabel(FALLBACK_REASONS, 'unwell'), "I wasn't feeling well");
  assert.equal(pendingKey({ habitId: 'h1', date: '2026-11-27' }), 'h1|2026-11-27');
});
