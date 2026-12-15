import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RaceStore } from '../../core/race-store';
import { formatClock, monthStart } from '../../core/scoring';
import { Icon } from '../../shared/icon';
import { PageHeader } from '../../shared/page-header';
import { Podium } from '../../shared/podium';
import { StandingsTable } from '../../shared/standings-table';
import { StatTile } from '../../shared/stat-tile';

@Component({
  selector: 'app-leaderboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, Icon, PageHeader, Podium, StandingsTable, StatTile],
  template: `
    <app-page-header
      icon="trophy"
      [title]="(start() | date: 'MMMM y') + ' leaderboard'"
      subtitle="Live standings for this month's race. Ties are broken by the earlier average arrival."
    >
      <div class="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 xl:max-w-5xl">
        <app-stat-tile icon="users" label="Racers" [value]="stats().racers" style="--i: 3" />
        <app-stat-tile
          icon="sun"
          label="In today"
          [value]="stats().inToday"
          [suffix]="' / ' + stats().racers"
          tone="text-emerald-300"
          style="--i: 4"
        />
        <app-stat-tile
          icon="bolt"
          label="On-time rate"
          [value]="stats().onTimeRate"
          suffix="%"
          tone="text-gold"
          style="--i: 5"
        />
        <app-stat-tile icon="clock" label="Avg. arrival" style="--i: 6">{{
          stats().avgArrival
        }}</app-stat-tile>
      </div>
    </app-page-header>

    <div class="space-y-6 px-5 py-6 sm:px-10">
      <section
        class="panel relative overflow-hidden px-5 pt-8 animate-fade-up stagger"
        style="--i: 3"
        aria-label="Top three"
      >
        <div
          class="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-accent/[0.06] to-transparent"
          aria-hidden="true"
        ></div>
        <app-podium [standings]="store.standings()" [stage]="true" />
      </section>

      <section class="panel overflow-hidden animate-fade-up stagger" style="--i: 5">
        <h2
          class="flex items-center gap-3 border-b border-white/10 px-5 py-4 text-sm font-semibold tracking-[0.15em] text-slate-100 uppercase"
        >
          <app-icon name="flag" class="size-5 text-accent" />
          Full standings
        </h2>
        <app-standings-table
          [standings]="store.standings()"
          [caption]="'Standings for ' + (start() | date: 'MMMM y')"
        />
      </section>
    </div>
  `,
})
export class LeaderboardPage {
  protected readonly store = inject(RaceStore);
  protected readonly start = computed(() => monthStart(this.store.month()));

  protected readonly stats = computed(() => {
    const rows = this.store.standings();
    const checkIns = rows.reduce((n, s) => n + s.checkIns, 0);
    const onTime = rows.reduce((n, s) => n + s.onTime, 0);
    const arrivals = rows.filter((s) => s.avgArrival !== undefined);
    const avg =
      arrivals.reduce((n, s) => n + s.avgArrival! * s.checkIns, 0) /
      Math.max(
        1,
        arrivals.reduce((n, s) => n + s.checkIns, 0),
      );
    return {
      racers: rows.length,
      inToday: rows.filter((s) => s.todayAt).length,
      onTimeRate: checkIns ? Math.round((onTime / checkIns) * 100) : 0,
      avgArrival: arrivals.length ? formatClock(Math.round(avg)) : '—',
    };
  });
}
