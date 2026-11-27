(function () {
  const { createElement: h, useEffect, useRef, useState } = React;
  const { addDays, formatDate, label, scheduleLabel, weekdays } = HabitData;

  function Field({ title, hint, wide, children }) {
    return h('label', { className: `field${wide ? ' wide' : ''}` },
      h('span', { className: 'field-label' }, title), children,
      hint && h('span', { className: 'field-hint' }, hint));
  }

  function Select({ options, ...props }) {
    return h('select', props, options.map(({ value, text }) => h('option', { key: value, value }, text)));
  }

  function Dialog({ title, onDismiss, children }) {
    const node = useRef(null);
    useEffect(() => {
      const dialog = node.current;
      dialog.showModal();
      dialog.querySelector('input[autocomplete="username"], input[required]:not([type="url"])')?.focus();
      return () => dialog.close();
    }, []);
    return h('dialog', {
      ref: node, 'aria-labelledby': 'dialog-title',
      onCancel: event => { event.preventDefault(); onDismiss(); },
      onClick: event => { if (event.target === event.currentTarget) onDismiss(); },
    }, h('section', { className: 'dialog-panel' },
      h('header', { className: 'dialog-header' }, h('h2', { id: 'dialog-title' }, title),
        h('button', { className: 'icon-button', type: 'button', onClick: onDismiss, 'aria-label': 'Close dialog' }, '×')),
      children));
  }

  function useSubmission(doSubmit) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    async function submit(event) {
      event.preventDefault();
      if (pending) return;
      setPending(true);
      setError('');
      try { await doSubmit(); }
      catch (failure) { setError(failure.message); }
      finally { setPending(false); }
    }
    return { submit, pending, error };
  }

  function SubmitRow({ pending, error, onDismiss, text, danger }) {
    return h(React.Fragment, null,
      error && h('p', { className: 'form-error', role: 'alert' }, error),
      h('div', { className: 'dialog-actions' },
        h('button', { className: 'button secondary', type: 'button', disabled: pending, onClick: onDismiss }, 'Cancel'),
        h('button', { className: `button ${danger ? 'danger-button' : 'primary'}`, type: 'submit', disabled: pending }, pending ? 'Please wait…' : text)));
  }

  function Editor({ mode, record, today, categories, onSave, onDismiss }) {
    const edit = mode === 'edit';
    const template = mode === 'template';
    const adopt = mode === 'adopt';
    const [draft, setDraft] = useState(() => ({
      type: record?.type || 'habit', name: record?.name || '', category: record?.category || categories[0]?.id || 'health',
      description: record?.description || '', tags: record?.tags?.join(', ') || '',
      reminderTime: record?.reminderTime || record?.suggestedReminderTime || '',
      schedule: record?.schedule?.type || 'daily', days: record?.schedule?.days || [], count: record?.schedule?.count || 2,
      startDate: record?.challenge?.startDate || today, deadline: record?.challenge?.deadline || '',
      duration: record?.suggestedDurationDays || 30,
    }));
    const patch = (key, value) => setDraft(current => ({ ...current, [key]: value }));
    const bind = key => ({ value: draft[key], onChange: event => patch(key, event.target.value) });
    const challenge = draft.type === 'challenge';
    const canExtend = !edit || record?.challenge?.state === 'active';
    const title = template ? 'New template' : adopt ? 'Use template' : edit ? 'Edit habit' : 'New habit';
    const state = useSubmission(async () => {
      const name = draft.name.trim();
      if (!name) throw new Error('Enter a name.');
      const tags = Array.from(new Set(draft.tags.split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean)));
      if (tags.length > 10 || tags.some(tag => !/^[a-z0-9-]{1,30}$/.test(tag))) {
        throw new Error('Use up to 10 tags with 1–30 letters, numbers, or hyphens each.');
      }
      if (draft.schedule === 'weekdays' && !draft.days.length) throw new Error('Choose at least one weekday.');
      const schedule = { type: draft.schedule };
      if (schedule.type === 'weekdays') schedule.days = draft.days;
      if (schedule.type === 'times_per_week') schedule.count = Number(draft.count);
      const fields = { name, description: draft.description.trim() || null, category: draft.category, tags, schedule };
      const reminderTime = draft.reminderTime || null;
      if (template) {
        await onSave({ ...fields, type: draft.type, suggestedReminderTime: reminderTime,
          suggestedDurationDays: challenge ? Number(draft.duration) : null });
        return;
      }
      const body = { ...fields, reminderTime };
      if (adopt) {
        if (challenge) body.startDate = draft.startDate;
      } else if (!edit) {
        body.type = draft.type;
        if (challenge) body.challenge = { startDate: draft.startDate, deadline: draft.deadline };
      } else if (challenge && draft.deadline !== record.challenge.deadline) {
        if (!canExtend || draft.deadline <= record.challenge.deadline) throw new Error('Choose a later deadline for this active challenge.');
        body.challenge = { deadline: draft.deadline };
      }
      if (body.challenge && (draft.deadline <= draft.startDate || draft.deadline > addDays(draft.startDate, 365))) {
        throw new Error('Choose a deadline after the start date and within 365 days.');
      }
      await onSave(body);
    });

    return h(Dialog, { title, onDismiss }, h('form', { className: 'dialog-form', onSubmit: state.submit },
      h('div', { className: 'form-grid' },
        h(Field, { title: 'Name', wide: true }, h('input', { ...bind('name'), autoFocus: true, required: true, maxLength: 60, placeholder: 'e.g. Read 10 pages' })),
        h(Field, { title: 'Type' }, h(Select, { ...bind('type'), disabled: edit || adopt,
          options: [{ value: 'habit', text: 'Habit' }, { value: 'challenge', text: 'Challenge' }] })),
        h(Field, { title: 'Category' }, h(Select, { ...bind('category'), options: categories.map(item => ({ value: item.id, text: item.label })) })),
        h(Field, { title: 'Schedule' }, h(Select, { ...bind('schedule'), options: [
          { value: 'daily', text: 'Every day' }, { value: 'weekdays', text: 'Selected weekdays' }, { value: 'times_per_week', text: 'Times per week' },
        ] })),
        h(Field, { title: 'Reminder time' }, h('input', { ...bind('reminderTime'), type: 'time' })),
        draft.schedule === 'weekdays' && h('fieldset', { className: 'weekday-field wide' },
          h('legend', { className: 'field-label' }, 'Days of the week'), h('div', { className: 'weekday-options' },
            weekdays.map(day => h('button', { type: 'button', key: day, 'aria-pressed': draft.days.includes(day),
              onClick: () => patch('days', draft.days.includes(day) ? draft.days.filter(value => value !== day) : [...draft.days, day]),
            }, label(day))))),
        draft.schedule === 'times_per_week' && h(Field, { title: 'Weekly target' }, h('input', { ...bind('count'), type: 'number', required: true, min: 1, max: 6 })),
        challenge && !template && h(Field, { title: 'Start date' }, h('input', { ...bind('startDate'), type: 'date', required: true, min: edit ? undefined : today, disabled: edit })),
        challenge && !template && !adopt && h(Field, { title: 'Deadline', hint: edit && canExtend ? 'An active challenge can be extended.' : undefined },
          h('input', { ...bind('deadline'), type: 'date', required: true, disabled: !canExtend,
            min: edit ? record.challenge.deadline : addDays(draft.startDate || today, 1), max: addDays(draft.startDate || today, 365) })),
        challenge && adopt && h('p', { className: 'field-hint duration' }, `${record.suggestedDurationDays} days from the start date`),
        challenge && template && h(Field, { title: 'Duration in days' }, h('input', { ...bind('duration'), type: 'number', required: true, min: 1, max: 365 })),
        h(Field, { title: 'Tags', wide: true }, h('input', { ...bind('tags'), maxLength: 330, placeholder: 'reading, evening' })),
        h(Field, { title: 'Description', wide: true }, h('textarea', { ...bind('description'), rows: 2, maxLength: 300, placeholder: 'Add a note about this routine' }))),
      h(SubmitRow, { ...state, onDismiss, text: template ? 'Create template' : adopt ? 'Add to my habits' : edit ? 'Save changes' : 'Create habit' })));
  }

  function Confirmation({ action, item, today, onConfirm, onDismiss }) {
    const pause = action === 'pause';
    const remove = action === 'delete' || action === 'delete-template';
    const [until, setUntil] = useState('');
    const titles = { pause: 'Pause habit', archive: 'Archive habit', delete: 'Delete habit', 'delete-template': 'Delete template' };
    const descriptions = {
      pause: 'Choose an optional resume date. You can also resume the habit manually.',
      archive: 'You can restore this habit from the Archived tab. Its history is kept.',
      delete: 'This permanently removes the habit and requests removal of its check-ins and reminders.',
      'delete-template': 'Existing habits created from this template are kept.',
    };
    const state = useSubmission(() => onConfirm(pause && until ? { until } : undefined));
    return h(Dialog, { title: titles[action], onDismiss }, h('form', { className: 'dialog-form', onSubmit: state.submit },
      h('p', { className: 'subject' }, item.name), h('p', { className: 'muted' }, descriptions[action]),
      pause && h(Field, { title: 'Resume on', hint: 'Leave blank to pause indefinitely.' },
        h('input', { type: 'date', min: addDays(today, 1), value: until, onChange: event => setUntil(event.target.value) })),
      h(SubmitRow, { ...state, onDismiss, text: titles[action], danger: remove })));
  }

  function SignIn({ defaultOrigin, onConnect, onDismiss }) {
    const [origin, setOrigin] = useState(defaultOrigin);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const state = useSubmission(() => onConnect(origin.trim(), email.trim(), password));
    return h(Dialog, { title: 'Sign in to your workspace', onDismiss },
      h('form', { className: 'dialog-form', onSubmit: state.submit },
        h(Field, { title: 'Gateway URL' }, h('input', { type: 'url', required: true, value: origin, onChange: event => setOrigin(event.target.value), spellCheck: false })),
        h(Field, { title: 'Email' }, h('input', { type: 'email', autoFocus: true, required: true, autoComplete: 'username', value: email, onChange: event => setEmail(event.target.value) })),
        h(Field, { title: 'Password' }, h('input', { type: 'password', required: true, autoComplete: 'current-password', value: password, onChange: event => setPassword(event.target.value) })),
        h(SubmitRow, { ...state, onDismiss, text: 'Sign in' })));
  }

  function HabitDetails({ item, onEdit, onDismiss }) {
    const fields = [['Category', label(item.category)], ['Status', label(item.status)], ['Schedule', scheduleLabel(item.schedule)],
      ...(item.reminderTime ? [['Reminder', item.reminderTime]] : []),
      ...(item.pausedUntil ? [['Resumes', formatDate(item.pausedUntil)]] : []),
      ...(item.challenge ? [['Starts', formatDate(item.challenge.startDate)], ['Deadline', formatDate(item.challenge.deadline)]] : [])];
    return h(Dialog, { title: item.name, onDismiss }, h('div', { className: 'dialog-form' },
      item.description && h('p', { className: 'muted detail-description' }, item.description),
      h('dl', { className: 'detail-grid' }, fields.map(([title, text]) => h('div', { key: title }, h('dt', null, title), h('dd', null, text)))),
      item.tags?.length > 0 && h('div', { className: 'tags' }, item.tags.map(tag => h('span', { className: 'tag', key: tag }, tag))),
      h('div', { className: 'dialog-actions' }, h('button', { className: 'button secondary', onClick: onDismiss }, 'Close'),
        item.challenge?.state !== 'ended' && h('button', { className: 'button primary', onClick: onEdit }, 'Edit habit'))));
  }

  window.RitualForms = { Confirmation, Dialog, Editor, HabitDetails, Select, SignIn };
}());
