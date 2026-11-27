// service-a (Ahmed): My habits (contract 5.2): the habit library with status tabs, search, filters, tags,
// sorting and paging; create, edit, pause, resume, archive, restore and delete. From his standalone app.
import { h, useEffect, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { Hero, StatTile } from '../../components/brand.js';
import { PAGE_SIZE, catalog, localDate } from './habit-utils.js';
import { Button, FilterBar, HabitCard, HabitTabs, Pagination, Results, useData, useHabitDialogs, useSearch } from './parts.js';

const statuses = [['all', 'All habits'], ['active', 'Active'], ['paused', 'Paused'], ['archived', 'Archived']];
const initialFilters = () => ({
  status: 'all', q: '', category: '', type: '', sort: '-createdAt', page: 1,
  tag: new URLSearchParams(window.location.search).get('tag') || '', // a tag clicked on another habit page
});
const show = (value) => (value == null ? '—' : value);

export function HabitsPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision((current) => current + 1);
  const today = localDate();
  const search = useSearch(filters.q);

  const list = useData(() => api.habitList({ ...filters, q: search, limit: PAGE_SIZE }),
    [filters.status, filters.category, filters.type, filters.tag, filters.sort, filters.page, search, revision]);
  const categories = useData(() => api.categories(), []);
  const tags = useData(() => api.habitTags(), [revision]);
  const stats = useData(async () => {
    const outcomes = await Promise.allSettled([
      api.habitList({ status: 'active', type: 'habit', limit: 1 }),
      api.habitsDue(today),
      api.habitList({ type: 'challenge', limit: 1 }),
    ]);
    const data = outcomes.map((result) => (result.status === 'fulfilled' ? result.value : null));
    return { active: data[0]?.total, due: data[1]?.data?.length, challenges: data[2]?.total };
  }, [today, revision]);

  const options = categories.value?.data || catalog;
  const [dialogs, open] = useHabitDialogs({
    today, categories: options, onChanged: refresh,
    onCreated: () => setFilters({ ...initialFilters(), tag: '' }),
  });
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: key === 'page' ? value : 1 }));

  // After a delete the last page can be empty: go back to the last page that has habits.
  useEffect(() => {
    if (!list.value) return;
    const last = Math.max(1, Math.ceil(list.value.total / PAGE_SIZE));
    if (filters.page > last) setFilters((current) => ({ ...current, page: last }));
  }, [filters.page, list.value]);

  const cards = h('div', { className: 'card-grid' }, list.value?.data.map((item) => h(HabitCard, {
    item, key: item.id, onRead: open.read, onEdit: open.edit, onAction: open.action, onTag: (tag) => change('tag', tag),
  })));

  return h('div', null,
    h(HabitTabs, { current: '/habits' }),
    h(Hero, { title: 'My habits', text: 'Plan daily routines and time-bound challenges.', action: h(Button, { text: 'New habit', icon: '+', onClick: open.create }) }),
    h('section', { className: 'stats', 'aria-label': 'Habit overview' },
      h(StatTile, { icon: '✦', tone: 'sage', label: 'Active habits', value: show(stats.value?.active) }),
      h(StatTile, { icon: '◷', tone: 'gold', label: 'Due today', value: show(stats.value?.due) }),
      h(StatTile, { icon: '◇', tone: 'lavender', label: 'Challenges', value: show(stats.value?.challenges) })),
    h('section', { className: 'library full-library', 'aria-labelledby': 'section-title' },
      h('div', { className: 'section-heading' }, h('h2', { id: 'section-title' }, 'Habit library'),
        list.value && h('span', { className: 'result-count' }, `${list.value.total} ${list.value.total === 1 ? 'habit' : 'habits'}`)),
      h('div', { className: 'status-filters', role: 'group', 'aria-label': 'Habit status' },
        statuses.map(([value, title]) => h('button', { key: value, type: 'button', 'aria-pressed': filters.status === value, onClick: () => change('status', value) }, title))),
      h(FilterBar, { options, tags: tags.value?.data || [], filters, change }),
      h(Results, { state: list, retry: refresh,
        empty: { title: 'No habits found', message: 'Adjust your filters or create a habit to get started.', action: { text: 'New habit', icon: '+', onClick: open.create } } }, cards),
      h(Pagination, { data: list.value, onPage: (value) => change('page', value) })),
    dialogs);
}
