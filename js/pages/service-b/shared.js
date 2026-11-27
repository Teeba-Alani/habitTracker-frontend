// service-b (Teeba): pieces used by more than one streaks page: the missed-day note dialog, habit names,
// the remembered "Not now" answers, a small toast and "today" in the user's time zone.
import { h, useState, useEffect, useRef, useMemo, useCallback } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { session } from '../../lib/session.js';
import { useApi, ErrorMessage, Field } from '../../components/ui.js';
import { shortDate } from '../../lib/format.js';
import { FALLBACK_REASONS, noteProblems, pendingKey, todayIn } from './logic.js';

// "Today" for the signed-in user, recomputed when the tab comes back (a tab left open overnight).
export function useToday() {
  const zone = () => (session.user && session.user.timezone) || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [today, setToday] = useState(() => todayIn(zone()));
  useEffect(() => {
    const update = () => setToday(todayIn(zone()));
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return today;
}

// Calls `reload` when the user comes back to the tab, so ticks made on another device show up.
export function useRefetchOnFocus(reload) {
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') reload(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);
}

// Habit names and categories come from habits-service (streaks and notes only carry habitId).
export function useHabitIndex() {
  const habits = useApi(() => api.habits(), []);
  return useMemo(() => {
    const map = new Map();
    for (const x of (habits.data && habits.data.data) || []) map.set(x.id, x);
    return { map, list: [...map.values()], name: (id) => (map.get(id) || {}).name || 'Habit', category: (id) => (map.get(id) || {}).category };
  }, [habits.data]);
}

export function useReasons() {
  const r = useApi(() => api.missedReasons(), []);
  return (r.data && r.data.data && r.data.data.length) ? r.data.data : FALLBACK_REASONS;
}

// "Not now" answers, kept in this browser. Storage can be blocked, so every access is wrapped.
const DISMISSED_KEY = 'habitTracker.streaks.notNow';
const readDismissed = () => {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(DISMISSED_KEY) || '[]'));
  } catch {
    return new Set();
  }
};
export function useDismissed() {
  const [set, setSet] = useState(readDismissed);
  const dismiss = useCallback((p) => {
    setSet((old) => {
      const next = new Set(old).add(pendingKey(p));
      try {
        window.localStorage.setItem(DISMISSED_KEY, JSON.stringify([...next].slice(-100)));
      } catch {
        // storage blocked: remembered for this visit only
      }
      return next;
    });
  }, []);
  return { isDismissed: (p) => set.has(pendingKey(p)), dismiss };
}

// A message in the corner that goes away by itself (Ahmed's .toast style).
export function useToast() {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  const show = useCallback((text, error = false) => setToast({ text, error, id: Date.now() }), []);
  const node = toast
    ? h('div', { className: `toast ${toast.error ? 'error-toast' : ''}`, role: toast.error ? 'alert' : 'status' },
      h('span', null, toast.text),
      h('button', { type: 'button', className: 'icon-button', 'aria-label': 'Dismiss', onClick: () => setToast(null) }, '×'))
    : null;
  return [node, show];
}

// The missed-day form: one of the 5 reasons, plus free text (required for "Other").
//   create: { habitId, name, date, streakLost? }      edit: { note } (an existing MissedNote)
export function NoteDialog({ target, reasons, onSaved, onClose }) {
  const ref = useRef(null);
  const editing = Boolean(target.note);
  const [form, setForm] = useState({
    reasonCode: editing ? target.note.reasonCode : reasons[0].id,
    note: editing ? target.note.note || '' : '',
  });
  const [state, setState] = useState({ busy: false, error: null, problem: null });

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open && d.showModal) d.showModal();
    const cancel = (e) => { e.preventDefault(); onClose(); };
    d && d.addEventListener('cancel', cancel);
    return () => d && d.removeEventListener('cancel', cancel);
  }, [onClose]);

  const submit = async (event) => {
    event.preventDefault();
    const problem = noteProblems(form);
    if (problem) return setState({ busy: false, error: null, problem });
    setState({ busy: true, error: null, problem: null });
    const text = form.note.trim();
    try {
      const saved = editing
        ? await api.updateMissedNote(target.note.id, { reasonCode: form.reasonCode, note: text || null })
        : await api.createMissedNote({ habitId: target.habitId, date: target.date, reasonCode: form.reasonCode, ...(text ? { note: text } : {}) });
      onSaved(saved);
    } catch (error) {
      setState({ busy: false, error, problem: null });
    }
  };

  const date = editing ? target.note.date : target.date;
  const other = form.reasonCode === 'other';
  return h('dialog', { ref, className: 'note-dialog', 'aria-labelledby': 'note-title' },
    h('div', { className: 'dialog-header' },
      h('h2', { id: 'note-title' }, editing ? 'Edit your note' : 'What got in the way?'),
      h('button', { type: 'button', className: 'icon-button', 'aria-label': 'Close', onClick: onClose }, '×')),
    h('form', { className: 'dialog-form', onSubmit: submit, noValidate: true },
      h('p', { className: 'muted' },
        h('span', { className: 'subject' }, target.name), ` · ${shortDate(date)}`,
        target.streakLost ? ` · a ${target.streakLost}-day streak ended` : ''),
      h(ErrorMessage, { error: state.error }),
      h('fieldset', { className: 'reason-options' },
        h('legend', { className: 'field-label' }, 'Reason'),
        reasons.map((r) =>
          h('label', { key: r.id, className: `reason-option ${form.reasonCode === r.id ? 'selected' : ''}` },
            h('input', { type: 'radio', name: 'reason', value: r.id, checked: form.reasonCode === r.id, onChange: () => setForm({ ...form, reasonCode: r.id }) }),
            r.label))),
      h(Field, { label: other ? 'Your reason' : 'Note (optional)', hint: `${form.note.trim().length} / 500` },
        h('textarea', {
          rows: 3, maxLength: 500, value: form.note, required: other, 'aria-invalid': state.problem ? 'true' : undefined,
          placeholder: other ? 'Tell us what happened' : 'Anything you want to remember about this day',
          onChange: (e) => setForm({ ...form, note: e.target.value }),
        })),
      state.problem ? h('p', { className: 'form-error', role: 'alert' }, state.problem) : null,
      h('div', { className: 'dialog-actions' },
        h('button', { type: 'button', className: 'button secondary', onClick: onClose }, editing ? 'Cancel' : 'Not now'),
        h('button', { type: 'submit', className: 'button primary', disabled: state.busy }, state.busy ? 'Saving…' : 'Save note'))));
}
