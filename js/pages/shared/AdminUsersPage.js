// Shared part (built by Adam): Admin account management (shared-service, contract 5.1): search, filter, deactivate and reactivate accounts.
// No habit data is ever shown here (admins do not see users' private data, contract 7).
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { session } from '../../lib/session.js';
import { useApi, PageHeader, Panel, Loading, ErrorMessage, Empty, Notice, InlineField, StatusBadge } from '../../components/ui.js';
import { Pager } from '../../components/Pager.js';

const LIMIT = 20;
const joined = (iso) => new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });

export function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ q: '', isActive: '', sort: '-createdAt', page: 1 });
  const [action, setAction] = useState({ busy: null, error: null, message: null });
  const users = useApi(
    () => api.adminUsers({ q: query.q || undefined, isActive: query.isActive || undefined, sort: query.sort, page: query.page, limit: LIMIT }),
    [query.q, query.isActive, query.sort, query.page],
  );
  const me = session.user;
  const change = (patch) => setQuery({ ...query, page: 1, ...patch });

  const toggle = async (user) => {
    const turnOff = user.isActive;
    if (turnOff && !window.confirm(`Deactivate ${user.name} (${user.email})? They are signed out and cannot sign in until reactivated.`)) return;
    setAction({ busy: user.id, error: null, message: null });
    try {
      await api.setUserActive(user.id, !turnOff);
      setAction({ busy: null, error: null, message: `${user.name} was ${turnOff ? 'deactivated' : 'reactivated'}.` });
      users.reload();
    } catch (error) {
      setAction({ busy: null, error, message: null });
    }
  };

  const filters = h('form', { className: 'toolbar', role: 'search', onSubmit: (e) => { e.preventDefault(); change({ q: search.trim() }); } },
    h('label', { className: 'search-field' },
      h('span', { className: 'search-icon', 'aria-hidden': 'true' }),
      h('input', { type: 'search', value: search, onChange: (e) => setSearch(e.target.value), placeholder: 'Search name or email…', 'aria-label': 'Search accounts', maxLength: 100 })),
    h('button', { type: 'submit', className: 'button secondary' }, 'Search'),
    h(InlineField, { label: 'Status' },
      h('select', { value: query.isActive, onChange: (e) => change({ isActive: e.target.value }) },
        h('option', { value: '' }, 'All accounts'),
        h('option', { value: 'true' }, 'Active'),
        h('option', { value: 'false' }, 'Deactivated'))),
    h(InlineField, { label: 'Sort' },
      h('select', { value: query.sort, onChange: (e) => change({ sort: e.target.value }) },
        h('option', { value: '-createdAt' }, 'Newest first'),
        h('option', { value: 'createdAt' }, 'Oldest first'),
        h('option', { value: 'email' }, 'Email A–Z'))));

  let body;
  if (users.loading && !users.data) body = h(Loading, { count: 1, short: true });
  else if (users.error) body = h(ErrorMessage, { error: users.error, onRetry: users.reload });
  else if (!users.data.data.length) body = h(Empty, { title: 'No accounts found' }, 'Try another search or filter.');
  else {
    const { data, page, limit, total } = users.data;
    body = h('div', null,
      h('div', { className: 'table-wrap' },
        h('table', { className: 'table' },
          h('thead', null, h('tr', null, ['Name', 'Email', 'Role', 'Time zone', 'Joined', 'Status', ''].map((t, i) => h('th', { key: i, scope: 'col' }, t)))),
          h('tbody', null,
            data.map((u) =>
              h('tr', { key: u.id },
                h('td', null, h('strong', null, u.name)),
                h('td', null, u.email),
                h('td', null, u.role === 'admin' ? h('span', { className: 'tag' }, 'Admin') : 'User'),
                h('td', null, u.timezone),
                h('td', { className: 'nowrap' }, joined(u.createdAt)),
                h('td', null, u.isActive ? h(StatusBadge, { tone: 'active' }, 'Active') : h(StatusBadge, { tone: 'off' }, 'Deactivated')),
                h('td', { className: 'cell-actions' },
                  u.id === me.id
                    ? h('span', { className: 'muted' }, 'You')
                    : h('button', {
                      type: 'button',
                      className: u.isActive ? 'text-button text-danger' : 'text-button',
                      disabled: action.busy === u.id,
                      onClick: () => toggle(u),
                    }, action.busy === u.id ? 'Saving…' : u.isActive ? 'Deactivate' : 'Reactivate'))))))),
      h(Pager, { page, limit, total, onPage: (p) => setQuery({ ...query, page: p }) }));
  }

  return h('div', null,
    h(PageHeader, { title: 'Users', subtitle: 'Accounts on the platform. Habit data is never shown here.' }),
    action.message ? h(Notice, { onClose: () => setAction({ ...action, message: null }) }, action.message) : null,
    h(ErrorMessage, { error: action.error }),
    h(Panel, null, filters, body));
}
