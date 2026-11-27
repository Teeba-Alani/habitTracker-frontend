// service-b (Teeba): Challenges (contract 5.3 function 3, scoring in 4.8). A challenge is scored as progress
// towards its deadline: it passes when completedDays / dueDaysTotal reaches 80%.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { plural, percent, shortDate } from '../../lib/format.js';
import { useApi, PageHeader, Loading, ErrorMessage, Empty, Segmented } from '../../components/ui.js';
import { StatTile } from '../../components/brand.js';
import { challengeProgress, challengeBadge, PASS_RATE } from './logic.js';
import { useRefetchOnFocus } from './shared.js';

function PassBar({ share, label }) {
  const pct = Math.max(0, Math.min(1, share)) * 100;
  return h('div', { className: 'pass-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(pct), 'aria-label': label },
    h('div', { className: `pass-fill ${share >= PASS_RATE ? 'good' : ''}`, style: { width: `${pct}%` } }),
    h('span', { className: 'pass-mark', style: { left: `${PASS_RATE * 100}%` }, title: 'Pass mark' }));
}

function ChallengeCard({ c }) {
  const p = challengeProgress(c);
  const badge = challengeBadge(c);
  let line;
  if (c.state === 'upcoming') line = `Starts ${shortDate(c.startDate)}`;
  else if (c.state === 'active') line = p.stillNeeded ? `${plural(p.stillNeeded, 'more day')} needed to pass · ${plural(c.daysLeft, 'day')} left` : 'Pass mark reached. Keep going!';
  else line = `Ended ${shortDate(c.deadline)}`;

  return h('article', { className: 'habit-card challenge-card' },
    h('div', { className: 'card-top' },
      h('span', { className: 'tile lavender', 'aria-hidden': 'true' }, '◇'),
      h('span', { className: `status status-${badge.tone}` }, h('i'), badge.text)),
    h('p', { className: 'card-category' }, `${shortDate(c.startDate)} → ${shortDate(c.deadline)}`),
    h('h3', null, c.name),
    h('p', { className: 'card-description' }, line),
    h(PassBar, { share: p.share, label: `${c.name}: ${c.completedDays} of ${c.dueDaysTotal} days done` }),
    h('div', { className: 'card-footer' },
      h('span', { className: 'card-metadata' }, `${c.completedDays} / ${c.dueDaysTotal} days`),
      h('span', { className: 'card-metadata' }, c.state === 'upcoming' ? `Need ${p.needed}` : `${percent(c.completionRate)} of days so far`)));
}

export function ChallengesPage() {
  const [state, setState] = useState('');
  const { data, error, loading, reload } = useApi(() => api.challenges(state || undefined), [state]);
  const all = useApi(() => api.challenges(), []);
  useRefetchOnFocus(reload);

  const counts = { active: 0, passed: 0, failed: 0 };
  for (const c of (all.data && all.data.data) || []) {
    if (c.state === 'active') counts.active += 1;
    if (c.result === 'passed') counts.passed += 1;
    if (c.result === 'failed') counts.failed += 1;
  }

  const header = h(PageHeader, {
    title: 'Challenges',
    subtitle: `Reach ${Math.round(PASS_RATE * 100)}% of the due days before the deadline to pass. The line on each bar is the pass mark.`,
  });

  let body;
  if (loading && !data) body = h(Loading, { count: 3 });
  else if (error) body = h(ErrorMessage, { error, onRetry: reload });
  else if (!data.data.length) {
    body = h(Empty, { icon: '◇', title: state ? `No ${state} challenges` : 'No challenges yet' },
      'Create a habit of type "challenge" with a deadline, and its progress shows here.');
  } else body = h('div', { className: 'card-grid' }, data.data.map((c) => h(ChallengeCard, { key: c.habitId, c })));

  return h('div', null,
    header,
    h('section', { className: 'stats', 'aria-label': 'Overview' },
      h(StatTile, { icon: '◷', tone: 'gold', label: 'Active', value: all.data ? counts.active : '—' }),
      h(StatTile, { icon: '✦', tone: 'sage', label: 'Passed', value: all.data ? counts.passed : '—' }),
      h(StatTile, { icon: '◇', tone: 'rose', label: 'Not passed', value: all.data ? counts.failed : '—' })),
    h('div', { className: 'section-heading' },
      h('h2', null, 'Your challenges'),
      h(Segmented, {
        label: 'Show', value: state, onChange: setState,
        options: [{ value: '', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'ended', label: 'Ended' }],
      })),
    body);
}
