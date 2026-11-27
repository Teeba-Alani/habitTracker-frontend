// The ritual. look shared by the whole team, using the same markup and class names as Ahmed's habit pages
// (css/base.css): the logo, the hero card with the planner photo, and the stat cards.
import { h } from '../lib/react.js';
import { Link } from '../lib/router.js';

export const Brand = ({ to = '/' }) =>
  h(Link, { to, className: 'brand', 'aria-label': 'Ritual home' },
    h('span', { className: 'brand-symbol', 'aria-hidden': 'true' }, h('i'), h('b')),
    h('span', null, 'ritual', h('span', { className: 'brand-dot' }, '.')));

// "Friday, November 27" for today, in the user's own clock.
export const todayLong = () => new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });

export const Hero = ({ title, text, action }) =>
  h('section', { className: 'hero', 'aria-labelledby': 'page-title' },
    h('div', { className: 'hero-content' },
      h('p', { className: 'hero-date' }, h('span', { className: 'tiny-calendar', 'aria-hidden': 'true' }), todayLong()),
      h('h1', { id: 'page-title' }, title),
      text ? h('p', { className: 'hero-description' }, text) : null,
      action || null));

// tone: sage | gold | lavender | rose. icon: a text symbol, as in Ahmed's stat cards (✦ ◷ ◇).
export const StatTile = ({ icon, tone = 'sage', label, value, hint, children }) =>
  h('div', { className: 'stat-card' },
    h('span', { className: `tile ${tone}`, 'aria-hidden': 'true' }, icon),
    h('div', { className: 'stat-copy' },
      h('span', { className: 'stat-label' }, label),
      h('strong', null, value),
      hint ? h('small', null, hint) : null,
      children));
