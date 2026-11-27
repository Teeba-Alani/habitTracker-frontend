// A tiny router on top of the browser's history API: real paths such as /dashboard and /settings
// (Google redirects back to /settings?google=connected, contract 5.4).
import { h, useState, useEffect } from './react.js';

const CHANGE = 'app:navigate';

export function navigate(to, { replace = false } = {}) {
  if (replace) window.history.replaceState({}, '', to);
  else window.history.pushState({}, '', to);
  window.dispatchEvent(new Event(CHANGE));
}

// Re-renders the caller when the path changes (links, back/forward buttons).
export function useLocation() {
  const read = () => ({ path: window.location.pathname, search: window.location.search });
  const [location, setLocation] = useState(read);
  useEffect(() => {
    const update = () => setLocation(read());
    window.addEventListener('popstate', update);
    window.addEventListener(CHANGE, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(CHANGE, update);
    };
  }, []);
  return location;
}

// Sends the browser to another page after React has drawn (never during drawing).
export function Redirect({ to }) {
  useEffect(() => navigate(to, { replace: true }), [to]);
  return null;
}

// <a> that changes page without reloading.
export function Link({ to, className, children, ...rest }) {
  const onClick = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    navigate(to);
  };
  return h('a', { href: to, className, onClick, ...rest }, children);
}
