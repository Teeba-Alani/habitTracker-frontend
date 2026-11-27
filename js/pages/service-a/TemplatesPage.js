// service-a (Ahmed): Templates (contract 5.2). Users start a habit or challenge from a ready-made routine;
// admins create and delete the templates everyone sees. From his standalone app.
import { h, useEffect, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { session } from '../../lib/session.js';
import { PAGE_SIZE, catalog, localDate } from './habit-utils.js';
import { Button, FilterBar, HabitTabs, Pagination, Results, TemplateCard, useData, useHabitDialogs, useSearch } from './parts.js';

export function TemplatesPage() {
  const admin = session.user?.role === 'admin';
  const [filters, setFilters] = useState({ q: '', type: '', category: '', page: 1 });
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision((current) => current + 1);
  const search = useSearch(filters.q);

  const templates = useData(() => api.habitTemplates({ ...filters, q: search, limit: PAGE_SIZE }),
    [filters.category, filters.type, filters.page, search, revision]);
  const categories = useData(() => api.categories(), []);
  const options = categories.value?.data || catalog;
  const [dialogs, open] = useHabitDialogs({ today: localDate(), categories: options, onChanged: refresh });
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: key === 'page' ? value : 1 }));

  useEffect(() => {
    if (!templates.value) return;
    const last = Math.max(1, Math.ceil(templates.value.total / PAGE_SIZE));
    if (filters.page > last) setFilters((current) => ({ ...current, page: last }));
  }, [filters.page, templates.value]);

  const total = templates.value?.total;
  const cards = h('div', { className: 'card-grid' }, templates.value?.data.map((item) => h(TemplateCard, {
    item, key: item.id, admin, onAdopt: open.adopt, onDelete: (record) => open.action('delete-template', record),
  })));

  return h('div', null,
    admin ? null : h(HabitTabs, { current: '/templates' }),
    h('section', { className: 'bare-heading' }, h('div', null, h('h1', null, 'Templates'),
      h('p', null, admin ? 'Manage the routines available to everyone.' : 'Start with a ready-made routine or challenge.')),
    admin && h(Button, { text: 'New template', icon: '+', onClick: open.createTemplate })),
    h('section', { className: 'library', 'aria-labelledby': 'section-title' },
      h('div', { className: 'section-heading' }, h('h2', { id: 'section-title' }, 'Browse templates'),
        templates.value && h('span', { className: 'result-count' }, `${total} ${total === 1 ? 'template' : 'templates'}`)),
      h(FilterBar, { templates: true, options, tags: [], filters, change }),
      h(Results, { state: templates, retry: refresh, empty: { title: 'No templates found', message: 'Try a different category, type, or search.' } }, cards),
      h(Pagination, { data: templates.value, onPage: (value) => change('page', value) })),
    dialogs);
}
