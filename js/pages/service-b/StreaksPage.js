// service-b (Teeba): Streaks (contract 5.3 function 3). Current and longest streak of every normal habit
// (challenges are scored as progress, see ChallengesPage). "At risk" = due today and not done yet.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { Link } from '../../lib/router.js';
import { shortDate } from '../../lib/format.js';
import { useApi, PageHeader, Loading, ErrorMessage, Empty, Segmented, StatusBadge } from '../../components/ui.js';
import { StatTile } from '../../components/brand.js';
import { streakLabel, symbolFor } from './logic.js';
import { useHabitIndex, useRefetchOnFocus } from './shared.js';

function StreakCard({ s, name, category }) {
  const unit = s.unit === 'weeks' ? 'week' : 'day';
  const best = s.currentStreak > 0 && s.currentStreak === s.longestStreak;
  return h('article', { className: `habit-card streak-card ${s.atRisk ? 'at-risk' : ''}` },
    h('div', { className: 'card-top' },
      h('span', { className: `tile category-${category || 'other'}`, 'aria-hidden': 'true' }, symbolFor(category)),
      s.atRisk
        ? h(StatusBadge, { tone: 'paused' }, 'At risk today')
        : s.currentStreak > 0 ? h(StatusBadge, { tone: 'active' }, best ? 'Personal best' : 'On track') : h(StatusBadge, { tone: 'archived' }, 'Not started')),
    h('h3', null, name),
    h('p', { className: 'streak-number' },
      h('strong', null, s.currentStreak),
      h('span', null, ` ${unit}${s.currentStreak === 1 ? '' : 's'} in a row`)),
    h('p', { className: 'card-description' },
      s.atRisk ? 'Check in today to keep it going.' : s.currentStreak === 0 && s.longestStreak > 0 ? 'Start again: one tick is a new streak.' : ' '),
    h('div', { className: 'card-footer' },
      h('span', { className: 'card-metadata' }, `Longest: ${streakLabel(s.longestStreak, s.unit)}`),
      h('span', { className: 'card-metadata' }, s.lastCompletedDate ? `Last: ${shortDate(s.lastCompletedDate)}` : 'Never done')));
}

export function StreaksPage() {
  const [sort, setSort] = useState('-currentStreak');
  const { data, error, loading, reload } = useApi(() => api.streaks(sort), [sort]);
  const habits = useHabitIndex();
  useRefetchOnFocus(reload);

  const header = h(PageHeader, {
    title: 'Streaks',
    subtitle: 'Days in a row for each habit. Paused days and days a habit is not due never break a streak.',
    actions: h(Link, { to: '/checklist', className: 'button primary' }, 'Check in now'),
  });

  if (loading && !data) return h('div', null, header, h(Loading, { count: 3 }));
  if (error) return h('div', null, header, h(ErrorMessage, { error, onRetry: reload }));

  const list = data.data;
  const days = list.filter((s) => s.unit !== 'weeks');
  const longest = days.reduce((m, s) => Math.max(m, s.longestStreak), 0);
  const alive = list.filter((s) => s.currentStreak > 0).length;
  const risk = list.filter((s) => s.atRisk).length;

  return h('div', null,
    header,
    h('section', { className: 'stats', 'aria-label': 'Overview' },
      h(StatTile, { icon: '✦', tone: 'sage', label: 'Streaks going', value: `${alive} / ${list.length}` }),
      h(StatTile, { icon: '☆', tone: 'gold', label: 'Longest ever', value: longest ? streakLabel(longest) : '—', hint: 'Across your daily habits' }),
      h(StatTile, { icon: '◷', tone: risk ? 'rose' : 'lavender', label: 'At risk today', value: risk, hint: risk ? 'Due today, not done yet' : 'Nothing at risk' })),
    h('div', { className: 'section-heading' },
      h('h2', null, 'Your habits'),
      h(Segmented, {
        label: 'Sort', value: sort, onChange: setSort,
        options: [{ value: '-currentStreak', label: 'Current streak' }, { value: '-longestStreak', label: 'Longest streak' }],
      })),
    list.length
      ? h('div', { className: 'card-grid' },
        list.map((s) => h(StreakCard, { key: s.habitId, s, name: habits.name(s.habitId), category: habits.category(s.habitId) })))
      : h(Empty, { icon: '✦', title: 'No streaks yet' }, 'Create a habit, then check in on it to start your first streak.'));
}
