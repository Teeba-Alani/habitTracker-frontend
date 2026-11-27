// service-c (Adam): Dashboard (contract 5.4 function 1): today, completion rate, best days, best streak,
// active challenges and the next milestone.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { Link } from '../../lib/router.js';
import { WEEKDAY_NAMES, percent, shortDate, plural } from '../../lib/format.js';
import { useApi, Panel, SectionHeading, Loading, ErrorMessage, Empty, Progress, Segmented } from '../../components/ui.js';
import { Hero, StatTile } from '../../components/brand.js';

function BestDays({ days, bestDay }) {
  if (days.every((d) => d.rate === null)) {
    return h(Empty, { icon: '☆', title: 'No data yet' }, 'Tick off your habits for a few days and your best days appear here.');
  }
  return h('div', { className: 'bars', role: 'list', 'aria-label': 'Completion rate per weekday' },
    days.map((d) =>
      h('div', { key: d.day, className: `bar-row ${d.day === bestDay ? 'best' : ''}`, role: 'listitem' },
        h('span', { className: 'bar-label' }, WEEKDAY_NAMES[d.day].slice(0, 3)),
        h('div', { className: 'bar-track' }, h('div', { className: 'bar-fill', style: { width: `${(d.rate || 0) * 100}%` } })),
        h('span', { className: 'bar-value' }, percent(d.rate), d.day === bestDay ? ' ★' : ''))));
}

function Challenges({ items }) {
  if (!items.length) return h(Empty, { icon: '◇', title: 'No active challenges' }, 'Create a challenge to see its progress here.');
  return h('ul', { className: 'list' },
    items.map((c) =>
      h('li', { key: c.habitId, className: 'list-item' },
        h('div', { className: 'list-main' },
          h('strong', null, c.name),
          h('span', null, `Ends ${shortDate(c.deadline)} · ${plural(c.daysLeft, 'day')} left`)),
        h('div', { className: 'list-side' },
          percent(c.completionRate),
          h(Progress, { value: c.completionRate, label: `${c.name}: ${percent(c.completionRate)} done`, tone: c.completionRate >= 0.8 ? 'good' : 'warn' })))));
}

function NextMilestone({ next }) {
  if (!next) return h(Empty, { icon: '✦', title: 'No milestone in sight' }, 'Keep a streak going to aim for your first one.');
  return h('div', { className: 'milestone-next' },
    h('div', { className: 'milestone-badge', 'aria-hidden': 'true' }, next.days),
    h('div', null,
      h('strong', null, `${plural(next.days, 'day')} · ${next.name}`),
      h('p', null, `${plural(next.daysToGo, 'day')} to go`),
      h(Progress, { value: (next.days - next.daysToGo) / next.days, label: 'Progress to the next milestone' })));
}

export function DashboardPage() {
  const [range, setRange] = useState('30d');
  const { data, error, loading, reload } = useApi(() => api.dashboard(range), [range]);

  const hero = h(Hero, {
    title: 'Dashboard',
    text: 'Your best days, streaks, challenges and milestones at a glance.',
    action: h(Link, { to: '/calendar', className: 'button primary' }, 'Open calendar'),
  });

  if (loading && !data) return h('div', null, hero, h('div', { className: 'stats four' }), h(Loading, { count: 3, short: true }));
  if (error) return h('div', null, hero, h('div', { className: 'section-heading' }), h(ErrorMessage, { error, onRetry: reload }));

  const { today, completionRate, bestDays, bestDay, bestCurrentStreak, activeChallenges, nextMilestone } = data;
  const todayRate = today.due ? today.done / today.due : 0;

  return h('div', null,
    hero,
    h('section', { className: 'stats four', 'aria-label': 'Overview' },
      h(StatTile, { icon: '◷', tone: 'gold', label: 'Done today', value: `${today.done} / ${today.due}`, hint: today.due ? null : 'Nothing due today' },
        today.due ? h(Progress, { value: todayRate, label: 'Done today', tone: todayRate === 1 ? 'good' : '' }) : null),
      h(StatTile, { icon: '✦', tone: 'sage', label: 'Completion rate', value: percent(completionRate), hint: range === '30d' ? 'Last 30 days' : 'Last 90 days' }),
      h(StatTile, { icon: '☆', tone: 'lavender', label: 'Best day', value: bestDay ? WEEKDAY_NAMES[bestDay] : '—', hint: 'Highest completion' }),
      h(StatTile, {
        icon: '◇', tone: 'rose', label: 'Best current streak',
        value: bestCurrentStreak ? plural(bestCurrentStreak.days, 'day') : '—',
        hint: bestCurrentStreak ? bestCurrentStreak.name : 'No streak yet',
      })),
    h(SectionHeading, { title: 'Your progress' },
      h(Segmented, {
        label: 'Time range', value: range, onChange: setRange,
        options: [{ value: '30d', label: 'Last 30 days' }, { value: '90d', label: 'Last 90 days' }],
      })),
    h('div', { className: 'grid-2' },
      h(Panel, { title: 'Best days of the week' }, h(BestDays, { days: bestDays, bestDay })),
      h('div', { className: 'stack' },
        h(Panel, { title: 'Active challenges' }, h(Challenges, { items: activeChallenges })),
        h(Panel, { title: 'Next milestone', footer: h(Link, { to: '/milestones' }, 'All milestones →') }, h(NextMilestone, { next: nextMilestone })))));
}
