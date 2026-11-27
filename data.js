(function () {
  const categories = ['health', 'fitness', 'study', 'mindfulness', 'productivity', 'finance', 'social', 'other'];
  const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const storageKey = 'ritual-demo-v1';
  const label = value => value[0].toUpperCase() + value.slice(1);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  function localDate(zone = timezone) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date());
    const part = type => parts.find(entry => entry.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }

  function addDays(date, days) {
    const value = new Date(`${date}T12:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);
    return value.toISOString().slice(0, 10);
  }

  function formatDate(date, options = { month: 'short', day: 'numeric' }) {
    return new Intl.DateTimeFormat('en', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  }

  function scheduleLabel(schedule) {
    if (schedule.type === 'weekdays') return weekdays.filter(day => schedule.days.includes(day)).map(label).join(', ');
    if (schedule.type === 'times_per_week') return `${schedule.count} times per week`;
    return 'Every day';
  }

  function query(params = {}) {
    const search = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
    return search.size ? `?${search}` : '';
  }

  function error(message, status) {
    return Object.assign(new Error(message), { status });
  }

  function makeGateway(origin, token) {
    async function call(path, { method = 'GET', body, signal } = {}) {
      let response;
      try {
        response = await fetch(`${origin}${path}`, {
          method, signal,
          headers: {
            Accept: 'application/json',
            ...(body !== undefined && { 'Content-Type': 'application/json' }),
            ...(token && { Authorization: `Bearer ${token}` }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch (failure) {
        if (failure.name === 'AbortError') throw failure;
        throw error('Could not reach the gateway. Check its URL and CORS settings.');
      }
      if (response.status === 204) return undefined;
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const detail = payload?.error?.details?.[0];
        const message = detail?.field && detail?.issue ? `${detail.field} — ${detail.issue}` : payload?.error?.message;
        throw error(message || `The gateway returned HTTP ${response.status}.`, response.status);
      }
      if (payload == null) throw error('The gateway returned an invalid response.');
      return payload;
    }

    return {
      list: (filters, signal) => call(`/api/habits${query(filters)}`, { signal }),
      due: (date, signal) => call(`/api/habits/due${query({ date })}`, { signal }),
      categories: signal => call('/api/categories', { signal }),
      tags: signal => call('/api/habits/tags', { signal }),
      templates: (filters, signal) => call(`/api/habit-templates${query(filters)}`, { signal }),
      get: (id, signal) => call(`/api/habits/${encodeURIComponent(id)}`, { signal }),
      save: (id, body) => call(id ? `/api/habits/${encodeURIComponent(id)}` : '/api/habits', { method: id ? 'PATCH' : 'POST', body }),
      change: (id, action, body) => call(`/api/habits/${encodeURIComponent(id)}/${action}`, { method: 'POST', body }),
      remove: id => call(`/api/habits/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      adopt: (id, body) => call(`/api/habit-templates/${encodeURIComponent(id)}/adopt`, { method: 'POST', body }),
      createTemplate: body => call('/api/admin/habit-templates', { method: 'POST', body }),
      deleteTemplate: id => call(`/api/admin/habit-templates/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      login: body => call('/api/auth/login', { method: 'POST', body }),
      logout: () => call('/api/auth/logout', { method: 'POST' }),
    };
  }

  function id() {
    return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  function initialFixtures() {
    const today = localDate();
    const daily = { type: 'daily' };
    const past = addDays(today, -10);
    const habits = [
      ['Read 10 pages', 'A few pages before bed, every night.', 'study', ['reading', 'evening'], daily, '21:30'],
      ['Morning movement', 'A walk or a quick stretch to start the day.', 'fitness', ['morning'], { type: 'weekdays', days: ['mon', 'wed', 'fri'] }, '07:30'],
      ['Drink more water', 'Keep a glass of water within reach.', 'health', ['wellness'], daily, '09:00'],
      ['A month of mindfulness', 'Make space for five quiet minutes.', 'mindfulness', ['wellness'], daily, null,
        { startDate: addDays(today, -3), deadline: addDays(today, 26) }],
      ['Plan tomorrow', 'Write down the one thing that matters most.', 'productivity', ['evening'], daily, null, null, 'paused'],
      ['Review spending', 'Take a look at this week’s expenses.', 'finance', [], { type: 'times_per_week', count: 2 }, null],
      ['Take a screen break', 'Put the phone away after dinner.', 'health', [], daily, null, null, 'archived'],
    ].map(([name, description, category, tags, schedule, reminderTime, challenge, status], index) => ({
      id: id(), name, description, category, tags, schedule, reminderTime, challenge: challenge ?? null,
      type: challenge ? 'challenge' : 'habit', status: status ?? 'active', pausedUntil: null,
      templateId: null, startDate: challenge?.startDate ?? past,
      createdAt: `${addDays(today, -index)}T10:00:00.000Z`, updatedAt: `${today}T10:00:00.000Z`,
      inactivePeriods: status ? [{ from: today, until: null }] : [],
    }));
    const templates = [
      ['Drink water', 'Have a glass of water with each meal.', 'health', ['water'], daily],
      ['Read before bed', 'Read at least ten pages.', 'study', ['reading'], daily],
      ['Walk for 30 days', 'Take a short walk each day.', 'fitness', ['walking'], daily, 30],
    ].map(([name, description, category, tags, schedule, duration]) => ({
      id: id(), name, description, category, tags, schedule,
      type: duration ? 'challenge' : 'habit', suggestedReminderTime: null, suggestedDurationDays: duration ?? null,
    }));
    return { habits, templates };
  }

  function makeDemo() {
    let state;
    try { state = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Use fresh demo data. */ }
    if (!state || !Array.isArray(state.habits) || !Array.isArray(state.templates)) state = initialFixtures();

    function persist() {
      try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Storage can be disabled. */ }
    }

    function decorate(habit) {
      const today = localDate();
      const status = habit.status === 'paused' && habit.pausedUntil && habit.pausedUntil <= today ? 'active' : habit.status;
      const challenge = habit.challenge && { ...habit.challenge,
        state: today < habit.challenge.startDate ? 'upcoming' : today > habit.challenge.deadline ? 'ended' : 'active' };
      return { ...habit, status, pausedUntil: status === 'paused' ? habit.pausedUntil : null, challenge };
    }

    function find(id) {
      const habit = state.habits.find(entry => entry.id === id);
      if (!habit) throw error('This habit could not be found.', 404);
      return habit;
    }

    function matches(item, filters) {
      return (!filters.category || item.category === filters.category)
        && (!filters.type || item.type === filters.type)
        && (!filters.q || item.name.toLowerCase().includes(filters.q.toLowerCase()))
        && (!filters.tag || filters.tag.split(',').every(tag => item.tags.includes(tag)));
    }

    function page(items, { page = 1, limit = 9 }) {
      return { data: items.slice((page - 1) * limit, page * limit), total: items.length, page, limit };
    }

    function put(body, existing, templateId = null) {
      const createdAt = new Date().toISOString();
      const today = localDate();
      const habit = existing
        ? { ...existing, ...body, challenge: body.challenge ? { ...existing.challenge, ...body.challenge } : existing.challenge, updatedAt: createdAt }
        : { ...body, id: id(), status: 'active', pausedUntil: null, challenge: body.challenge ?? null,
            createdAt, updatedAt: createdAt, startDate: body.challenge?.startDate ?? today, inactivePeriods: [], templateId };
      if (existing) Object.assign(existing, habit);
      else state.habits.unshift(habit);
      persist();
      return decorate(habit);
    }

    return {
      async list(filters) {
        const items = state.habits.map(decorate).filter(item => matches(item, filters)
          && (filters.status === 'all' || (filters.status ? item.status === filters.status : item.status !== 'archived')));
        const key = filters.sort?.includes('name') ? 'name' : 'createdAt';
        const order = (filters.sort || '-createdAt').startsWith('-') ? -1 : 1;
        return page(items.sort((a, b) => order * a[key].localeCompare(b[key])), filters);
      },
      async due(date = localDate()) {
        const day = weekdays[(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7];
        return { data: state.habits.map(decorate).filter(habit => habit.status !== 'archived' && date >= habit.startDate
          && (!habit.challenge || date <= habit.challenge.deadline)
          && !habit.inactivePeriods.some(period => date >= period.from && (!period.until || date < period.until))
          && (habit.schedule.type !== 'weekdays' || habit.schedule.days.includes(day))) };
      },
      async categories() { return { data: categories.map(value => ({ id: value, label: label(value) })) }; },
      async tags() {
        const tags = new Map();
        for (const habit of state.habits) for (const tag of habit.tags) tags.set(tag, (tags.get(tag) ?? 0) + 1);
        return { data: Array.from(tags, ([tag, count]) => ({ tag, count })).sort((a, b) => a.tag.localeCompare(b.tag)) };
      },
      async templates(filters) { return page(state.templates.filter(item => matches(item, filters)), filters); },
      async get(id) { return decorate(find(id)); },
      async save(id, body) { return put(body, id ? find(id) : null); },
      async change(id, action, body = {}) {
        const habit = find(id);
        const today = localDate();
        const current = decorate(habit);
        const endPeriod = () => {
          const period = habit.inactivePeriods.at(-1);
          if (period && (!period.until || today < period.until)) period.until = today;
        };
        if (current.status !== habit.status) {
          habit.status = current.status;
          habit.pausedUntil = null;
        }
        if (action === 'pause' || action === 'archive') {
          if (habit.status === 'paused') endPeriod();
          habit.status = action === 'pause' ? 'paused' : 'archived';
          habit.pausedUntil = action === 'pause' ? body.until ?? null : null;
          habit.inactivePeriods.push({ from: today, until: habit.pausedUntil });
        } else {
          endPeriod();
          habit.status = 'active';
          habit.pausedUntil = null;
        }
        habit.updatedAt = new Date().toISOString();
        persist();
        return decorate(habit);
      },
      async remove(id) {
        find(id);
        state.habits = state.habits.filter(habit => habit.id !== id);
        persist();
      },
      async adopt(id, body) {
        const template = state.templates.find(entry => entry.id === id);
        if (!template) throw error('This template could not be found.', 404);
        const { name, description, category, tags, schedule, type, suggestedReminderTime, suggestedDurationDays } = template;
        const { startDate = localDate(), ...fields } = body;
        const challenge = type === 'challenge' ? { startDate, deadline: addDays(startDate, suggestedDurationDays - 1) } : null;
        return put({ name, description, category, tags, schedule, type, reminderTime: suggestedReminderTime, ...fields, challenge }, null, id);
      },
    };
  }

  function gatewayOrigin(value) {
    const address = new URL(value);
    if (!['http:', 'https:'].includes(address.protocol) || address.username || address.password || address.search || address.hash || address.pathname !== '/') {
      throw new Error('Enter a gateway origin such as http://localhost:3000.');
    }
    return address.origin;
  }

  window.HabitData = { addDays, categories, formatDate, gatewayOrigin, label, localDate, makeDemo, makeGateway, scheduleLabel, timezone, weekdays };
}());
