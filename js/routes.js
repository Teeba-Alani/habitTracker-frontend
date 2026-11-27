// Every page of the app, in one list. Each member adds their own pages here (and their files under js/pages/<area>/).
//   path:  the address        roles: who may open it (contract section 7)        nav: shown in the top bar
// Admins never see personal habit pages (contract 7), so personal pages are roles: ['user'] only.
import { DashboardPage } from './pages/time/DashboardPage.js';
import { CalendarPage } from './pages/time/CalendarPage.js';
import { MilestonesPage } from './pages/time/MilestonesPage.js';
import { SettingsPage } from './pages/time/SettingsPage.js';
import { AdminAnalyticsPage } from './pages/time/AdminAnalyticsPage.js';
import { AdminUsersPage } from './pages/shared/AdminUsersPage.js';
import { AdminAuditPage } from './pages/shared/AdminAuditPage.js';

export const routes = [
  // --- Ahmed (habits): add e.g. { path: '/habits', title: 'My habits', page: HabitsPage, roles: ['user'], nav: true },
  // --- Teeba (streaks): add e.g. { path: '/checklist', title: 'Today', page: ChecklistPage, roles: ['user'], nav: true },

  // --- Adam (time management) ---
  { path: '/dashboard', title: 'Dashboard', page: DashboardPage, roles: ['user'], nav: true },
  { path: '/calendar', title: 'Calendar', page: CalendarPage, roles: ['user'], nav: true },
  { path: '/milestones', title: 'Milestones', page: MilestonesPage, roles: ['user'], nav: true },
  { path: '/settings', title: 'Settings', page: SettingsPage, roles: ['user'], nav: true },
  { path: '/admin/analytics', title: 'Statistics', page: AdminAnalyticsPage, roles: ['admin'], nav: true },

  // --- Adam (shared service): admin account management and the audit log ---
  { path: '/admin/users', title: 'Users', page: AdminUsersPage, roles: ['admin'], nav: true },
  { path: '/admin/audit-logs', title: 'Audit log', page: AdminAuditPage, roles: ['admin'], nav: true },
];

// Where "/" goes after login.
export const homeFor = (user) => (user.role === 'admin' ? '/admin/analytics' : '/dashboard');
