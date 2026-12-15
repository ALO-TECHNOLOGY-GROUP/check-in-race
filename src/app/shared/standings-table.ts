import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Standing } from '../core/models';
import { formatClock } from '../core/scoring';
import { Avatar } from './avatar';

/** Full ranking table, used for the live leaderboard and archived races. */
@Component({
  selector: 'app-standings-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, Avatar],
  template: `
    <div class="overflow-x-auto">
      <table class="w-full min-w-[40rem] text-left text-sm">
        <caption class="sr-only">
          {{
            caption()
          }}
        </caption>
        <thead class="text-xs tracking-wider text-slate-400 uppercase">
          <tr class="border-b border-white/10">
            <th scope="col" class="w-12 px-4 py-3">#</th>
            <th scope="col" class="px-2 py-3">Employee</th>
            <th scope="col" class="px-2 py-3 text-right">Points</th>
            <th scope="col" class="px-2 py-3 text-right">Gap</th>
            <th scope="col" class="px-2 py-3 text-right">Check-ins</th>
            <th scope="col" class="px-2 py-3 text-right">On time</th>
            <th scope="col" class="px-4 py-3 text-right">Avg. arrival</th>
          </tr>
        </thead>
        <tbody>
          @for (s of rows(); track s.employee.id) {
            <tr
              class="border-b border-white/[0.06] transition-colors last:border-b-0 hover:bg-white/[0.04] animate-fade-up stagger"
              [style.--i]="$index"
            >
              <td class="px-4 py-3 text-base font-semibold tabular-nums" [class]="s.tone">
                {{ s.rank }}
              </td>
              <th scope="row" class="px-2 py-3 font-semibold text-white">
                <span class="flex items-center gap-3">
                  <app-avatar [racer]="s.employee" class="size-9 text-sm" />
                  {{ s.employee.name }}
                </span>
              </th>
              <td class="px-2 py-3 text-right font-semibold text-white tabular-nums">
                {{ s.points | number }}
                <span
                  class="mt-1.5 ml-auto block h-1 w-24 overflow-hidden rounded-full bg-white/[0.06]"
                >
                  <span
                    class="block h-full origin-left rounded-full bg-gradient-to-r from-accent-strong to-lane animate-grow-x stagger"
                    [style.width.%]="s.share"
                    [style.--i]="$index + 3"
                  ></span>
                </span>
              </td>
              <td class="px-2 py-3 text-right text-slate-400 tabular-nums">
                {{ s.gap ? '−' + (s.gap | number) : '—' }}
              </td>
              <td class="px-2 py-3 text-right tabular-nums">{{ s.checkIns }}</td>
              <td class="px-2 py-3 text-right tabular-nums">{{ s.onTime }}</td>
              <td class="px-4 py-3 text-right tabular-nums">{{ s.avg }}</td>
            </tr>
          } @empty {
            <tr>
              <td colspan="7" class="px-4 py-8 text-center text-slate-400">No racers.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class StandingsTable {
  readonly standings = input.required<Standing[]>();
  readonly caption = input('Standings');

  protected readonly rows = computed(() => {
    const leader = this.standings()[0]?.points ?? 0;
    return this.standings().map((s) => ({
      ...s,
      gap: leader - s.points,
      share: leader > 0 ? (s.points / leader) * 100 : 0,
      tone: ['text-gold', 'text-silver', 'text-bronze'][s.rank - 1] ?? 'text-slate-400',
      avg: s.avgArrival === undefined ? '—' : formatClock(s.avgArrival),
    }));
  });
}
