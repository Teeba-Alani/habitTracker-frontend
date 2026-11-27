# Ahmed: habit pages (service-a)

Put the habit pages here (for example `HabitsPage.js`, `DueHabitsPage.js`, `TemplatesPage.js`), then:

1. add their API calls to `js/lib/api.js` (the "service-a" section);
2. add one line per page to `js/routes.js`, e.g.
   `{ path: '/habits', title: 'My habits', page: HabitsPage, roles: ['user'], nav: true }`.

The design is already shared: `css/base.css` is your `styles.css`, so `.habit-card`, `.filters`, `.card-grid`,
dialogs and toasts work as in habittracker-frontend-servicea. Use `h(...)` from `js/lib/react.js` and the helpers
in `js/components/` (Hero, StatTile, Panel, Empty, Segmented, Pager...).
