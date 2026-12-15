import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RaceStore } from '../../core/race-store';
import { monthStart } from '../../core/scoring';
import { Avatar } from '../../shared/avatar';
import { Icon } from '../../shared/icon';
import { PageHeader } from '../../shared/page-header';
import { Podium } from '../../shared/podium';
import { StandingsTable } from '../../shared/standings-table';

@Component({
  selector: 'app-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, Avatar, Icon, PageHeader, Podium, StandingsTable],
  template: `
    <app-page-header
      icon="history"
      title="Race history"
      subtitle="Final rankings of every finished month, frozen when the race ended."
    />
    <div class="px-5 py-8 sm:px-10">
      @if (races().length) {
        <ol class="relative space-y-5 border-l border-white/10 pl-6 sm:ml-3 sm:pl-10">
          @for (race of races(); track race.month; let i = $index) {
            <li class="relative animate-fade-up stagger" [style.--i]="i + 2">
              <!-- timeline marker -->
              <span
                class="absolute top-6 -left-[1.95rem] grid size-4 place-items-center rounded-full border-2 border-accent bg-ink-950 sm:-left-[2.95rem]"
                aria-hidden="true"
              >
                @if (i === 0) {
                  <span class="absolute inset-0 rounded-full bg-accent/50 animate-ping-soft"></span>
                }
                <span class="size-1.5 rounded-full bg-accent"></span>
              </span>

              <details class="panel lift group overflow-hidden">
                <summary
                  class="flex cursor-pointer list-none flex-wrap items-center gap-5 p-5 hover:bg-white/[0.02] [&::-webkit-details-marker]:hidden"
                >
                  <div class="min-w-36">
                    <p class="eyebrow">Final · {{ race.standings.length }} racers</p>
                    <h2 class="text-2xl font-black tracking-wide text-white uppercase">
                      {{ race.date | date: 'MMMM' }}
                      <span class="text-slate-500">{{ race.date | date: 'y' }}</span>
                    </h2>
                  </div>

                  @if (race.winner; as w) {
                    <div class="flex items-center gap-3">
                      <span class="relative">
                        <app-icon
                          name="crown"
                          class="absolute -top-4 left-1/2 size-5 -translate-x-1/2 text-gold animate-float"
                        />
                        <app-avatar [racer]="w.employee" class="size-12 text-base !ring-gold" />
                      </span>
                      <span>
                        <span class="block font-semibold text-white">{{ w.employee.name }}</span>
                        <span class="text-xs text-gold/90"
                          >Winner · {{ w.points | number }} pts</span
                        >
                      </span>
                    </div>
                    <div class="hidden -space-x-2 sm:flex" aria-hidden="true">
                      @for (s of race.chasers; track s.employee.id) {
                        <app-avatar
                          [racer]="s.employee"
                          class="size-8 text-[0.65rem] ring-ink-900 transition-transform hover:z-10 hover:-translate-y-1"
                        />
                      }
                    </div>
                  } @else {
                    <span class="text-sm text-slate-400">No points scored</span>
                  }

                  <span
                    class="ml-auto flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300 transition group-hover:border-accent/50 group-hover:text-white"
                  >
                    <span class="group-open:hidden">Show results</span>
                    <span class="hidden group-open:inline">Hide results</span>
                    <span
                      class="transition-transform duration-300 group-open:rotate-180"
                      aria-hidden="true"
                      >▾</span
                    >
                  </span>
                </summary>
                <div class="space-y-5 border-t border-white/10 p-5 animate-fade-in">
                  <app-podium [standings]="race.standings" />
                  <app-standings-table
                    [standings]="race.standings"
                    [caption]="'Final standings for ' + (race.date | date: 'MMMM y')"
                  />
                </div>
              </details>
            </li>
          }
        </ol>
      } @else {
        <div class="panel relative overflow-hidden px-6 py-14 text-center animate-fade-up">
          <span
            class="mx-auto grid size-16 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-gold animate-float"
          >
            <app-icon name="trophy" class="size-8" />
          </span>
          <h2 class="mt-5 text-lg font-bold text-white">No finished races yet</h2>
          <p class="mx-auto mt-1 max-w-md text-sm text-slate-400">
            When this month ends at 23:59, its final ranking is frozen and shows up here. Then a new
            race starts from zero.
          </p>
        </div>
      }
    </div>
  `,
})
export class HistoryPage {
  private readonly store = inject(RaceStore);

  constructor() {
    void this.store.loadArchive();
  }

  protected readonly races = computed(() =>
    this.store.archive().map((r) => ({
      ...r,
      date: monthStart(r.month),
      winner: r.standings[0]?.points ? r.standings[0] : undefined,
      chasers: r.standings.slice(1, 5),
    })),
  );
}
