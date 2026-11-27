// ONE file for every API call (report section 9). The frontend only ever talks to the gateway at /api
// (contract 3.1). Every error comes back in the contract's format: { error: { code, message, details, requestId } }.
import { session } from './session.js';

const BASE = '/api';

export class ApiError extends Error {
  constructor(status, body) {
    const e = (body && body.error) || {};
    super(e.message || 'Something went wrong. Please try again.');
    this.status = status;
    this.code = e.code || 'UNKNOWN';
    this.details = e.details || [];
    this.requestId = e.requestId || null;
  }
}

// Drops empty values so they are not sent as "?category=".
function queryString(query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query || {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export async function request(method, path, { query, body, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && session.token) headers.Authorization = `Bearer ${session.token}`;

  let res;
  try {
    res = await fetch(BASE + path + queryString(query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, { error: { code: 'NETWORK', message: 'Cannot reach the server. Check your connection and try again.' } });
  }
  if (res.status === 204) return null;
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    // An expired or logged-out token: end the session, the app shows the login page.
    if (res.status === 401 && auth && session.token) session.clear();
    throw new ApiError(res.status, data);
  }
  return data;
}

export const api = {
  // ===== shared part: accounts, profile, admin, audit log (shared-service), Google Calendar (code in service-c) =====
  signup: (body) => request('POST', '/auth/signup', { body, auth: false }),
  login: (email, password) => request('POST', '/auth/login', { body: { email, password }, auth: false }),
  logout: () => request('POST', '/auth/logout'),
  me: () => request('GET', '/users/me'),
  updateMe: (changes) => request('PATCH', '/users/me', { body: changes }),
  adminUsers: (query) => request('GET', '/admin/users', { query }),
  setUserActive: (id, isActive) => request('PATCH', `/admin/users/${encodeURIComponent(id)}/status`, { body: { isActive } }),
  auditLogs: (query) => request('GET', '/admin/audit-logs', { query }),
  googleStatus: () => request('GET', '/integrations/google'),
  googleConnect: () => request('POST', '/integrations/google/connect'),
  googleSync: () => request('POST', '/integrations/google/sync'),
  googleDisconnect: () => request('DELETE', '/integrations/google'),

  // ===== service-a: Habits and templates (Ahmed, habits-service) =====
  habits: (query = {}) => request('GET', '/habits', { query: { status: 'all', limit: 100, ...query } }), // names for service-c filters
  habitList: (query) => request('GET', '/habits', { query }),
  habitsDue: (date) => request('GET', '/habits/due', { query: { date } }),
  habitTags: () => request('GET', '/habits/tags'),
  habit: (id) => request('GET', `/habits/${encodeURIComponent(id)}`),
  createHabit: (body) => request('POST', '/habits', { body }),
  updateHabit: (id, changes) => request('PATCH', `/habits/${encodeURIComponent(id)}`, { body: changes }),
  habitAction: (id, action, body) => request('POST', `/habits/${encodeURIComponent(id)}/${action}`, { body: body || {} }), // pause | resume | archive | unarchive
  deleteHabit: (id) => request('DELETE', `/habits/${encodeURIComponent(id)}`),
  categories: () => request('GET', '/categories'),
  habitTemplates: (query) => request('GET', '/habit-templates', { query }),
  adoptTemplate: (id, body) => request('POST', `/habit-templates/${encodeURIComponent(id)}/adopt`, { body }),
  createTemplate: (body) => request('POST', '/admin/habit-templates', { body }),
  deleteTemplate: (id) => request('DELETE', `/admin/habit-templates/${encodeURIComponent(id)}`),

  // ===== service-b: Streaks and Checklists (Teeba, streaks-service) =====
  checklist: (date) => request('GET', '/checklists', { query: { date } }),
  checkIn: (habitId, date) => request('POST', '/checkins', { body: date ? { habitId, date } : { habitId } }),
  undoCheckIn: (id) => request('DELETE', `/checkins/${encodeURIComponent(id)}`),
  checkins: (query) => request('GET', '/checkins', { query }),
  streaks: (sort = '-currentStreak') => request('GET', '/streaks', { query: { sort } }),
  streak: (habitId) => request('GET', `/streaks/${encodeURIComponent(habitId)}`),
  challenges: (state) => request('GET', '/challenges', { query: { state } }),
  challenge: (habitId) => request('GET', `/challenges/${encodeURIComponent(habitId)}`),
  missedReasons: () => request('GET', '/missed-notes/reasons'),
  missedPending: () => request('GET', '/missed-notes/pending'),
  missedNotes: (query) => request('GET', '/missed-notes', { query }),
  createMissedNote: (body) => request('POST', '/missed-notes', { body }),
  updateMissedNote: (id, changes) => request('PATCH', `/missed-notes/${encodeURIComponent(id)}`, { body: changes }),
  deleteMissedNote: (id) => request('DELETE', `/missed-notes/${encodeURIComponent(id)}`),

  // ===== service-c: Time Management (Adam) =====
  dashboard: (range = '30d') => request('GET', '/dashboard', { query: { range } }),
  calendar: ({ month, category, habitId }) => request('GET', '/calendar', { query: { month, category, habitId } }),
  milestones: (habitId) => request('GET', '/milestones', { query: { habitId } }),
  adminAnalytics: (range = '30d') => request('GET', '/admin/analytics', { query: { range } }),
};
