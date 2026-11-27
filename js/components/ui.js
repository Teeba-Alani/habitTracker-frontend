// Small reusable pieces, in the team's class names (css/base.css + css/style.css). User text is always
// passed as React children, so React shows it as plain text (never as HTML): a note like "<script>" stays
// harmless (report ST-10).
import { h, useState, useEffect, useCallback } from '../lib/react.js';

// Loads data from the API and gives { data, error, loading, reload }. Pass the values the call depends on.
export function useApi(load, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    load()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

// Page title for pages without the hero (same as Ahmed's "bare-heading").
export const PageHeader = ({ title, subtitle, actions }) =>
  h('div', { className: 'bare-heading' },
    h('div', null, h('h1', { id: 'page-title' }, title), subtitle ? h('p', null, subtitle) : null),
    actions ? h('div', { className: 'page-actions' }, actions) : null);

export const SectionHeading = ({ title, children }) =>
  h('div', { className: 'section-heading' }, h('h2', null, title), children || null);

export const Panel = ({ title, className = '', children, footer }) =>
  h('section', { className: `panel ${className}` },
    title ? h('h2', { className: 'panel-title' }, title) : null,
    children,
    footer ? h('div', { className: 'panel-footer' }, footer) : null);

export const Loading = ({ count = 3, short = false }) =>
  h('div', { className: 'loading-grid', role: 'status', 'aria-label': 'Loading' },
    Array.from({ length: count }, (_, i) => h('div', { key: i, className: `skeleton ${short ? 'short' : ''}` })));

// Shows the API's message (never a stack trace), the field problems, and the request ID for support.
export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return h('div', { className: 'form-error', role: 'alert' },
    h('strong', null, error.status === 503 || error.status === 0 ? 'Not available right now' : 'Something went wrong'),
    h('span', null, error.message),
    error.details && error.details.length
      ? h('ul', null, error.details.map((d) => h('li', { key: d.field }, `${d.field} — ${d.issue}`)))
      : null,
    onRetry || error.requestId
      ? h('div', { className: 'error-actions' },
        onRetry ? h('button', { type: 'button', className: 'text-button', onClick: onRetry }, 'Try again') : null,
        error.requestId ? h('small', { className: 'muted' }, `Request ID: ${error.requestId}`) : null)
      : null);
}

// kind: success | warn | error
export const Notice = ({ kind = 'success', children, onClose }) =>
  h('div', { className: `notice ${kind === 'success' ? '' : kind}`, role: kind === 'error' ? 'alert' : 'status' },
    h('span', null, children),
    onClose ? h('button', { type: 'button', className: 'icon-button', onClick: onClose, 'aria-label': 'Dismiss' }, '×') : null);

export const Empty = ({ icon = '◇', title, children }) =>
  h('div', { className: 'empty-state' },
    h('span', { className: 'tile sage', 'aria-hidden': 'true' }, icon),
    h('strong', null, title),
    children ? h('p', null, children) : null);

// value from 0 to 1. tone: '' | good | warn
export const Progress = ({ value, label, tone = '' }) => {
  const pct = Math.max(0, Math.min(1, value || 0)) * 100;
  return h('div', { className: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(pct), 'aria-label': label },
    h('div', { className: `progress-bar ${tone}`, style: { width: `${pct}%` } }));
};

// The pill buttons used for filters (Ahmed's .status-filters).
export const Segmented = ({ options, value, onChange, label }) =>
  h('div', { className: 'status-filters', role: 'group', 'aria-label': label },
    options.map((o) =>
      h('button', { key: o.value, type: 'button', 'aria-pressed': o.value === value, onClick: () => onChange(o.value) }, o.label)));

// A labelled form field, in the team's .field / .field-label / .field-hint style.
export const Field = ({ label, hint, children }) =>
  h('label', { className: 'field' },
    h('span', { className: 'field-label' }, label),
    children,
    hint ? h('span', { className: 'field-hint' }, hint) : null);

// "Category [select]" inside a toolbar.
export const InlineField = ({ label, children }) =>
  h('label', { className: 'inline-field' }, label, children);

export const StatusBadge = ({ tone = 'active', children }) =>
  h('span', { className: `status status-${tone}` }, h('i'), children);
