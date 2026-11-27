# Teeba: streaks pages (service-b)

Pages for **streaks-service** (check-ins, streaks, challenge progress, missed-day notes). The browser only calls the
gateway at `/api`; the gateway adds `X-Internal-Token`, `X-User-Id`, `X-User-Role`, `X-User-Timezone` (and
`X-User-Week-Starts-On`) and forwards these paths to streaks-service on port 3002.

| Page | Address | File | API calls (`js/lib/api.js`, service-b section) |
|---|---|---|---|
| Today (checklist) | `/checklist` | `ChecklistPage.js` | `GET /checklists?date=`, `POST /checkins`, `DELETE /checkins/:id`, `GET /missed-notes/pending` |
| Streaks | `/streaks` | `StreaksPage.js` | `GET /streaks?sort=`, `GET /habits` (names) |
| Challenges | `/challenges` | `ChallengesPage.js` | `GET /challenges?state=` |
| Missed days | `/missed-days` | `MissedNotesPage.js` | `GET/POST/PATCH/DELETE /missed-notes`, `/missed-notes/reasons`, `/missed-notes/pending` |

Other files: `shared.js` (missed-day note dialog, habit names, toast, "today" in the user's time zone, remembered
"Not now"), `logic.js` (pure helpers, tested in `tests/streaks.test.js`). Styles: `css/service-b.css`.

How it follows the streaks-service notes:
- "Today" comes from the user's time zone (`session.user.timezone`), never `toISOString()`; it is recomputed and the
  checklist refetched when the tab comes back into view.
- The check-in button is optimistic and rolls back on an error; the `streak` / `challengeProgress` returned by
  `POST` / `DELETE /api/checkins` update the card without a refetch.
- You can check in for today or the 7 days before (the day chooser above the checklist).
- After the checklist loads, `GET /missed-notes/pending` decides whether to ask "what got in the way?". The reasons come
  from `/missed-notes/reasons`; "Other" needs text; "Not now" is remembered in this browser.
- Challenges show `completedDays / dueDaysTotal` with the 80% pass mark; weekly habits show "2 of 3 this week" and
  streaks in weeks (`unit`).
