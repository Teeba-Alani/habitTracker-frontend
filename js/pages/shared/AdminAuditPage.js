// Shared part (built by Adam): Audit log (shared-service, contract 5.1): security events such as failed logins, lockouts and refused
// requests. It never contains passwords, tokens or secrets.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { useApi, PageHeader, Panel, Loading, ErrorMessage, Empty, InlineField, StatusBadge } from '../../components/ui.js';
import { Pager } from '../../components/Pager.js';

const LIMIT = 25;
const ACTIONS = [
  ['', 'All actions'],
  ['login_failed', 'Failed login'],
  ['login_locked', 'Login locked'],
  ['account_disabled', 'Disabled account used'],
  ['forbidden', 'Forbidden (403)'],
  ['rate_limited', 'Too many requests'],
  ['user_deactivated', 'User deactivated'],
  ['user_activated', 'User reactivated'],
];
const LABELS = Object.fromEntries(ACTIONS);
const when = (iso) => new Date(iso).toLocaleString('en', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const short = (id) => (id ? `${id.slice(0, 8)}…` : '—');

export function AdminAuditPage() {
  const [query, setQuery] = useState({ action: '', statusCode: '', from: '', to: '', sort: '-createdAt', page: 1 });
  const logs = useApi(() => api.auditLogs({ ...query, limit: LIMIT }), [query.action, query.statusCode, query.from, query.to, query.sort, query.page]);
  const change = (patch) => setQuery({ ...query, page: 1, ...patch });

  const filters = h('div', { className: 'toolbar' },
    h(InlineField, { label: 'Action' },
      h('select', { value: query.action, onChange: (e) => change({ action: e.target.value }) },
        ACTIONS.map(([value, label]) => h('option', { key: value, value }, label)))),
    h(InlineField, { label: 'Status' },
      h('select', { value: query.statusCode, onChange: (e) => change({ statusCode: e.target.value }) },
        h('option', { value: '' }, 'All codes'),
        ['401', '403', '409', '429'].map((c) => h('option', { key: c, value: c }, c)))),
    h(InlineField, { label: 'From' }, h('input', { type: 'date', value: query.from, onChange: (e) => change({ from: e.target.value }) })),
    h(InlineField, { label: 'To' }, h('input', { type: 'date', value: query.to, onChange: (e) => change({ to: e.target.value }) })),
    h(InlineField, { label: 'Order' },
      h('select', { value: query.sort, onChange: (e) => change({ sort: e.target.value }) },
        h('option', { value: '-createdAt' }, 'Newest first'),
        h('option', { value: 'createdAt' }, 'Oldest first'))));

  let body;
  if (logs.loading && !logs.data) body = h(Loading, { count: 1, short: true });
  else if (logs.error) body = h(ErrorMessage, { error: logs.error, onRetry: logs.reload });
  else if (!logs.data.data.length) body = h(Empty, { title: 'No events found' }, 'Nothing matches these filters.');
  else {
    const { data, page, limit, total } = logs.data;
    body = h('div', null,
      h('div', { className: 'table-wrap' },
        h('table', { className: 'table' },
          h('thead', null, h('tr', null, ['Time', 'Action', 'Status', 'Address', 'User ID', 'IP', 'Request ID'].map((t) => h('th', { key: t, scope: 'col' }, t)))),
          h('tbody', null,
            data.map((e) =>
              h('tr', { key: e.id },
                h('td', { className: 'nowrap' }, when(e.createdAt)),
                h('td', null, LABELS[e.action] || e.action),
                h('td', null, e.statusCode ? h(StatusBadge, { tone: e.statusCode >= 400 ? 'off' : 'active' }, e.statusCode) : '—'),
                h('td', { className: 'mono' }, e.target || '—'),
                h('td', { className: 'mono', title: e.actorUserId || '' }, short(e.actorUserId)),
                h('td', { className: 'mono' }, e.ip || '—'),
                h('td', { className: 'mono', title: e.requestId || '' }, short(e.requestId))))))),
      h(Pager, { page, limit, total, onPage: (p) => setQuery({ ...query, page: p }) }));
  }

  return h('div', null,
    h(PageHeader, { title: 'Audit log', subtitle: 'Security events. Passwords, tokens and secrets are never recorded.' }),
    h(Panel, null, filters, body));
}
