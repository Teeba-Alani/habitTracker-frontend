// The one API file: the token is sent, errors keep the contract's format, a 401 ends the session.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// The browser globals api.js needs, faked for Node.
const store = new Map();
globalThis.window = {
  sessionStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
};
let calls = [];
let reply = () => ({ status: 200, body: { ok: true } });
globalThis.fetch = async (url, options) => {
  calls.push({ url, options });
  const { status, body } = reply();
  return { ok: status >= 200 && status < 300, status, json: async () => body };
};

const { api, ApiError } = await import('../js/lib/api.js');
const { session } = await import('../js/lib/session.js');

beforeEach(() => {
  calls = [];
  session.clear();
});

test('calls go to /api with the Bearer token; empty filters are not sent', async () => {
  session.start('token-123', { id: 'u1', role: 'user' });
  await api.calendar({ month: '2026-11', category: '', habitId: undefined });
  assert.equal(calls[0].url, '/api/calendar?month=2026-11');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer token-123');
});

test('login and sign-up never send a token', async () => {
  session.start('old-token', { id: 'u1', role: 'user' });
  await api.login('a@b.com', 'secret1234');
  assert.equal(calls[0].options.headers.Authorization, undefined);
  assert.equal(calls[0].options.body, JSON.stringify({ email: 'a@b.com', password: 'secret1234' }));
});

test('an API error keeps code, message, details and request ID', async () => {
  session.start('t', { id: 'u1', role: 'user' });
  reply = () => ({ status: 400, body: { error: { code: 'VALIDATION_ERROR', message: 'Some fields are invalid.', details: [{ field: 'month', issue: 'Bad.' }], requestId: 'r1' } } });
  await assert.rejects(api.calendar({ month: '2026-13' }), (err) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.status, 400);
    assert.equal(err.code, 'VALIDATION_ERROR');
    assert.deepEqual(err.details, [{ field: 'month', issue: 'Bad.' }]);
    assert.equal(err.requestId, 'r1');
    return true;
  });
  reply = () => ({ status: 200, body: { ok: true } });
});

test('a 401 (expired or logged-out token) ends the session', async () => {
  session.start('expired', { id: 'u1', role: 'user' });
  reply = () => ({ status: 401, body: { error: { code: 'UNAUTHENTICATED', message: 'Please log in.' } } });
  await assert.rejects(api.dashboard());
  assert.equal(session.token, null);
  reply = () => ({ status: 200, body: { ok: true } });
});

test('no network -> a clear message, not a crash', async () => {
  const saved = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
  await assert.rejects(api.dashboard(), (err) => err.code === 'NETWORK' && /reach the server/.test(err.message));
  globalThis.fetch = saved;
});

test('streaks calls: checklist date, check-in body, undo and notes', async () => {
  session.start('t', { id: 'u1', role: 'user' });
  await api.checklist('2026-11-27');
  await api.checkIn('h1', '2026-11-27');
  await api.checkIn('h1');
  await api.undoCheckIn('c1');
  await api.challenges(undefined);
  await api.missedNotes({ habitId: '', page: 2, limit: 10 });
  await api.updateMissedNote('n1', { note: null });
  assert.equal(calls[0].url, '/api/checklists?date=2026-11-27');
  assert.deepEqual(JSON.parse(calls[1].options.body), { habitId: 'h1', date: '2026-11-27' });
  assert.deepEqual(JSON.parse(calls[2].options.body), { habitId: 'h1' });
  assert.equal(calls[3].options.method, 'DELETE');
  assert.equal(calls[3].url, '/api/checkins/c1');
  assert.equal(calls[4].url, '/api/challenges');
  assert.equal(calls[5].url, '/api/missed-notes?page=2&limit=10');
  assert.equal(calls[6].options.method, 'PATCH');
});
