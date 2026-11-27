# Ritual · Habit Tracker frontend (Group 03)

The website of **Habit Tracker with Streaks**, in the team's **ritual.** design. Built with **HTML, CSS,
JavaScript and React only**: React 18.3.1 is kept in `vendor/` (official production files) and components are
plain JavaScript (`h(...)` = `React.createElement`), so there is **no build step, no JSX and no npm packages**.
The browser only ever talks to the gateway at `/api` on the same site (contract 3.1).

## Pages

| Page | Address | Who | Backend |
|---|---|---|---|
| Sign in / create account | `/login` | everyone | shared service (Cognito) |
| Dashboard | `/dashboard` | user | service-c |
| Calendar | `/calendar` | user | service-c |
| Milestones | `/milestones` | user | service-c |
| Settings: profile + Google Calendar | `/settings` | user | shared service + service-c |
| Statistics | `/admin/analytics` | admin | service-c |
| Users (deactivate / reactivate) | `/admin/users` | admin | shared service |
| Audit log | `/admin/audit-logs` | admin | shared service |
| Habit pages | `/habits` ... | user | service-a (Ahmed, `js/pages/habits/`) |
| Checklist, streaks, challenges, notes | `/checklist` ... | user | service-b (Teeba, `js/pages/streaks/`) |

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
css/style.css            shared-app styles on top of base.css (calendar, charts, tables, forms...)
assets/                  ritual-planner.png (hero photo, from Ahmed's frontend)
vendor/                  React 18.3.1 + ReactDOM (official files, MIT licence)
js/main.js               starts the app: sign-in, routing, roles
js/routes.js             THE LIST OF PAGES: add yours here
js/lib/                  api.js (ONE file for every API call), session.js, router.js, format.js, react.js
js/components/           Layout (header), brand (logo, Hero, StatTile), ui (Panel, Empty, Progress...), Pager
js/pages/shared/         Adam (shared service): sign-in, admin users, audit log
js/pages/time/           Adam (service-c): dashboard, calendar, milestones, settings, statistics
js/pages/habits/         Ahmed (service-a): see the README there
js/pages/streaks/        Teeba (service-b): see the README there
nginx/                   nginx settings for the Docker image (security headers, /api proxy)
dev-server.js            local server for development (plain Node.js)
tests/                   tests for the API file and the date helpers
```

To add a page: create it in your folder, add its API calls to `js/lib/api.js`, and add one line to `js/routes.js`.

## Security

- Only `/api` on the same site is called; the gateway checks the Cognito token on every request.
- User text is rendered by React as text, never as HTML (no `dangerouslySetInnerHTML`).
- Content-Security-Policy: scripts, styles, images and connections only from this site; `X-Frame-Options: DENY`,
  `nosniff`, `no-referrer` (`nginx/default.conf.template`, same headers in `dev-server.js`).
- The token lives in `sessionStorage` (gone when the tab closes); a 401 from the API signs the user out.
- Google sign-in only redirects to `https://accounts.google.com`.
