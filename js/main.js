// Starts the app: login when there is no session, otherwise the page for the current address.
import { h, ReactDOM, useState, useEffect } from './lib/react.js';
import { session } from './lib/session.js';
import { Redirect, useLocation } from './lib/router.js';
import { routes, homeFor } from './routes.js';
import { Layout } from './components/Layout.js';
import { LoginPage } from './pages/shared/LoginPage.js';
import { Empty } from './components/ui.js';

function useSession() {
  const [state, setState] = useState({ token: session.token, user: session.user });
  useEffect(() => session.subscribe((s) => setState({ ...s })), []);
  return state;
}

// Sets the browser tab title for the current page.
function Title({ text }) {
  useEffect(() => { document.title = `${text} · ritual.`; }, [text]);
  return null;
}

function App() {
  const { token, user } = useSession();
  const { path } = useLocation();

  // Not logged in: only the login page.
  if (!token || !user) return path === '/login' ? h(LoginPage) : h(Redirect, { to: '/login' });
  if (path === '/' || path === '/login') return h(Redirect, { to: homeFor(user) });

  const route = routes.find((r) => r.path === path);
  let page;
  if (!route) page = h(Empty, { icon: '🧭', title: 'Page not found' }, 'Use the menu to find your way.');
  else if (!route.roles.includes(user.role)) {
    page = h(Empty, { icon: '🔒', title: 'Not available for your account' },
      user.role === 'admin' ? 'Admins manage the platform and do not see personal habit pages.' : 'This page is for admins only.');
  } else page = h(route.page);

  return h(Layout, { routes, path, user }, h(Title, { text: route ? route.title : 'Not found' }), page);
}

ReactDOM.createRoot(document.getElementById('root')).render(h(App));
