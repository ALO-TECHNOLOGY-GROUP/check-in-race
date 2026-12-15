import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'race' },
  {
    path: 'race',
    title: 'Race · Check In Race',
    loadComponent: () => import('./pages/race/race-page').then((m) => m.RacePage),
  },
  {
    path: 'leaderboard',
    title: 'Leaderboard · Check In Race',
    loadComponent: () =>
      import('./pages/leaderboard/leaderboard-page').then((m) => m.LeaderboardPage),
  },
  {
    path: 'history',
    title: 'History · Check In Race',
    loadComponent: () => import('./pages/history/history-page').then((m) => m.HistoryPage),
  },
  {
    path: 'team',
    title: 'Team · Check In Race',
    loadComponent: () => import('./pages/team/team-page').then((m) => m.TeamPage),
  },
  { path: '**', redirectTo: 'race' },
];
