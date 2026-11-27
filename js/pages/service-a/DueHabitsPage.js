// service-a (Ahmed): Due habits (contract 5.2): what is scheduled on a day in the user's time zone,
// today or one of the 7 days before. From his standalone app.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { navigate } from '../../lib/router.js';
import { addDays, catalog, formatDate, localDate } from './habit-utils.js';
import { HabitCard, HabitTabs, Results, useData, useHabitDialogs } from './parts.js';

export function DueHabitsPage() {
  const [selectedDate, setSelectedDate] = useState('');
  const [revision, setRevision] = useState(0);
  const today = localDate();
  const date = selectedDate && selectedDate <= today && selectedDate >= addDays(today, -7) ? selectedDate : today;

  const due = useData(() => api.habitsDue(date), [date, revision]);
  const categories = useData(() => api.categories(), []);
  const [dialogs, open] = useHabitDialogs({
    today, categories: categories.value?.data || catalog, onChanged: () => setRevision((current) => current + 1),
  });

  const cards = h('div', { className: 'card-grid' }, due.value?.data.map((item) => h(HabitCard, {
    item, key: item.id, onRead: open.read, onEdit: open.edit, onAction: open.action,
    onTag: (tag) => navigate(`/habits?tag=${encodeURIComponent(tag)}`),
  })));

  return h('div', null,
    h(HabitTabs, { current: '/habits/due' }),
    h('section', { className: 'bare-heading' }, h('h1', null, 'Due habits'),
      h('p', null, 'See what’s scheduled on a day in your time zone.')),
    h('section', { className: 'library', 'aria-labelledby': 'section-title' },
      h('div', { className: 'section-heading' }, h('h2', { id: 'section-title' }, formatDate(date, { weekday: 'long', month: 'long', day: 'numeric' })),
        h('label', { className: 'date-filter' }, h('span', { className: 'visually-hidden' }, 'Due date'),
          h('input', { type: 'date', value: date, min: addDays(today, -7), max: today, onChange: (event) => setSelectedDate(event.target.value) }))),
      h(Results, { state: due, retry: () => setRevision((current) => current + 1),
        empty: { title: 'Nothing due on this day', message: 'Choose another date to see its scheduled habits.' } }, cards)),
    dialogs);
}
