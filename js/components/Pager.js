// Previous / next for paged lists ({ data, page, limit, total }, contract 3.6), styled like Ahmed's pagination.
import { h } from '../lib/react.js';

export function Pager({ page, limit, total, onPage }) {
  if (!total) return null;
  const pages = Math.max(1, Math.ceil(total / limit));
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  return h('nav', { className: 'pagination', 'aria-label': 'Pagination' },
    h('span', { className: 'count' }, `${from}–${to} of ${total}`),
    h('button', { type: 'button', className: 'button secondary', disabled: page <= 1, onClick: () => onPage(page - 1) }, 'Previous'),
    h('span', null, `Page ${page} of ${pages}`),
    h('button', { type: 'button', className: 'button secondary', disabled: page >= pages, onClick: () => onPage(page + 1) }, 'Next'));
}
