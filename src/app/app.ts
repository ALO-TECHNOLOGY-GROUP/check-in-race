import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ConnectBanner } from './shared/connect-banner';
import { Icon, IconName } from './shared/icon';
import { Mountains } from './shared/mountains';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
}

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ConnectBanner, Icon, Mountains],
  templateUrl: './app.html',
})
export class App {
  protected readonly nav: NavItem[] = [
    { path: '/race', label: 'Race', icon: 'flag' },
    { path: '/leaderboard', label: 'Leaderboard', icon: 'trophy' },
    { path: '/history', label: 'History', icon: 'history' },
    { path: '/team', label: 'Team', icon: 'users' },
  ];
}
