// The logged-in session: the Cognito access token and the user, kept in sessionStorage (cleared when the
// tab closes). Storage can be blocked by the browser, so every access is wrapped in try/catch.
const TOKEN_KEY = 'habitTracker.token';
const USER_KEY = 'habitTracker.user';
const listeners = new Set();

function read(key) {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    // storage blocked: the session then only lives in memory for this page
  }
}

let memory = { token: read(TOKEN_KEY), user: JSON.parse(read(USER_KEY) || 'null') };

const notify = () => listeners.forEach((fn) => fn(memory));

export const session = {
  get token() {
    return memory.token;
  },
  get user() {
    return memory.user;
  },
  start(token, user) {
    memory = { token, user };
    write(TOKEN_KEY, token);
    write(USER_KEY, JSON.stringify(user));
    notify();
  },
  updateUser(user) {
    memory = { ...memory, user };
    write(USER_KEY, JSON.stringify(user));
    notify();
  },
  // Called on logout, or when the server says the token is no longer valid (401).
  clear() {
    memory = { token: null, user: null };
    write(TOKEN_KEY, null);
    write(USER_KEY, null);
    notify();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
