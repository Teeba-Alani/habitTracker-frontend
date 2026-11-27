// Shared part (built by Adam): Sign in and sign up (shared-service: Amazon Cognito behind the gateway, contract 5.1).
// Checks here are only for convenience; the server checks everything again.
import { h, useState } from '../../lib/react.js';
import { api } from '../../lib/api.js';
import { session } from '../../lib/session.js';
import { navigate } from '../../lib/router.js';
import { ErrorMessage, Notice, Field } from '../../components/ui.js';
import { Brand } from '../../components/brand.js';

const browserTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

export function LoginPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });
  const signup = mode === 'signup';

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (signup) {
        await api.signup({ name: form.name, email: form.email, password: form.password, timezone: browserTimeZone() });
        setNotice('Account created. You can sign in now.');
        setMode('login');
      } else {
        const result = await api.login(form.email, form.password);
        session.start(result.accessToken, result.user);
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return h('div', { className: 'auth-page' },
    h('form', { className: 'panel auth-card', onSubmit: submit },
      h(Brand, { to: '/login' }),
      h('h1', null, signup ? 'Create your account' : 'Welcome back'),
      notice ? h(Notice, null, notice) : null,
      h(ErrorMessage, { error }),
      signup ? h(Field, { label: 'Name' }, h('input', { value: form.name, onChange: set('name'), required: true, minLength: 2, maxLength: 50, autoComplete: 'name' })) : null,
      h(Field, { label: 'Email' }, h('input', { type: 'email', value: form.email, onChange: set('email'), required: true, maxLength: 254, autoComplete: 'email' })),
      h(Field, { label: 'Password', hint: signup ? '10 to 128 characters, with at least one letter and one digit.' : null },
        h('input', {
          type: 'password', value: form.password, onChange: set('password'), required: true,
          minLength: signup ? 10 : 1, maxLength: 128, autoComplete: signup ? 'new-password' : 'current-password',
        })),
      h('button', { type: 'submit', className: 'button primary block', disabled: busy }, busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'),
      h('p', { className: 'auth-switch' },
        signup ? 'Already have an account? ' : 'New here? ',
        h('button', {
          type: 'button', className: 'text-button',
          onClick: () => { setMode(signup ? 'login' : 'signup'); setError(null); setNotice(null); },
        }, signup ? 'Sign in' : 'Create an account'))));
}
