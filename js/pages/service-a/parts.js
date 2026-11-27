// service-a (Ahmed): the cards, filters, paging, messages and dialog handling shared by his three pages
// (My habits, Due habits, Templates), taken from his standalone app (app.js).
import { h, Fragment, useEffect, useMemo, useState } from '../../lib/react.js';
import { Link } from '../../lib/router.js';
import { api } from '../../lib/api.js';
import { PAGE_SIZE, explain, formatDate, label, scheduleLabel, symbols } from './habit-utils.js';
import { Confirmation, Dialog, Editor, HabitDetails, Select } from './forms.js';

const choice = (value, text) => ({ value, text });

// Loads data and ignores answers that arrive after the inputs changed (Ahmed's useData).
export function useData(load, dependencies, enabled = true) {
  const key = useMemo(() => ({}), [...dependencies, enabled]);
  const [state, setState] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    Promise.resolve().then(load).then((value) => {
      if (alive) setState({ key, loading: false, error: '', value });
    }).catch((failure) => {
      if (alive) setState({ key, loading: false, error: explain(failure), value: null });
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state?.key === key ? state : { loading: enabled, error: '', value: null };
}

// Waits until typing stops before searching.
export function useSearch(value) {
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(value.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [value]);
  return search;
}

export function Button({ text, onClick, secondary, icon, ...props }) {
  return h('button', { type: 'button', className: `button ${secondary ? 'secondary' : 'primary'}`, onClick, ...props },
    icon && h('span', { className: 'button-icon', 'aria-hidden': true }, icon), text);
}

// The three habit views as tabs (only "Habits" is in the top bar, to keep it short).
const TABS = [['/habits', 'My habits'], ['/habits/due', 'Due habits'], ['/templates', 'Templates']];
export function HabitTabs({ current }) {
  return h('nav', { className: 'sub-nav', 'aria-label': 'Habit pages' },
    TABS.map(([to, text]) => h(Link, { key: to, to, 'aria-current': current === to ? 'page' : undefined }, text)));
}

export function FilterBar({ filters, change, options, tags, templates }) {
  return h('div', { className: 'filters' },
    h('label', { className: 'search-field' }, h('span', { className: 'search-icon', 'aria-hidden': true }),
      h('input', { type: 'search', placeholder: templates ? 'Search templates…' : 'Search habits…',
        'aria-label': templates ? 'Search templates' : 'Search habits', maxLength: 60, value: filters.q, onChange: (event) => change('q', event.target.value) })),
    h(Select, { 'aria-label': 'Category', value: filters.category, onChange: (event) => change('category', event.target.value),
      options: [choice('', 'All categories'), ...options.map((item) => choice(item.id, item.label))] }),
    h(Select, { 'aria-label': 'Type', value: filters.type, onChange: (event) => change('type', event.target.value),
      options: [choice('', 'All types'), choice('habit', 'Habits'), choice('challenge', 'Challenges')] }),
    !templates && h(Select, { 'aria-label': 'Tag', value: filters.tag, onChange: (event) => change('tag', event.target.value),
      options: [choice('', 'Any tag'), ...tags.map(({ tag }) => choice(tag, tag)),
        ...(filters.tag && !tags.some((entry) => entry.tag === filters.tag) ? [choice(filters.tag, filters.tag)] : [])] }),
    !templates && h(Select, { 'aria-label': 'Sort', value: filters.sort, onChange: (event) => change('sort', event.target.value),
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
      onClick: (event) => { event.currentTarget.closest('details').open = false; onAction(action, item); },
    }, text))));
}

export function HabitCard({ item, onRead, onEdit, onAction, onTag }) {
  const status = item.status === 'active' && item.challenge ? item.challenge.state : item.status;
  return h('article', { className: 'habit-card' },
    h('div', { className: 'card-top' }, h(CategoryTile, { category: item.category }),
      h('span', { className: `status status-${status}` }, h('i'), label(status))),
    h('p', { className: 'card-category' }, label(item.category), item.type === 'challenge' && ' · Challenge'),
    h('h3', null, h('button', { className: 'card-title', type: 'button', onClick: () => onRead(item) }, item.name)),
    h('p', { className: 'card-description' }, item.description || ' '),
    h('div', { className: 'card-metadata' }, h('span', null, h('span', { className: 'meta-icon', 'aria-hidden': true }, '◷'), scheduleLabel(item.schedule)),
      item.challenge ? h('span', null, `Ends ${formatDate(item.challenge.deadline)}`)
        : item.pausedUntil ? h('span', null, `Resumes ${formatDate(item.pausedUntil)}`)
          : item.reminderTime ? h('span', null, item.reminderTime) : null),
    h('div', { className: 'card-footer' }, h('div', { className: 'tags', 'aria-label': 'Tags' },
      item.tags?.slice(0, 2).map((tag) => h('button', { className: 'tag', key: tag, onClick: () => onTag(tag), type: 'button' }, `#${tag}`)),
      item.tags?.length > 2 && h('span', { className: 'extra-tags', title: item.tags.slice(2).join(', ') }, `+${item.tags.length - 2}`)),
      h('div', { className: 'card-actions' }, item.challenge?.state !== 'ended' && h('button', {
        className: 'text-button', type: 'button', onClick: () => onEdit(item), 'aria-label': `Edit ${item.name}`,
      }, 'Edit'), h(CardMenu, { item, onAction }))));
}

export function TemplateCard({ item, admin, onAdopt, onDelete }) {
  return h('article', { className: 'habit-card template-card' },
    h('div', { className: 'card-top' }, h(CategoryTile, { category: item.category }), h('span', {
      className: 'status status-active',
    }, item.type === 'challenge' ? `${item.suggestedDurationDays}-day challenge` : 'Habit')),
    h('p', { className: 'card-category' }, label(item.category)), h('h3', null, item.name),
    h('p', { className: 'card-description' }, item.description || ' '),
    h('div', { className: 'card-metadata' }, h('span', null, h('span', { className: 'meta-icon', 'aria-hidden': true }, '◷'), scheduleLabel(item.schedule)),
      item.suggestedReminderTime && h('span', null, item.suggestedReminderTime)),
    h('div', { className: 'card-footer' }, h('div', { className: 'tags' }, item.tags?.slice(0, 2).map((tag) => h('span', { className: 'tag', key: tag }, `#${tag}`))),
      admin ? h('button', { className: 'text-button text-danger', type: 'button', onClick: () => onDelete(item) }, 'Delete')
        : h(Button, { text: 'Use template', secondary: true, onClick: () => onAdopt(item) })));
}

export function Results({ state, empty, retry, children }) {
  if (state.loading) return h('div', { className: 'loading-grid', role: 'status', 'aria-label': 'Loading' }, [1, 2, 3].map((index) => h('div', { key: index, className: 'skeleton' })));
  if (state.error) return h('div', { className: 'empty-state', role: 'alert' }, h('strong', null, 'Could not load this view'),
    h('p', null, state.error), h(Button, { text: 'Try again', onClick: retry, secondary: true }));
  if (state.value?.data?.length) return children;
  return h('div', { className: 'empty-state' }, h('span', { className: 'tile sage', 'aria-hidden': true }, '◇'),
    h('strong', null, empty.title), h('p', null, empty.message), empty.action && h(Button, empty.action));
}

export function Pagination({ data, onPage }) {
  const pageCount = Math.ceil((data?.total || 0) / PAGE_SIZE);
  if (pageCount <= 1) return null;
  return h('nav', { className: 'pagination', 'aria-label': 'Pagination' },
    h(Button, { text: 'Previous', secondary: true, disabled: data.page <= 1, onClick: () => onPage(data.page - 1) }),
    h('span', null, `Page ${data.page} of ${pageCount}`),
    h(Button, { text: 'Next', secondary: true, disabled: data.page >= pageCount, onClick: () => onPage(data.page + 1) }));
}

// The short message at the bottom of the screen ("Habit created."). Errors stay until closed.
export function useNotice() {
  const [notice, setNotice] = useState(null);
  useEffect(() => {
    if (!notice || notice.error) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const node = notice && h('div', { className: `toast${notice.error ? ' error-toast' : ''}`, role: notice.error ? 'alert' : 'status' },
    h('span', null, notice.text), h('button', { className: 'icon-button', type: 'button', onClick: () => setNotice(null), 'aria-label': 'Dismiss notification' }, '×'));
  return [node, setNotice];
}

function Details({ item, onDismiss, onEdit }) {
  const state = useData(() => api.habit(item.id), [item.id]);
  if (state.value) return h(HabitDetails, { item: state.value, onDismiss, onEdit: () => onEdit(state.value) });
  return h(Dialog, { title: item.name, onDismiss }, h('div', { className: 'dialog-form', role: state.error ? 'alert' : 'status' }, state.error || 'Loading habit…'));
}

// Everything a habit card can open: details, the editor, the pause / archive / delete confirmation.
// onChanged runs after a successful change so the page reloads its lists.
export function useHabitDialogs({ today, categories, onChanged, onCreated }) {
  const [modal, setModal] = useState(null);
  const [noticeNode, setNotice] = useNotice();
  const dismiss = () => setModal(null);
  const done = (text) => { dismiss(); onChanged(); setNotice({ text }); };

  async function save(body) {
    if (modal.mode === 'template') { await api.createTemplate(body); done('Template created.'); return; }
    if (modal.mode === 'adopt') { await api.adoptTemplate(modal.record.id, body); done('Template added to your habits.'); return; }
    if (modal.record?.id) await api.updateHabit(modal.record.id, body);
    else await api.createHabit(body);
    if (modal.mode === 'create' && onCreated) onCreated();
    done(modal.mode === 'edit' ? 'Habit updated.' : 'Habit created.');
  }

  async function runAction(action, item, body) {
    if (action === 'delete') await api.deleteHabit(item.id);
    else if (action === 'delete-template') await api.deleteTemplate(item.id);
    else await api.habitAction(item.id, action, body);
    done({ pause: 'Habit paused.', resume: 'Habit resumed.', archive: 'Habit archived.', unarchive: 'Habit restored.', delete: 'Habit deleted.', 'delete-template': 'Template deleted.' }[action]);
  }

  const edit = (record) => setModal({ type: 'editor', mode: 'edit', record });
  const open = {
    create: () => setModal({ type: 'editor', mode: 'create' }),
    createTemplate: () => setModal({ type: 'editor', mode: 'template' }),
    adopt: (record) => setModal({ type: 'editor', mode: 'adopt', record }),
    edit,
    read: (item) => setModal({ type: 'detail', item }),
    action: (action, item) => {
      if (['resume', 'unarchive'].includes(action)) runAction(action, item).catch((failure) => setNotice({ text: explain(failure), error: true }));
      else setModal({ type: 'confirm', action, item });
    },
  };

  const node = h(Fragment, null,
    noticeNode,
    modal?.type === 'editor' && h(Editor, { key: `${modal.mode}:${modal.record?.id || ''}`, mode: modal.mode, record: modal.record,
      categories, today, onSave: save, onDismiss: dismiss }),
    modal?.type === 'confirm' && h(Confirmation, { item: modal.item, action: modal.action, today, onDismiss: dismiss,
      onConfirm: (body) => runAction(modal.action, modal.item, body) }),
    modal?.type === 'detail' && h(Details, { item: modal.item, onDismiss: dismiss, onEdit: edit }));
  return [node, open];
}
