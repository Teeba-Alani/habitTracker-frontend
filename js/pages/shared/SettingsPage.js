// Shared part (built by Adam): Settings = the profile (shared-service, PATCH /api/users/me) and Google Calendar
// (a shared feature; its backend code lives in service-c).
// Google sends the browser back to /settings?google=connected (or =error) after sign-in (contract 5.4).
import { h, useState, useEffect } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { session } from '../../lib/session.js';
import { navigate } from '../../lib/router.js';
import { timeAgo, plural } from '../../lib/format.js';
import { useApi, PageHeader, Panel, Loading, ErrorMessage, Notice, Field, StatusBadge } from '../../components/ui.js';

const timeZones = () => {
  try {
    return Intl.supportedValuesOf('timeZone');
  } catch {
    return ['UTC', 'Africa/Cairo', 'Europe/London'];
  }
};

function ProfilePanel() {
  const user = session.user;
  const [form, setForm] = useState({ name: user.name, timezone: user.timezone, weekStartsOn: user.settings.weekStartsOn });
  const [state, setState] = useState({ busy: false, error: null, saved: false });
  const zones = timeZones();
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const save = async (event) => {
    event.preventDefault();
    setState({ busy: true, error: null, saved: false });
    try {
      const updated = await api.updateMe({ name: form.name, timezone: form.timezone, settings: { weekStartsOn: form.weekStartsOn } });
      session.updateUser(updated);
      setState({ busy: false, error: null, saved: true });
    } catch (error) {
      setState({ busy: false, error, saved: false });
    }
  };

  return h(Panel, { title: 'Profile' },
    h('form', { className: 'stack-form', onSubmit: save },
      state.saved ? h(Notice, { onClose: () => setState({ ...state, saved: false }) }, 'Your profile was saved.') : null,
      h(ErrorMessage, { error: state.error }),
      h(Field, { label: 'Name' }, h('input', { value: form.name, onChange: set('name'), required: true, minLength: 2, maxLength: 50 })),
      h(Field, { label: 'Email', hint: 'Your email cannot be changed.' }, h('input', { value: user.email, disabled: true })),
      h(Field, { label: 'Time zone', hint: 'Used to work out "today" for your checklist, calendar and reminders.' },
        h('select', { value: form.timezone, onChange: set('timezone') },
          (zones.includes(form.timezone) ? zones : [form.timezone, ...zones]).map((z) => h('option', { key: z, value: z }, z)))),
      h(Field, { label: 'Week starts on' },
        h('select', { value: form.weekStartsOn, onChange: set('weekStartsOn') },
          h('option', { value: 'sunday' }, 'Sunday'),
          h('option', { value: 'monday' }, 'Monday'))),
      h('div', null, h('button', { type: 'submit', className: 'button primary', disabled: state.busy }, state.busy ? 'Saving…' : 'Save profile'))));
}

function GooglePanel() {
  const status = useApi(() => api.googleStatus(), []);
  const [action, setAction] = useState({ busy: null, error: null, message: null });
  const [banner, setBanner] = useState(null);

  // Read ?google=connected / ?google=error once, then remove it from the address bar.
  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get('google');
    if (result === 'connected') setBanner({ kind: 'success', text: 'Google Calendar is connected. Your reminders are being created.' });
    if (result === 'error') setBanner({ kind: 'error', text: 'Google Calendar could not be connected. Please try again.' });
    if (result) navigate('/settings', { replace: true });
  }, []);

  const run = async (name, fn) => {
    setAction({ busy: name, error: null, message: null });
    try {
      const message = await fn();
      setAction({ busy: null, error: null, message });
      status.reload();
    } catch (error) {
      setAction({ busy: null, error, message: null });
    }
  };

  const connect = () => run('connect', async () => {
    const { authUrl } = await api.googleConnect();
    // Only ever leave the site for Google's own sign-in page.
    if (new URL(authUrl).origin !== 'https://accounts.google.com') throw new Error('Unexpected sign-in address.');
    window.location.assign(authUrl);
    return null;
  });
  const sync = () => run('sync', async () => `Synced ${plural((await api.googleSync()).syncedHabits, 'habit')}.`);
  const disconnect = () => {
    if (!window.confirm('Disconnect Google Calendar? The reminders this app created will be removed from your calendar.')) return;
    run('disconnect', async () => { await api.googleDisconnect(); return 'Google Calendar was disconnected.'; });
  };

  let body;
  if (status.loading && !status.data) body = h(Loading, { count: 1, short: true });
  else if (status.error) body = h(ErrorMessage, { error: status.error, onRetry: status.reload });
  else {
    const s = status.data;
    body = h('div', { className: 'stack-form' },
      h('div', null, s.connected ? h(StatusBadge, { tone: 'active' }, 'Connected') : h(StatusBadge, { tone: 'archived' }, 'Not connected')),
      s.connected
        ? h('dl', { className: 'facts' },
          h('dt', null, 'Habits with reminders'), h('dd', null, s.syncedHabits),
          h('dt', null, 'Last synced'), h('dd', null, timeAgo(s.lastSyncedAt)))
        : h('p', { className: 'muted' }, 'Connect to get a reminder in your Google Calendar for each habit with a reminder time, and an all-day event on every challenge deadline. The app only manages its own "Habit Tracker" calendar.'),
      h('div', { className: 'button-row' },
        s.connected
          ? [
            h('button', { key: 's', type: 'button', className: 'button primary', onClick: sync, disabled: Boolean(action.busy) }, action.busy === 'sync' ? 'Syncing…' : 'Sync now'),
            h('button', { key: 'd', type: 'button', className: 'button danger-button', onClick: disconnect, disabled: Boolean(action.busy) }, action.busy === 'disconnect' ? 'Disconnecting…' : 'Disconnect'),
          ]
          : h('button', { type: 'button', className: 'button primary', onClick: connect, disabled: Boolean(action.busy) }, action.busy === 'connect' ? 'Opening Google…' : 'Connect Google Calendar')));
  }

  return h(Panel, { title: 'Google Calendar' },
    banner ? h(Notice, { kind: banner.kind, onClose: () => setBanner(null) }, banner.text) : null,
    action.message ? h(Notice, { onClose: () => setAction({ ...action, message: null }) }, action.message) : null,
    h(ErrorMessage, { error: action.error }),
    body);
}

export function SettingsPage() {
  return h('div', null,
    h(PageHeader, { title: 'Settings', subtitle: 'Your profile and Google Calendar reminders.' }),
    h('div', { className: 'settings-grid' }, h(ProfilePanel), h(GooglePanel)));
}
