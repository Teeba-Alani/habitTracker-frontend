// Calendar and number helpers. Run with:  npm test   (Node's built-in test runner, no packages)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekdayOf, addMonths, monthIndex, monthLabel, weekdayHeadings, monthGrid, shortDate, percent, timeAgo, plural } from '../js/lib/format.js';

const daysOf = (month, count) =>
  Array.from({ length: count }, (_, i) => ({ date: `${month}-${String(i + 1).padStart(2, '0')}`, status: 'none', due: 0, done: 0 }));

test('weekdayOf', () => {
  assert.equal(weekdayOf('2026-11-21'), 'sat');
  assert.equal(weekdayOf('2026-11-01'), 'sun');
  assert.equal(weekdayOf('2028-02-29'), 'tue');
});

test('addMonths crosses years; monthIndex and monthLabel', () => {
  assert.equal(addMonths('2026-11', 2), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
  assert.equal(addMonths('2026-11', -24), '2024-11');
  assert.equal(monthIndex('2027-01') - monthIndex('2026-11'), 2);
  assert.equal(monthLabel('2026-11'), 'November 2026');
});

test('weekday headings follow the user setting', () => {
  assert.deepEqual(weekdayHeadings('sunday').map((d) => d.short), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  assert.deepEqual(weekdayHeadings('monday').map((d) => d.short), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
});

test('monthGrid puts day 1 under the right weekday and fills whole weeks', () => {
  // November 2026 starts on a Sunday and has 30 days.
  const sunday = monthGrid(daysOf('2026-11', 30), 'sunday');
  assert.equal(sunday[0][0].date, '2026-11-01');
  assert.equal(sunday.length, 5);
  assert.ok(sunday.every((week) => week.length === 7));
  const monday = monthGrid(daysOf('2026-11', 30), 'monday');
  assert.deepEqual(monday[0].slice(0, 6), [null, null, null, null, null, null]);
  assert.equal(monday[0][6].date, '2026-11-01');
  assert.equal(monday.flat().filter(Boolean).length, 30);
  assert.deepEqual(monthGrid([], 'sunday'), []);
});

test('shortDate, percent (null = no data), plural', () => {
  assert.equal(shortDate('2026-11-21'), 'Sat 21 Nov');
  assert.equal(percent(0.776), '78%');
  assert.equal(percent(0), '0%');
  assert.equal(percent(null), '—');
  assert.equal(plural(1, 'day'), '1 day');
  assert.equal(plural(3, 'day'), '3 days');
});

test('timeAgo', () => {
  const now = Date.parse('2026-11-27T12:00:00Z');
  assert.equal(timeAgo(null, now), 'never');
  assert.equal(timeAgo('2026-11-27T12:00:00Z', now), 'just now');
  assert.equal(timeAgo('2026-11-27T11:57:00Z', now), '3 minutes ago');
  assert.equal(timeAgo('2026-11-25T12:00:00Z', now), '2 days ago');
});
