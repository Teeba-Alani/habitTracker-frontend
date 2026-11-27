# Teeba: streaks pages (service-b)

Put the checklist, streaks, challenges and missed-note pages here (for example `ChecklistPage.js`), then:

1. add their API calls to `js/lib/api.js` (the "service-b" section);
2. add one line per page to `js/routes.js`, e.g.
   `{ path: '/checklist', title: 'Today', page: ChecklistPage, roles: ['user'], nav: true }`.

Use `h(...)` from `js/lib/react.js`, the team design in `css/base.css` + `css/app.css`, and the helpers in
`js/components/` (Hero, StatTile, Panel, Empty, Segmented, Progress, Pager...).
