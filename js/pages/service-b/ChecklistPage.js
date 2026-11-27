// service-b (Teeba): Today = the daily checklist (contract 5.3 functions 1 and 2). Tick a habit off or undo it,
// for today or one of the 7 days before. The tick is optimistic: it shows at once and rolls back on an error.
// When a streak broke recently, a small prompt asks what got in the way (missed-day note).
import { h, useState, useEffect, useCallback } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { Link } from '../../lib/router.js';
import { plural, percent, shortDate } from '../../lib/format.js';
import { useApi, SectionHeading, Loading, ErrorMessage, Empty, Progress, StatusBadge } from '../../components/ui.js';
import { Hero, StatTile } from '../../components/brand.js';
import { checkInDays, inWindow, itemSummary, toggledItem, mergeCheckinResult, summarize, symbolFor, streakLabel } from './logic.js';
import { useToday, useRefetchOnFocus, useReasons, useDismissed, useToast, NoteDialog } from './shared.js';

function DayPicker({ days, value, onChange }) {
  return h('div', { className: 'day-strip', role: 'group', 'aria-label': 'Choose a day' },
    days.map((d) =>
      h('button', { key: d.date, type: 'button', 'aria-pressed': d.date === value, onClick: () => onChange(d.date) }, d.label)));
}

function CheckCard({ item, busy, onToggle }) {
  const label = item.done ? `Undo ${item.name}` : `Mark ${item.name} as done`;
  return h('article', { className: `habit-card check-card ${item.done ? 'is-done' : ''}` },
    h('div', { className: 'card-top' },
      h('span', { className: `tile category-${item.category || 'other'}`, 'aria-hidden': 'true' }, symbolFor(item.category)),
      item.type === 'challenge'
        ? h(StatusBadge, { tone: 'upcoming' }, 'Challenge')
        : item.currentStreak ? h('span', { className: 'streak-chip', title: 'Current streak' }, `✦ ${streakLabel(item.currentStreak)}`) : null),
    h('p', { className: 'card-category' }, item.category ? item.category[0].toUpperCase() + item.category.slice(1) : 'Habit'),
    h('h3', null, item.name),
    h('p', { className: 'card-description' }, itemSummary(item)),
    item.weekProgress ? h(Progress, { value: item.weekProgress.done / item.weekProgress.target, label: `${item.name}: weekly target` }) : null,
    item.challenge ? h(Progress, { value: item.challenge.completionRate, label: `${item.name}: ${percent(item.challenge.completionRate)} so far`, tone: item.challenge.completionRate >= 0.8 ? 'good' : 'warn' }) : null,
    h('div', { className: 'card-footer' },
      h('span', { className: 'card-metadata' }, item.done ? 'Done ✓' : 'Not done yet'),
      h('button', {
        type: 'button', className: `check-button ${item.done ? 'checked' : ''}`, role: 'switch', 'aria-checked': item.done,
        'aria-label': label, title: label, disabled: busy, onClick: () => onToggle(item),
      }, h('span', { 'aria-hidden': 'true' }, item.done ? '✓' : ''), item.done ? 'Done' : 'Check in')));
}

function PendingPrompt({ items, onAnswer, onDismiss }) {
  if (!items.length) return null;
  const p = items[0];
  return h('div', { className: 'pending-prompt', role: 'status' },
    h('span', { className: 'tile rose', 'aria-hidden': 'true' }, '✎'),
    h('div', { className: 'pending-copy' },
      h('strong', null, `Your ${plural(p.streakLost, 'day')} streak on ${p.name} ended`),
      h('span', null, `Missed on ${shortDate(p.date)}. A short note helps you spot what gets in the way.`,
        items.length > 1 ? ` (${items.length - 1} more)` : '')),
    h('div', { className: 'button-row' },
      h('button', { type: 'button', className: 'button primary small', onClick: () => onAnswer(p) }, 'Add a note'),
      h('button', { type: 'button', className: 'button secondary small', onClick: () => onDismiss(p) }, 'Not now')));
}

export function ChecklistPage() {
  const today = useToday();
  const [date, setDate] = useState(today);
  const day = inWindow(date, today) ? date : today;
  useEffect(() => { if (!inWindow(date, today)) setDate(today); }, [date, today]);

  const loaded = useApi(() => api.checklist(day), [day]);
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(new Set());
  useEffect(() => { if (loaded.data) setItems(loaded.data.items); }, [loaded.data]);
  useRefetchOnFocus(loaded.reload);

  const pending = useApi(() => api.missedPending(), []);
  const reasons = useReasons();
  const { isDismissed, dismiss } = useDismissed();
  const [noteFor, setNoteFor] = useState(null);
  const [toastNode, toast] = useToast();

  const toggle = useCallback(async (item) => {
    const id = item.habitId;
    setBusy((s) => new Set(s).add(id));
    setItems((list) => list.map((x) => (x.habitId === id ? toggledItem(x) : x)));
    try {
      const result = item.done ? await api.undoCheckIn(item.checkinId) : await api.checkIn(id, day);
      setItems((list) => list.map((x) => (x.habitId === id ? mergeCheckinResult(x, result) : x)));
      if (!item.done && result && result.streak && [7, 14, 21, 30, 50, 100].includes(result.streak.currentStreak) && result.streak.unit === 'days') {
        toast(`✦ ${result.streak.currentStreak} days in a row on ${item.name}. Well done!`);
      }
    } catch (error) {
      setItems((list) => list.map((x) => (x.habitId === id ? item : x))); // roll back
      toast(error.message, true);
      if (error.code === 'ALREADY_CHECKED_IN' || error.code === 'NOT_FOUND') loaded.reload();
    } finally {
      setBusy((s) => { const n = new Set(s); n.delete(id); return n; });
    }
  }, [day, toast, loaded.reload]);

  const prompts = ((pending.data && pending.data.data) || []).filter((p) => !isDismissed(p));
  const hero = h(Hero, {
    title: day === today ? 'Today' : 'Catch up',
    text: day === today ? 'Tick off what you did today. Every tick keeps a streak alive.' : 'Forgot to check in? You can still tick off any of the last 7 days.',
    action: h(Link, { to: '/streaks', className: 'button primary' }, 'See my streaks'),
  });

  let body;
  if (!items && loaded.loading) body = h(Loading, { count: 3 });
  else if (loaded.error && !items) body = h(ErrorMessage, { error: loaded.error, onRetry: loaded.reload });
  else if (!items.length) {
    body = h(Empty, { icon: '◷', title: day === today ? 'Nothing due today' : 'Nothing was due that day' },
      'Habits scheduled for this day show up here. Weekly habits that already met their target are hidden.');
  } else {
    const open = items.filter((i) => !i.done);
    const done = items.filter((i) => i.done);
    body = h('div', { className: 'card-grid' },
      [...open, ...done].map((item) => h(CheckCard, { key: item.habitId, item, busy: busy.has(item.habitId), onToggle: toggle })));
  }

  const s = items ? summarize(items) : { due: 0, done: 0 };
  const alive = items ? items.filter((i) => i.currentStreak > 0).length : 0;
  const best = items ? Math.max(0, ...items.map((i) => i.currentStreak || 0)) : 0;

  return h('div', null,
    hero,
    h('section', { className: 'stats', 'aria-label': 'Summary' },
      h(StatTile, { icon: '◷', tone: 'gold', label: day === today ? 'Done today' : 'Done that day', value: `${s.done} / ${s.due}`, hint: s.due && s.done === s.due ? 'All done!' : null },
        s.due ? h(Progress, { value: s.done / s.due, label: 'Done', tone: s.done === s.due ? 'good' : '' }) : null),
      h(StatTile, { icon: '✦', tone: 'sage', label: 'Streaks alive', value: alive, hint: 'Habits on this list' }),
      h(StatTile, { icon: '☆', tone: 'lavender', label: 'Best streak here', value: best ? streakLabel(best) : '—' })),
    h(PendingPrompt, { items: prompts, onAnswer: setNoteFor, onDismiss: dismiss }),
    h(SectionHeading, { title: day === today ? 'Your checklist' : `Checklist for ${shortDate(day)}` },
      h(DayPicker, { days: checkInDays(today), value: day, onChange: setDate })),
    loaded.error && items ? h(ErrorMessage, { error: loaded.error, onRetry: loaded.reload }) : null,
    body,
    noteFor ? h(NoteDialog, {
      target: noteFor, reasons,
      onClose: () => { dismiss(noteFor); setNoteFor(null); },
      onSaved: () => { setNoteFor(null); toast('Note saved. Thanks for being honest with yourself.'); pending.reload(); },
    }) : null,
    toastNode);
}
