// service-b (Teeba): Missed days (contract 5.3 function 4). Notes on the days a streak broke: a reason from
// the dropdown list plus free text. Shows the breaks still waiting for a note, then every note (paged).
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { plural, shortDate } from '../../lib/format.js';
import { useApi, PageHeader, Panel, Loading, ErrorMessage, Empty, InlineField } from '../../components/ui.js';
import { Pager } from '../../components/Pager.js';
import { reasonLabel } from './logic.js';
import { useHabitIndex, useReasons, useToast, NoteDialog } from './shared.js';

const LIMIT = 10;

export function MissedNotesPage() {
  const [filter, setFilter] = useState({ habitId: '', page: 1 });
  const notes = useApi(() => api.missedNotes({ habitId: filter.habitId || undefined, page: filter.page, limit: LIMIT }), [filter.habitId, filter.page]);
  const pending = useApi(() => api.missedPending(), []);
  const habits = useHabitIndex();
  const reasons = useReasons();
  const [dialog, setDialog] = useState(null);
  const [toastNode, toast] = useToast();

  const remove = async (n) => {
    if (!window.confirm(`Delete your note for ${habits.name(n.habitId)} on ${shortDate(n.date)}?`)) return;
    try {
      await api.deleteMissedNote(n.id);
      toast('Note deleted.');
      notes.reload();
      pending.reload();
    } catch (error) {
      toast(error.message, true);
    }
  };

  const waiting = (pending.data && pending.data.data) || [];
  const habitFilter = h(InlineField, { label: 'Habit' },
    h('select', { value: filter.habitId, onChange: (e) => setFilter({ habitId: e.target.value, page: 1 }) },
      h('option', { value: '' }, 'All habits'),
      habits.list.filter((x) => x.type !== 'challenge').map((x) => h('option', { key: x.id, value: x.id }, x.name))));

  let list;
  if (notes.loading && !notes.data) list = h(Loading, { count: 2, short: true });
  else if (notes.error) list = h(ErrorMessage, { error: notes.error, onRetry: notes.reload });
  else if (!notes.data.data.length) {
    list = h(Empty, { icon: '✎', title: 'No notes yet' }, 'When a streak breaks you are asked what got in the way. Your answers are kept here.');
  } else {
    list = h('div', null,
      h('ul', { className: 'list note-list' },
        notes.data.data.map((n) =>
          h('li', { key: n.id, className: 'list-item note-item' },
            h('div', { className: 'list-main' },
              h('strong', null, habits.name(n.habitId)),
              h('span', null, `${shortDate(n.date)} · ${reasonLabel(reasons, n.reasonCode)}`),
              n.note ? h('p', { className: 'note-text' }, n.note) : null),
            h('div', { className: 'note-actions' },
              h('button', { type: 'button', className: 'text-button', onClick: () => setDialog({ note: n, name: habits.name(n.habitId) }) }, 'Edit'),
              h('button', { type: 'button', className: 'text-button text-danger', onClick: () => remove(n) }, 'Delete'))))),
      h(Pager, { page: notes.data.page, limit: notes.data.limit, total: notes.data.total, onPage: (page) => setFilter({ ...filter, page }) }));
  }

  return h('div', null,
    h(PageHeader, { title: 'Missed days', subtitle: 'What got in the way when a streak broke. Spot the patterns and plan around them.', actions: habitFilter }),
    waiting.length
      ? h(Panel, { title: `Waiting for a note (${waiting.length})`, className: 'pending-panel' },
        h('ul', { className: 'list' },
          waiting.map((p) =>
            h('li', { key: `${p.habitId}-${p.date}`, className: 'list-item' },
              h('div', { className: 'list-main' },
                h('strong', null, p.name),
                h('span', null, `${shortDate(p.date)} · ended a ${plural(p.streakLost, 'day')} streak`)),
              h('div', { className: 'list-side' },
                h('button', { type: 'button', className: 'button primary small', onClick: () => setDialog(p) }, 'Add a note'))))))
      : null,
    h('div', { className: 'section-heading' },
      h('h2', null, 'Your notes'),
      notes.data ? h('span', { className: 'result-count' }, plural(notes.data.total, 'note')) : null),
    h(Panel, null, list),
    dialog ? h(NoteDialog, {
      target: dialog, reasons,
      onClose: () => setDialog(null),
      onSaved: () => { toast(dialog.note ? 'Note updated.' : 'Note saved.'); setDialog(null); notes.reload(); pending.reload(); },
    }) : null,
    toastNode);
}
