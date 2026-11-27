// service-c (Adam): Platform statistics for admins (contract 5.4): totals only, nothing that identifies a user.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { capitalize, shortDate } from '../../lib/format.js';
import { useApi, Panel, SectionHeading, Loading, ErrorMessage, Empty, Segmented } from '../../components/ui.js';
import { Hero, StatTile } from '../../components/brand.js';

function CategoryBars({ rows }) {
  if (!rows.length) return h(Empty, { icon: '◇', title: 'No habits created in this period' });
  const max = Math.max(...rows.map((r) => r.count), 1);
  return h('div', { className: 'bars', role: 'list', 'aria-label': 'Habits per category' },
    rows.map((r) =>
      h('div', { key: r.category, className: 'bar-row wide-label', role: 'listitem' },
        h('span', { className: 'bar-label' }, capitalize(r.category)),
        h('div', { className: 'bar-track' }, h('div', { className: 'bar-fill', style: { width: `${(r.count / max) * 100}%` } })),
        h('span', { className: 'bar-value' }, r.count))));
}

function CheckinColumns({ rows }) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  if (!total) return h(Empty, { icon: '◷', title: 'No check-ins in this period' });
  const max = Math.max(...rows.map((r) => r.count), 1);
  return h('div', null,
    h('div', { className: 'columns', role: 'img', 'aria-label': `${total} check-ins in ${rows.length} days` },
      rows.map((r) => h('div', { key: r.date, className: 'column', title: `${shortDate(r.date)}: ${r.count}`, style: { height: `${Math.max(2, (r.count / max) * 100)}%` } }))),
    h('div', { className: 'axis' }, h('span', null, shortDate(rows[0].date)), h('span', null, shortDate(rows[rows.length - 1].date))));
}

export function AdminAnalyticsPage() {
  const [range, setRange] = useState('30d');
  const { data, error, loading, reload } = useApi(() => api.adminAnalytics(range), [range]);
  const hero = h(Hero, { title: 'Platform statistics', text: 'Totals across all users. Nothing here identifies a person or their habits.' });

  if (loading && !data) return h('div', null, hero, h('div', { className: 'stats four' }), h(Loading, { count: 2 }));
  if (error) return h('div', null, hero, h('div', { className: 'section-heading' }), h(ErrorMessage, { error, onRetry: reload }));

  const total = data.checkinsPerDay.reduce((sum, r) => sum + r.count, 0);
  return h('div', null,
    hero,
    h('section', { className: 'stats four', 'aria-label': 'Platform totals' },
      h(StatTile, { icon: '✦', tone: 'sage', label: 'Active users', value: data.activeUsers, hint: 'With at least one check-in' }),
      h(StatTile, { icon: '◷', tone: 'gold', label: 'Check-ins', value: total, hint: range === '30d' ? 'Last 30 days' : 'Last 90 days' }),
      h(StatTile, { icon: '◇', tone: 'lavender', label: 'Active challenges', value: data.challenges.active }),
      h(StatTile, { icon: '☆', tone: 'rose', label: 'Challenges passed / failed', value: `${data.challenges.passed} / ${data.challenges.failed}` })),
    h(SectionHeading, { title: 'Activity' },
      h(Segmented, {
        label: 'Time range', value: range, onChange: setRange,
        options: [{ value: '30d', label: 'Last 30 days' }, { value: '90d', label: 'Last 90 days' }],
      })),
    h('div', { className: 'grid-2' },
      h(Panel, { title: 'Check-ins per day' }, h(CheckinColumns, { rows: data.checkinsPerDay })),
      h(Panel, { title: 'New habits per category' }, h(CategoryBars, { rows: data.habitsByCategory }))));
}
