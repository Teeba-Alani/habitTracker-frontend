// Every page of the app, in one list, grouped by part. Each member adds their own pages here, and keeps the
// files in their own folder: js/pages/service-a (Ahmed), js/pages/service-b (Teeba), js/pages/service-c (Adam),
// js/pages/shared (the shared part: accounts, settings, Google Calendar, admin).
//   path: the address   title: shown in the top bar   roles: who may open it (contract 7)
//   nav: true = in the top bar for everyone in roles, or a list of roles, e.g. ['admin']
//   parent: the top-bar link to highlight for a page that is not in the top bar itself
// Admins never see personal habit pages (contract 7), so personal pages are roles: ['user'] only.

// --- service-a: Habits (Ahmed) ---
import { HabitsPage } from './pages/service-a/HabitsPage.js';
import { DueHabitsPage } from './pages/service-a/DueHabitsPage.js';
import { TemplatesPage } from './pages/service-a/TemplatesPage.js';

// --- service-b: Streaks and Checklists (Teeba) ---
import { ChecklistPage } from './pages/service-b/ChecklistPage.js';
import { StreaksPage } from './pages/service-b/StreaksPage.js';
import { ChallengesPage } from './pages/service-b/ChallengesPage.js';
import { MissedNotesPage } from './pages/service-b/MissedNotesPage.js';

// --- service-c: Time Management (Adam) ---
import { DashboardPage } from './pages/service-c/DashboardPage.js';
import { CalendarPage } from './pages/service-c/CalendarPage.js';
import { MilestonesPage } from './pages/service-c/MilestonesPage.js';
import { AdminAnalyticsPage } from './pages/service-c/AdminAnalyticsPage.js';

// --- shared part (built by Adam): profile, settings, Google Calendar, admin accounts, audit log ---
import { SettingsPage } from './pages/shared/SettingsPage.js';
import { AdminUsersPage } from './pages/shared/AdminUsersPage.js';
import { AdminAuditPage } from './pages/shared/AdminAuditPage.js';

export const routes = [
  // --- service-a: Habits (Ahmed). One "Habits" link in the top bar; Due habits and Templates are tabs on the page.
  { path: '/habits', title: 'Habits', page: HabitsPage, roles: ['user'], nav: true },
  { path: '/habits/due', title: 'Due habits', page: DueHabitsPage, roles: ['user'], parent: '/habits' },
  { path: '/templates', title: 'Templates', page: TemplatesPage, roles: ['user', 'admin'], nav: ['admin'], parent: '/habits' },

  // --- service-b: Streaks and Checklists (Teeba) ---
  { path: '/checklist', title: 'Today', page: ChecklistPage, roles: ['user'], nav: true },
  { path: '/streaks', title: 'Streaks', page: StreaksPage, roles: ['user'], nav: true },
  { path: '/challenges', title: 'Challenges', page: ChallengesPage, roles: ['user'], nav: true },
  { path: '/missed-days', title: 'Missed days', page: MissedNotesPage, roles: ['user'], nav: true },

  // --- service-c: Time Management (Adam) ---
  { path: '/dashboard', title: 'Dashboard', page: DashboardPage, roles: ['user'], nav: true },
  { path: '/calendar', title: 'Calendar', page: CalendarPage, roles: ['user'], nav: true },
  { path: '/milestones', title: 'Milestones', page: MilestonesPage, roles: ['user'], nav: true },
  { path: '/admin/analytics', title: 'Statistics', page: AdminAnalyticsPage, roles: ['admin'], nav: true },

  // --- shared part ---
  { path: '/settings', title: 'Settings', page: SettingsPage, roles: ['user'], nav: true },
  { path: '/admin/users', title: 'Users', page: AdminUsersPage, roles: ['admin'], nav: true },
  { path: '/admin/audit-logs', title: 'Audit log', page: AdminAuditPage, roles: ['admin'], nav: true },
  // (The sign-in page, js/pages/shared/LoginPage.js, is shown by js/main.js when nobody is signed in.)
];

// Where "/" goes after sign-in.
export const homeFor = (user) => (user.role === 'admin' ? '/admin/analytics' : '/dashboard');
