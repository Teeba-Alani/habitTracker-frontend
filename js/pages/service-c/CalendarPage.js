// service-c (Adam): Monthly calendar (contract 5.4 function 2): done / partial / missed days, missed-day notes and
// challenge deadlines, with category and habit filters. Months from 24 back to 12 ahead.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { session } from '../../lib/session.js';
import { addMonths, monthIndex, monthLabel, monthOf, monthGrid, weekdayHeadings, shortDate, capitalize, CATEGORIES } from '../../lib/format.js';
import { useApi, PageHeader, Panel, Loading, ErrorMessage, Empty, InlineField } from '../../components/ui.js';

const STATUS_TEXT = { done: 'All done', partial: 'Some done', missed: 'Missed', none: 'Nothing due', today: 'Today', future: 'Coming up' };

function DayCell({ day, selected, onSelect }) {
  if (!day) return h('div', { className: 'cal-cell cal-empty', 'aria-hidden': 'true' });
  const deadlines = day.challengeDeadlines.length;
  const label = `${shortDate(day.date)}: ${STATUS_TEXT[day.status]}, ${day.done} of ${day.due} done`
    + `${day.hasMissedNote ? ', has a missed-day note' : ''}${deadlines ? `, ${deadlines} challenge deadline` : ''}`;
  return h('button', {
    type: 'button',
    className: `cal-cell day-${day.status} ${selected ? 'selected' : ''}`,
    onClick: () => onSelect(day),
    'aria-label': label,
    'aria-pressed': selected,
  },
  h('span', { className: 'cal-day' }, Number(day.date.slice(8))),
  day.due ? h('span', { className: 'cal-count' }, `${day.done}/${day.due}`) : null,
  h('span', { className: 'cal-icons', 'aria-hidden': 'true' }, day.hasMissedNote ? '📝' : '', deadlines ? '🏁' : ''));
}

function DayDetails({ day }) {
  if (!day) return h('p', { className: 'muted' }, 'Choose a day to see its details.');
  return h('div', { className: 'day-details' },
    h('h3', null, shortDate(day.date)),
    h('p', null, h('span', { className: `swatch day-${day.status}` }), ' ', STATUS_TEXT[day.status]),
    h('p', null, day.due ? `${day.done} of ${day.due} habits done` : 'No habits were due this day.'),
    day.hasMissedNote ? h('p', null, '📝 A missed-day note was written for this day.') : null,
    day.challengeDeadlines.length
      ? h('div', null, h('strong', null, '🏁 Challenge deadline'), h('ul', null, day.challengeDeadlines.map((c) => h('li', { key: c.habitId }, c.name))))
      : null);
}

export function CalendarPage() {
  const current = monthOf();
  const [month, setMonth] = useState(current);
  const [category, setCategory] = useState('');
  const [habitId, setHabitId] = useState('');
  const [selected, setSelected] = useState(null);
  const weekStartsOn = session.user?.settings?.weekStartsOn || 'sunday';

  const habits = useApi(() => api.habits(), []);
  const calendar = useApi(() => api.calendar({ month, category, habitId }), [month, category, habitId]);

  const offset = monthIndex(month) - monthIndex(current);
  const go = (n) => { setMonth(addMonths(month, n)); setSelected(null); };
  const habitOptions = (habits.data?.data || []).filter((x) => !category || x.category === category);

  const toolbar = h('div', { className: 'toolbar' },
    h('div', { className: 'month-nav' },
      h('button', { type: 'button', className: 'button secondary small', onClick: () => go(-1), disabled: offset <= -24, 'aria-label': 'Previous month' }, '‹'),
      h('strong', { className: 'month-label', 'aria-live': 'polite' }, monthLabel(month)),
      h('button', { type: 'button', className: 'button secondary small', onClick: () => go(1), disabled: offset >= 12, 'aria-label': 'Next month' }, '›'),
      offset !== 0 ? h('button', { type: 'button', className: 'text-button', onClick: () => { setMonth(current); setSelected(null); } }, 'This month') : null),
    h(InlineField, { label: 'Category' },
      h('select', { value: category, onChange: (e) => { setCategory(e.target.value); setHabitId(''); setSelected(null); } },
        h('option', { value: '' }, 'All categories'),
        CATEGORIES.map((c) => h('option', { key: c, value: c }, capitalize(c))))),
    h(InlineField, { label: 'Habit' },
      h('select', { value: habitId, onChange: (e) => { setHabitId(e.target.value); setSelected(null); } },
        h('option', { value: '' }, 'All habits'),
        habitOptions.map((x) => h('option', { key: x.id, value: x.id }, x.name)))));

  let body;
  if (calendar.loading && !calendar.data) body = h(Loading, { count: 1 });
  else if (calendar.error) body = h(ErrorMessage, { error: calendar.error, onRetry: calendar.reload });
  else {
    const weeks = monthGrid(calendar.data.days, weekStartsOn);
    const anyDue = calendar.data.days.some((d) => d.due > 0);
    body = h('div', { className: 'grid-calendar' },
      h(Panel, null,
        h('div', { className: 'cal-head', 'aria-hidden': 'true' }, weekdayHeadings(weekStartsOn).map((d) => h('div', { key: d.key }, d.short))),
        h('div', { className: 'cal-body' },
          weeks.map((week, i) =>
            h('div', { key: i, className: 'cal-week' },
              week.map((day, j) => h(DayCell, { key: day ? day.date : `e${j}`, day, selected: selected?.date === day?.date, onSelect: setSelected }))))),
        !anyDue ? h(Empty, { icon: '◷', title: 'Nothing scheduled this month' }, 'Habits you create appear here on the days they are due.') : null,
        h('div', { className: 'legend', 'aria-label': 'Legend' },
          ['done', 'partial', 'missed', 'none', 'today', 'future'].map((s) => h('span', { key: s }, h('span', { className: `swatch day-${s}` }), STATUS_TEXT[s])),
          h('span', null, '📝 Missed-day note'),
          h('span', null, '🏁 Challenge deadline'))),
      h(Panel, { title: 'Day details' }, h(DayDetails, { day: selected })));
  }

  return h('div', null, h(PageHeader, { title: 'Calendar', subtitle: 'Completed, partial and missed days, with your challenge deadlines.' }), toolbar, body);
}
