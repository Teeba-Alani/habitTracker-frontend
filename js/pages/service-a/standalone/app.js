(function () {
  const { createElement: h, useEffect, useMemo, useState } = React;
  const { addDays, categories, formatDate, gatewayOrigin, label, localDate, makeDemo, makeGateway, scheduleLabel, timezone } = HabitData;
  const { Confirmation, Dialog, Editor, HabitDetails, Select, SignIn } = RitualForms;
  const pageSize = 9;
  const initialFilters = { status: 'all', q: '', category: '', type: '', tag: '', sort: '-createdAt', page: 1 };
  const catalog = categories.map(id => ({ id, label: label(id) }));
  const statuses = [['all', 'All habits'], ['active', 'Active'], ['paused', 'Paused'], ['archived', 'Archived']];
  const pages = [['habits', 'My habits'], ['due', 'Due habits'], ['templates', 'Templates']];
  const symbols = { study: '▤', fitness: '✦', health: '✚', mindfulness: '◈', productivity: '☷', finance: '◉', social: '♧', other: '◇' };
  const defaultOrigin = !location.host || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
    ? 'http://localhost:3000' : location.origin;

  const choice = (value, text) => ({ value, text });
  const statText = value => value == null ? '—' : value;
  const readView = () => pages.some(([view]) => view === location.hash.slice(1)) ? location.hash.slice(1) : 'habits';

  function useData(load, dependencies, enabled = true) {
    const key = useMemo(() => ({}), [...dependencies, enabled]);
    const [state, setState] = useState(null);
    useEffect(() => {
      if (!enabled) return;
      const controller = new AbortController();
      Promise.resolve().then(() => load(controller.signal)).then(value => {
        if (!controller.signal.aborted) setState({ key, loading: false, error: '', value, status: null });
      }).catch(failure => {
        if (!controller.signal.aborted) setState({ key, loading: false, error: failure.message, value: null, status: failure.status });
      });
      return () => controller.abort();
    }, [key]);
    return state?.key === key ? state : { loading: enabled, error: '', value: null, status: null };
  }

  function useSearch(value) {
    const [search, setSearch] = useState('');
    useEffect(() => {
      const timer = window.setTimeout(() => setSearch(value.trim()), 250);
      return () => window.clearTimeout(timer);
    }, [value]);
    return search;
  }

  function Button({ text, onClick, secondary, icon, ...props }) {
    return h('button', { type: 'button', className: `button ${secondary ? 'secondary' : 'primary'}`, onClick, ...props },
      icon && h('span', { className: 'button-icon', 'aria-hidden': true }, icon), text);
  }

  function Brand() {
    return h('a', { className: 'brand', href: '#habits', 'aria-label': 'Ritual home' },
      h('span', { className: 'brand-symbol', 'aria-hidden': true }, h('i'), h('b')), h('span', null, 'ritual', h('span', { className: 'brand-dot' }, '.')));
  }

  function Header({ view, session, admin, onAccount }) {
    return h('header', { className: 'site-header' }, h('div', { className: 'header-inner' },
      h(Brand), h('nav', { className: 'main-nav', 'aria-label': 'Main navigation' },
        pages.filter(([name]) => !admin || name === 'templates').map(([name, title]) => h('a', {
          href: `#${name}`, key: name, 'aria-current': view === name ? 'page' : undefined,
        }, title))),
      h('div', { className: 'account-bar' },
        h('span', { className: `mode-pill${session ? ' connected' : ''}`, title: session ? 'Connected to the gateway' : 'Changes are saved in this browser' }, h('i'), session ? 'Connected' : 'Demo mode'),
        h(Button, { text: session ? 'Sign out' : 'Sign in', secondary: true, onClick: onAccount }))));
  }

  function Hero({ today, onCreate }) {
    return h('section', { className: 'hero', 'aria-labelledby': 'page-title' },
      h('div', { className: 'hero-content' }, h('p', { className: 'hero-date' }, h('span', { className: 'tiny-calendar', 'aria-hidden': true }),
        formatDate(today, { weekday: 'long', month: 'long', day: 'numeric' })),
      h('h1', { id: 'page-title' }, 'My habits'), h('p', { className: 'hero-description' }, 'Plan daily routines and time-bound challenges.'),
      h(Button, { text: 'New habit', icon: '+', onClick: onCreate })));
  }

  function Stats({ values }) {
    const stats = [['✦', 'Active habits', values?.active, 'sage'], ['◷', 'Due today', values?.due, 'gold'], ['◇', 'Challenges', values?.challenges, 'lavender']];
    return h('section', { className: 'stats', 'aria-label': 'Habit overview' }, stats.map(([icon, title, value, color]) =>
      h('div', { className: 'stat-card', key: title },
        h('span', { className: `tile ${color}`, 'aria-hidden': true }, icon), h('div', { className: 'stat-copy' },
          h('span', { className: 'stat-label' }, title), h('strong', null, statText(value))))));
  }

  function FilterBar({ filters, change, options, tags, templates }) {
    return h('div', { className: 'filters' },
      h('label', { className: 'search-field' }, h('span', { className: 'search-icon', 'aria-hidden': true }),
        h('input', { type: 'search', placeholder: templates ? 'Search templates…' : 'Search habits…',
          'aria-label': templates ? 'Search templates' : 'Search habits', maxLength: 60, value: filters.q, onChange: event => change('q', event.target.value) })),
      h(Select, { 'aria-label': 'Category', value: filters.category, onChange: event => change('category', event.target.value),
        options: [choice('', 'All categories'), ...options.map(item => choice(item.id, item.label))] }),
      h(Select, { 'aria-label': 'Type', value: filters.type, onChange: event => change('type', event.target.value),
        options: [choice('', 'All types'), choice('habit', 'Habits'), choice('challenge', 'Challenges')] }),
      !templates && h(Select, { 'aria-label': 'Tag', value: filters.tag, onChange: event => change('tag', event.target.value),
        options: [choice('', 'Any tag'), ...tags.map(({ tag }) => choice(tag, tag)),
          ...(filters.tag && !tags.some(entry => entry.tag === filters.tag) ? [choice(filters.tag, filters.tag)] : [])] }),
      !templates && h(Select, { 'aria-label': 'Sort', value: filters.sort, onChange: event => change('sort', event.target.value),
        options: [choice('-createdAt', 'Newest first'), choice('createdAt', 'Oldest first'), choice('name', 'Name A–Z'), choice('-name', 'Name Z–A')] }));
  }

  function CategoryTile({ category }) {
    return h('span', { className: `tile category-${category}`, 'aria-hidden': true }, symbols[category] || symbols.other);
  }

  function CardMenu({ item, onAction }) {
    const actions = [];
    if (item.status === 'active' && item.type !== 'challenge') actions.push(['pause', 'Pause']);
    if (item.status === 'paused') actions.push(['resume', 'Resume']);
    if (item.status !== 'archived') actions.push(['archive', 'Archive']);
    else if (item.challenge?.state !== 'ended') actions.push(['unarchive', 'Restore']);
    actions.push(['delete', 'Delete']);
    return h('details', { className: 'card-menu' },
      h('summary', { className: 'icon-button', 'aria-label': `More actions for ${item.name}` }, '⋯'),
      h('div', { className: 'menu-panel' }, actions.map(([action, text]) => h('button', {
        type: 'button', key: action, className: action === 'delete' ? 'text-danger' : undefined,
        onClick: event => { event.currentTarget.closest('details').open = false; onAction(action, item); },
      }, text))));
  }

  function HabitCard({ item, onRead, onEdit, onAction, onTag }) {
    const status = item.status === 'active' && item.challenge ? item.challenge.state : item.status;
    return h('article', { className: 'habit-card' },
      h('div', { className: 'card-top' }, h(CategoryTile, { category: item.category }),
        h('span', { className: `status status-${status}` }, h('i'), label(status))),
      h('p', { className: 'card-category' }, label(item.category), item.type === 'challenge' && ' · Challenge'),
      h('h3', null, h('button', { className: 'card-title', type: 'button', onClick: () => onRead(item) }, item.name)),
      h('p', { className: 'card-description' }, item.description || '\u00a0'),
      h('div', { className: 'card-metadata' }, h('span', null, h('span', { className: 'meta-icon', 'aria-hidden': true }, '◷'), scheduleLabel(item.schedule)),
        item.challenge ? h('span', null, `Ends ${formatDate(item.challenge.deadline)}`)
          : item.pausedUntil ? h('span', null, `Resumes ${formatDate(item.pausedUntil)}`)
            : item.reminderTime ? h('span', null, item.reminderTime) : null),
      h('div', { className: 'card-footer' }, h('div', { className: 'tags', 'aria-label': 'Tags' },
        item.tags?.slice(0, 2).map(tag => h('button', { className: 'tag', key: tag, onClick: () => onTag(tag), type: 'button' }, `#${tag}`)),
        item.tags?.length > 2 && h('span', { className: 'extra-tags', title: item.tags.slice(2).join(', ') }, `+${item.tags.length - 2}`)),
        h('div', { className: 'card-actions' }, item.challenge?.state !== 'ended' && h('button', {
          className: 'text-button', type: 'button', onClick: () => onEdit(item), 'aria-label': `Edit ${item.name}`,
        }, 'Edit'), h(CardMenu, { item, onAction }))));
  }

  function TemplateCard({ item, admin, onAdopt, onDelete }) {
    return h('article', { className: 'habit-card template-card' },
      h('div', { className: 'card-top' }, h(CategoryTile, { category: item.category }), h('span', {
        className: 'status status-active',
      }, item.type === 'challenge' ? `${item.suggestedDurationDays}-day challenge` : 'Habit')),
      h('p', { className: 'card-category' }, label(item.category)), h('h3', null, item.name),
      h('p', { className: 'card-description' }, item.description || '\u00a0'),
      h('div', { className: 'card-metadata' }, h('span', null, h('span', { className: 'meta-icon', 'aria-hidden': true }, '◷'), scheduleLabel(item.schedule)),
        item.suggestedReminderTime && h('span', null, item.suggestedReminderTime)),
      h('div', { className: 'card-footer' }, h('div', { className: 'tags' }, item.tags?.slice(0, 2).map(tag => h('span', { className: 'tag', key: tag }, `#${tag}`))),
        admin ? h('button', { className: 'text-button text-danger', type: 'button', onClick: () => onDelete(item) }, 'Delete')
          : h(Button, { text: 'Use template', secondary: true, onClick: () => onAdopt(item) })));
  }

  function Results({ state, empty, retry, children }) {
    if (state.loading) return h('div', { className: 'loading-grid', role: 'status', 'aria-label': 'Loading' }, [1, 2, 3].map(index => h('div', { key: index, className: 'skeleton' })));
    if (state.error) return h('div', { className: 'empty-state', role: 'alert' }, h('strong', null, 'Could not load this view'),
      h('p', null, state.error), h(Button, { text: 'Try again', onClick: retry, secondary: true }));
    if (state.value?.data?.length) return children;
    return h('div', { className: 'empty-state' }, h('span', { className: 'tile sage', 'aria-hidden': true }, '◇'),
      h('strong', null, empty.title), h('p', null, empty.message), empty.action && h(Button, empty.action));
  }

  function Pagination({ data, onPage }) {
    const pageCount = Math.ceil((data?.total || 0) / pageSize);
    if (pageCount <= 1) return null;
    return h('nav', { className: 'pagination', 'aria-label': 'Pagination' },
      h(Button, { text: 'Previous', secondary: true, disabled: data.page <= 1, onClick: () => onPage(data.page - 1) }),
      h('span', null, `Page ${data.page} of ${pageCount}`),
      h(Button, { text: 'Next', secondary: true, disabled: data.page >= pageCount, onClick: () => onPage(data.page + 1) }));
  }

  function App() {
    const [view, setView] = useState(readView);
    const [session, setSession] = useState(null);
    const [lastOrigin, setLastOrigin] = useState(defaultOrigin);
    const [modal, setModal] = useState(null);
    const [notice, setNotice] = useState(null);
    const [filters, setFilters] = useState(initialFilters);
    const [templateFilters, setTemplateFilters] = useState({ q: '', type: '', category: '', page: 1 });
    const [selectedDate, setSelectedDate] = useState('');
    const [revision, setRevision] = useState(0);
    const [clock, setClock] = useState(0);
    const demo = useMemo(makeDemo, []);
    const client = useMemo(() => session ? makeGateway(session.origin, session.token) : demo, [session, demo]);
    const admin = session?.user?.role === 'admin';
    const activeView = admin ? 'templates' : view;
    const today = useMemo(() => localDate(session?.user?.timezone || timezone), [session, clock]);
    const date = selectedDate && selectedDate <= today && selectedDate >= addDays(today, -7) ? selectedDate : today;
    const activeFilters = activeView === 'templates' ? templateFilters : filters;
    const habitSearch = useSearch(filters.q);
    const templateSearch = useSearch(templateFilters.q);
    const refresh = () => setRevision(current => current + 1);

    useEffect(() => {
      const change = () => setView(readView());
      window.addEventListener('hashchange', change);
      const timer = window.setInterval(() => setClock(value => value + 1), 60_000);
      return () => { window.removeEventListener('hashchange', change); window.clearInterval(timer); };
    }, []);

    const list = useData(signal => client.list({ ...filters, q: habitSearch, limit: pageSize }, signal),
      [client, filters.status, filters.category, filters.type, filters.tag, filters.sort, filters.page, habitSearch, revision], activeView === 'habits');
    const catalogQuery = useData(signal => client.categories(signal), [client, revision]);
    const tagQuery = useData(signal => client.tags(signal), [client, revision], !admin && activeView === 'habits');
    const templates = useData(signal => client.templates({ ...templateFilters, q: templateSearch, limit: pageSize }, signal),
      [client, templateFilters.category, templateFilters.type, templateFilters.page, templateSearch, revision], activeView === 'templates');
    const due = useData(signal => client.due(date, signal), [client, date, revision], activeView === 'due');
    const stats = useData(async signal => {
      const outcomes = await Promise.allSettled([
        client.list({ status: 'active', type: 'habit', limit: 1 }, signal),
        client.due(today, signal), client.list({ type: 'challenge', limit: 1 }, signal),
      ]);
      const data = outcomes.map(result => result.status === 'fulfilled' ? result.value : null);
      return { active: data[0]?.total, due: data[1]?.data?.length, challenges: data[2]?.total };
    }, [client, today, revision], activeView === 'habits');

    const visible = activeView === 'templates' ? templates : activeView === 'due' ? due : list;
    useEffect(() => {
      if (session && visible.status === 401) {
        setSession(null);
        setNotice({ text: 'Your session expired. Sign in again to see your workspace.', error: true });
      }
    }, [session, visible.status]);

    useEffect(() => {
      if (!notice || notice.error) return;
      const timer = window.setTimeout(() => setNotice(null), 4_500);
      return () => window.clearTimeout(timer);
    }, [notice]);

    useEffect(() => {
      if (!visible.value || activeView === 'due') return;
      const last = Math.max(1, Math.ceil(visible.value.total / pageSize));
      if (activeFilters.page > last) {
        const set = activeView === 'templates' ? setTemplateFilters : setFilters;
        set(current => ({ ...current, page: last }));
      }
    }, [activeView, activeFilters.page, visible.value]);

    const options = catalogQuery.value?.data || catalog;
    const change = (key, value) => (activeView === 'templates' ? setTemplateFilters : setFilters)(current => ({
      ...current, [key]: value, page: key === 'page' ? value : 1,
    }));
    const dismiss = () => setModal(null);
    const create = () => setModal({ type: 'editor', mode: 'create' });
    const edit = record => setModal({ type: 'editor', mode: 'edit', record });

    function done(text) {
      dismiss();
      refresh();
      setNotice({ text });
    }

    async function connect(value, email, password) {
      const origin = gatewayOrigin(value);
      const result = await makeGateway(origin).login({ email, password });
      if (!result.accessToken || !result.user) throw new Error('The gateway did not return a usable session.');
      setLastOrigin(origin);
      setSession({ origin, token: result.accessToken, user: result.user });
      setFilters(initialFilters);
      setTemplateFilters({ q: '', type: '', category: '', page: 1 });
      location.hash = result.user.role === 'admin' ? 'templates' : 'habits';
      done(`Signed in as ${result.user.name || email}.`);
    }

    async function account() {
      if (!session) { setModal({ type: 'signin' }); return; }
      setSession(null);
      location.hash = 'habits';
      try { await client.logout(); setNotice({ text: 'Signed out. You are back in demo mode.' }); }
      catch { setNotice({ text: 'Signed out here. The gateway could not confirm sign-out.', error: true }); }
    }

    async function save(body) {
      if (modal.mode === 'template') { await client.createTemplate(body); done('Template created.'); return; }
      if (modal.mode === 'adopt') { await client.adopt(modal.record.id, body); done('Template added to your habits.'); return; }
      await client.save(modal.record?.id, body);
      if (modal.mode === 'create') {
        location.hash = 'habits';
        setFilters(initialFilters);
      }
      done(modal.mode === 'edit' ? 'Habit updated.' : 'Habit created.');
    }

    async function runAction(action, item, body) {
      if (action === 'delete') await client.remove(item.id);
      else if (action === 'delete-template') await client.deleteTemplate(item.id);
      else await client.change(item.id, action, body);
      done({ pause: 'Habit paused.', resume: 'Habit resumed.', archive: 'Habit archived.', unarchive: 'Habit restored.', delete: 'Habit deleted.', 'delete-template': 'Template deleted.' }[action]);
    }

    function action(action, item) {
      if (['resume', 'unarchive'].includes(action)) {
        runAction(action, item).catch(failure => setNotice({ text: failure.message, error: true }));
      } else setModal({ type: 'confirm', action, item });
    }

    function tag(value) {
      setFilters(current => ({ ...current, tag: value, page: 1 }));
      location.hash = 'habits';
    }

    const commonCard = { onRead: item => setModal({ type: 'detail', item }), onEdit: edit, onAction: action, onTag: tag };
    const cards = h('div', { className: 'card-grid' }, visible.value?.data.map(item => activeView === 'templates'
      ? h(TemplateCard, { item, key: item.id, admin, onAdopt: record => setModal({ type: 'editor', mode: 'adopt', record }), onDelete: record => action('delete-template', record) })
      : h(HabitCard, { item, key: item.id, ...commonCard })));
    const empty = activeView === 'due' ? { title: 'Nothing due on this day', message: 'Choose another date to see its scheduled habits.' }
      : activeView === 'templates' ? { title: 'No templates found', message: 'Try a different category, type, or search.' }
        : { title: 'No habits found', message: 'Adjust your filters or create a habit to get started.', action: { text: 'New habit', icon: '+', onClick: create } };

    return h(React.Fragment, null,
      h('a', { href: '#main-content', className: 'skip-link', onClick: event => {
        event.preventDefault();
        document.getElementById('main-content').focus();
      } }, 'Skip to content'),
      h(Header, { view: activeView, session, admin, onAccount: account }),
      h('main', { id: 'main-content', className: 'workspace', tabIndex: -1 },
        activeView === 'habits' && h(React.Fragment, null, h(Hero, { today, onCreate: create }), h(Stats, { values: stats.value })),
        activeView === 'due' && h('section', { className: 'bare-heading' }, h('h1', null, 'Due habits'),
          h('p', null, 'See what’s scheduled on a day in your time zone.')),
        activeView === 'templates' && h('section', { className: 'bare-heading' }, h('div', null, h('h1', null, 'Templates'),
          h('p', null, admin ? 'Manage the routines available to everyone.' : 'Start with a ready-made routine or challenge.')),
          admin && h(Button, { text: 'New template', icon: '+', onClick: () => setModal({ type: 'editor', mode: 'template' }) })),
        h('section', { className: `library${activeView === 'habits' ? ' full-library' : ''}`, 'aria-labelledby': 'section-title' },
          h('div', { className: 'section-heading' }, h('h2', { id: 'section-title' }, activeView === 'habits' ? 'Habit library'
            : activeView === 'due' ? formatDate(date, { weekday: 'long', month: 'long', day: 'numeric' }) : 'Browse templates'),
            activeView === 'due' ? h('label', { className: 'date-filter' }, h('span', { className: 'visually-hidden' }, 'Due date'),
              h('input', { type: 'date', value: date, min: addDays(today, -7), max: today, onChange: event => setSelectedDate(event.target.value) }))
              : visible.value && h('span', { className: 'result-count' }, `${visible.value.total} ${activeView === 'templates' ? (visible.value.total === 1 ? 'template' : 'templates') : (visible.value.total === 1 ? 'habit' : 'habits')}`)),
          activeView === 'habits' && h('div', { className: 'status-filters', role: 'group', 'aria-label': 'Habit status' },
            statuses.map(([value, title]) => h('button', { key: value, type: 'button', 'aria-pressed': filters.status === value, onClick: () => change('status', value) }, title))),
          activeView !== 'due' && h(FilterBar, { templates: activeView === 'templates', options, tags: tagQuery.value?.data || [], filters: activeFilters, change }),
          h(Results, { state: visible, empty, retry: refresh }, cards),
          activeView !== 'due' && h(Pagination, { data: visible.value, onPage: value => change('page', value) }))),
      notice && h('div', { className: `toast${notice.error ? ' error-toast' : ''}`, role: notice.error ? 'alert' : 'status' },
        h('span', null, notice.text), h('button', { className: 'icon-button', onClick: () => setNotice(null), 'aria-label': 'Dismiss notification' }, '×')),
      modal?.type === 'signin' && h(SignIn, { defaultOrigin: lastOrigin, onConnect: connect, onDismiss: dismiss }),
      modal?.type === 'editor' && h(Editor, { key: `${modal.mode}:${modal.record?.id || ''}`, mode: modal.mode, record: modal.record,
        categories: options, today, onSave: save, onDismiss: dismiss }),
      modal?.type === 'confirm' && h(Confirmation, { item: modal.item, action: modal.action, today, onDismiss: dismiss,
        onConfirm: body => runAction(modal.action, modal.item, body) }),
      modal?.type === 'detail' && h(Details, { item: modal.item, client, onDismiss: dismiss, onEdit: edit }));
  }

  function Details({ item, client, onDismiss, onEdit }) {
    const state = useData(signal => client.get(item.id, signal), [item.id, client]);
    if (state.value) return h(HabitDetails, { item: state.value, onDismiss, onEdit: () => onEdit(state.value) });
    return h(Dialog, { title: item.name, onDismiss }, h('div', { className: 'dialog-form', role: state.error ? 'alert' : 'status' }, state.error || 'Loading habit…'));
  }

  ReactDOM.createRoot(document.getElementById('root')).render(h(App));
}());
