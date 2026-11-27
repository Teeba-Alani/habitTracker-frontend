# Ahmed: habit pages (service-a)

Ahmed's habit app, converted from his standalone version (commit 30aa1f5) into pages of the shared app, so users
sign in once and see everything in one top bar. Same features, same look (`css/base.css` is his `styles.css`).

| Page | Address | Who |
|---|---|---|
| My habits: library, status tabs, search, filters, tags, sorting, paging; create, edit, pause, resume, archive, restore, delete | `/habits` | user |
| Due habits: what is scheduled today or on one of the 7 days before | `/habits/due` | user |
| Templates: use a template (users), create and delete templates (admins) | `/templates` | user, admin |

Files:

- `HabitsPage.js`, `DueHabitsPage.js`, `TemplatesPage.js`: the three pages
- `parts.js`: cards, filters, paging, messages and the dialog handling shared by the pages
- `forms.js`: the dialogs (habit / template editor, confirmation, details)
- `habit-utils.js`: categories, dates, schedule labels, error messages
- `css/service-a.css`: the tabs between the three pages

All calls are in the "service-a" section of `js/lib/api.js` and go through the gateway at `/api`.
His demo mode and his own sign-in dialog are not needed any more: the shared sign-in page is used for every service.
