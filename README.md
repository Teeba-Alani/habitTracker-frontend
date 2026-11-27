# Ritual · Habit Tracker frontend (Group 03)

The website of **Habit Tracker with Streaks**, in the team's **ritual.** design. Built with **HTML, CSS,
JavaScript and React only**: React 18.3.1 is kept in `vendor/` (official production files) and components are
plain JavaScript (`h(...)` = `React.createElement`), so there is **no build step, no JSX and no npm packages**.
The browser only ever talks to the gateway at `/api` on the same site (contract 3.1).

## Pages

| Page | Address | Who | Backend |
|---|---|---|---|
| My habits, due habits, templates (admins manage templates) | `/habits`, `/habits/due`, `/templates` | user / admin | service-a (Ahmed, `js/pages/service-a/`) |
| Today (checklist), streaks, challenges, missed days | `/checklist`, `/streaks`, `/challenges`, `/missed-days` | user | service-b (Teeba, `js/pages/service-b/`) |
| Dashboard, calendar, milestones | `/dashboard`, `/calendar`, `/milestones` | user | service-c (Adam, `js/pages/service-c/`) |
| Platform statistics | `/admin/analytics` | admin | service-c (Adam, `js/pages/service-c/`) |
| Sign in / create account, settings + Google Calendar | `/login`, `/settings` | everyone / user | shared part (Adam, `js/pages/shared/`) |
| Users (deactivate / reactivate), audit log | `/admin/users`, `/admin/audit-logs` | admin | shared part (Adam, `js/pages/shared/`) |

Admins only see admin pages; users only see personal pages (contract 7). The server checks this again.

## Run it (Git Bash)

With the backends running (the gateway / shared-service on port 3000):

```bash
npm start      # http://localhost:8080 : serves the pages and forwards /api to http://localhost:3000
npm test       # Node's built-in test runner (no packages)
```

Other addresses: `GATEWAY_URL=http://localhost:3000 PORT=8080 npm start`.
**Docker:** `docker build -t frontend .` gives an nginx image (non-root, port 8080) that serves the same files and
forwards `/api` to `API_UPSTREAM` (default `http://gateway:3000`); set it in the team's Docker Compose.

## Folder layout

```
index.html               loads the styles, React (vendor/) and js/main.js
css/base.css             the ritual. design by Ahmed (his styles.css, unchanged): colours, header, hero, cards
css/app.css              app frame on top of base.css: panels, messages, progress, toolbar, loading
css/service-a.css        service-a pages: the tabs between the habit pages
css/service-b.css        service-b pages: checklist, streaks, challenges, missed-day notes
css/service-c.css        service-c pages: dashboard charts, calendar, milestones
css/shared.css           shared pages: sign-in, settings, admin tables
assets/                  ritual-planner.png (hero photo, from Ahmed's frontend)
vendor/                  React 18.3.1 + ReactDOM (official files, MIT licence)
js/main.js               starts the app: sign-in, routing, roles
js/routes.js             THE LIST OF PAGES: add yours here
js/lib/                  api.js (ONE file for every API call), session.js, router.js, format.js, react.js
js/components/           Layout (header), brand (logo, Hero, StatTile), ui (Panel, Empty, Progress...), Pager
js/pages/service-a/      Ahmed (service-a, Habits): my habits, due habits, templates
js/pages/service-b/      Teeba (service-b, Streaks): today checklist, streaks, challenges, missed days
js/pages/service-c/      Adam (service-c, Time): dashboard, calendar, milestones, admin statistics
js/pages/shared/         shared part (built by Adam): sign-in, settings + Google Calendar, admin users, audit log
nginx/                   nginx settings for the Docker image (security headers, /api proxy)
dev-server.js            local server for development (plain Node.js)
tests/                   tests for the API file and the date helpers
```

To add a page: create it in your folder, add its API calls to your section of `js/lib/api.js`, add one line to
`js/routes.js`, and put page-only styles in `css/service-a.css` / `css/service-b.css` (link it in `index.html`).

## Security

- Only `/api` on the same site is called; the gateway checks the Cognito token on every request.
- User text is rendered by React as text, never as HTML (no `dangerouslySetInnerHTML`).
- Content-Security-Policy: scripts, styles, images and connections only from this site; `X-Frame-Options: DENY`,
  `nosniff`, `no-referrer` (`nginx/default.conf.template`, same headers in `dev-server.js`).
- The token lives in `sessionStorage` (gone when the tab closes); a 401 from the API signs the user out.
- Google sign-in only redirects to `https://accounts.google.com`.
