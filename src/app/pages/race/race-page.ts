import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RaceStore } from '../../core/race-store';
import { formatClock, minutesOfDay, monthEnd, monthStart, scoringTiers } from '../../core/scoring';
import { Avatar } from '../../shared/avatar';
import { CountUp } from '../../shared/count-up';
import { Icon } from '../../shared/icon';
import { Mountains } from '../../shared/mountains';
import { Podium } from '../../shared/podium';
import { CheckInPanel } from './check-in-panel';

@Component({
  selector: 'app-race-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    Avatar,
    CountUp,
    Icon,
    Mountains,
    Podium,
    CheckInPanel,
  ],
  templateUrl: './race-page.html',
})
export class RacePage {
  protected readonly store = inject(RaceStore);

  protected readonly start = computed(() => monthStart(this.store.month()));
  protected readonly end = computed(() => monthEnd(this.store.month()));

  protected readonly deadline = computed(() =>
    formatClock(minutesOfDay(this.store.settings().checkInTime)),
  );

  protected readonly tiers = computed(() =>
    scoringTiers(this.store.settings()).map((t) => ({
      time: formatClock(t.minutes),
      points: t.points,
    })),
  );

  protected readonly daysLeft = computed(
    () => this.store.raceDayCount() - Math.round(this.store.pace() * this.store.raceDayCount()),
  );

  /** Each racer's position on the track: 0% = start, 100% = a perfect month at the finish. */
  protected readonly lanes = computed(() => {
    const max = this.store.maxPossible();
    return this.store.standings().map((s) => {
      const pct = max > 0 ? Math.min(100, (s.points / max) * 100) : 0;
      return {
        ...s,
        pct,
        chipOnLeft: pct > 78,
        tone: ['text-gold', 'text-silver', 'text-bronze'][s.rank - 1] ?? 'text-slate-400',
      };
    });
  });

  protected readonly pacePct = computed(() => this.store.pace() * 100);
}
