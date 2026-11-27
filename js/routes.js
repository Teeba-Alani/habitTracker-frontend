// Every page of the app, in one list, grouped by part. Each member adds their own pages here, and keeps the
// files in their own folder: js/pages/service-a (Ahmed), js/pages/service-b (Teeba), js/pages/service-c (Adam),
// js/pages/shared (the shared part: accounts, settings, Google Calendar, admin).
//   path: the address   title: shown in the top bar   roles: who may open it (contract 7)   nav: shown in the top bar
// Admins never see personal habit pages (contract 7), so personal pages are roles: ['user'] only.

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
  // --- service-a: Habits (Ahmed). Add e.g.
  //     { path: '/habits', title: 'My habits', page: HabitsPage, roles: ['user'], nav: true },

  // --- service-b: Streaks and Checklists (Teeba). Add e.g.
  //     { path: '/checklist', title: 'Today', page: ChecklistPage, roles: ['user'], nav: true },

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
