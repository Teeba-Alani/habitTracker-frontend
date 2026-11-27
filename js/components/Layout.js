// The frame around every page (same header as Ahmed's design): logo, navigation for this role, the
// signed-in user and "Sign out".
import { h } from '../lib/react.js';
import { Link, navigate } from '../lib/router.js';
import { api } from '../lib/api.js';
import { session } from '../lib/session.js';
import { Brand } from './brand.js';

export function Layout({ routes, path, user, children }) {
  const links = routes.filter((r) => r.roles.includes(user.role) && (r.nav === true || (Array.isArray(r.nav) && r.nav.includes(user.role))));
  const current = routes.find((r) => r.path === path);
  const active = current && current.parent && !links.includes(current) ? current.parent : path;

  const signOut = async () => {
    try {
      await api.logout();
    } catch {
      // even if the server is unreachable, forget the token here
    }
    session.clear();
    navigate('/login', { replace: true });
  };

  return h('div', { className: 'app' },
    h('a', { className: 'skip-link', href: '#content' }, 'Skip to content'),
    h('header', { className: 'site-header' },
      h('div', { className: 'header-inner' },
        h(Brand),
        h('nav', { className: 'main-nav', 'aria-label': 'Main navigation' },
          links.map((r) =>
            h(Link, { key: r.path, to: r.path, 'aria-current': active === r.path ? 'page' : undefined }, r.title))),
        h('div', { className: 'account-bar' },
          h('span', { className: 'mode-pill connected', title: user.email },
            h('i'), user.role === 'admin' && user.name !== 'Admin' ? `${user.name} · Admin` : user.name),
          h('button', { type: 'button', className: 'button secondary', onClick: signOut }, 'Sign out')))),
    h('main', { className: 'workspace', id: 'content' }, children));
}
