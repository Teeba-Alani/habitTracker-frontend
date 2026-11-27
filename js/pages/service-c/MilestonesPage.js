// service-c (Adam): Milestones (contract 5.4 function 3): earned badges (7, 14, 21, 30, 50, 100 days and
// passed challenges) and the next ones to reach.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { plural } from '../../lib/format.js';
import { useApi, PageHeader, Panel, Loading, ErrorMessage, Empty, Progress, InlineField } from '../../components/ui.js';

const earnedDate = (iso) => new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });

export function MilestonesPage() {
  const [habitId, setHabitId] = useState('');
  const habits = useApi(() => api.habits(), []);
  const milestones = useApi(() => api.milestones(habitId || undefined), [habitId]);

  // "earned" has no habit names (contract 5.4), so they come from the habits list.
  const names = new Map((habits.data?.data || []).map((x) => [x.id, x.name]));

  const filter = h(InlineField, { label: 'Habit' },
    h('select', { value: habitId, onChange: (e) => setHabitId(e.target.value) },
      h('option', { value: '' }, 'All habits'),
      (habits.data?.data || []).map((x) => h('option', { key: x.id, value: x.id }, x.name))));

  let body;
  if (milestones.loading && !milestones.data) body = h(Loading, { count: 2 });
  else if (milestones.error) body = h(ErrorMessage, { error: milestones.error, onRetry: milestones.reload });
  else {
    const { earned, next } = milestones.data;
    body = h('div', { className: 'grid-2' },
      h(Panel, { title: `Earned (${earned.length})` },
        earned.length
          ? h('ul', { className: 'badges' },
            earned.map((m) =>
              h('li', { key: `${m.habitId}-${m.kind}-${m.days}`, className: 'badge' },
                h('span', { className: `tile ${m.kind === 'challenge_passed' ? 'lavender' : 'gold'}`, 'aria-hidden': 'true' }, m.kind === 'challenge_passed' ? '◇' : '✦'),
                h('div', { className: 'badge-days' }, m.kind === 'challenge_passed' ? 'Challenge passed' : `${m.days}-day streak`),
                h('div', { className: 'badge-habit' }, names.get(m.habitId) || 'Habit'),
                h('small', null, earnedDate(m.earnedAt)))))
          : h(Empty, { icon: '✦', title: 'No milestones yet' }, 'Your first badge comes with a 7-day streak.')),
      h(Panel, { title: 'Next to reach' },
        next.length
          ? h('ul', { className: 'list' },
            next.map((n) =>
              h('li', { key: n.habitId, className: 'list-item' },
                h('div', { className: 'list-main' },
                  h('strong', null, n.name),
                  h('span', null, `${plural(n.days, 'day')} streak · ${plural(n.daysToGo, 'day')} to go`)),
                h('div', { className: 'list-side' },
                  h(Progress, { value: (n.days - n.daysToGo) / n.days, label: `${n.name}: progress to ${n.days} days` })))))
          : h(Empty, { icon: '◇', title: 'Nothing to aim for here' }, 'Create a habit and start a streak.')));
  }

  return h('div', null,
    h(PageHeader, { title: 'Milestones', subtitle: 'Streaks of 7, 14, 21, 30, 50 and 100 days, and passed challenges.', actions: filter }),
    body);
}
