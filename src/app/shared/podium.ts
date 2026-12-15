import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Standing } from '../core/models';
import { Avatar } from './avatar';
import { CountUp } from './count-up';
import { Icon } from './icon';

const MEDAL = [
  {
    card: 'border-gold/60 text-gold shadow-[0_0_24px_-8px] shadow-gold/60',
    ring: '!ring-gold',
    text: 'text-gold',
    step: 'h-40 from-gold/30 border-gold/50',
  },
  {
    card: 'border-silver/50 text-silver',
    ring: '!ring-silver',
    text: 'text-silver',
    step: 'h-28 from-silver/20 border-silver/40',
  },
  {
    card: 'border-bronze/50 text-bronze',
    ring: '!ring-bronze',
    text: 'text-bronze',
    step: 'h-20 from-bronze/20 border-bronze/40',
  },
];

/**
 * The top three racers: compact medal cards, or (with `stage`) an animated podium
 * laid out 2-1-3 with steps that rise.
 */
@Component({
  selector: 'app-podium',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, CountUp, Icon],
  template: `
    @if (stage()) {
      <ol class="mx-auto grid max-w-2xl grid-cols-3 items-end gap-3 sm:gap-5">
        @for (p of staged(); track p.s.employee.id) {
          <li class="flex flex-col items-center" [style.order]="p.order">
            <div
              class="relative mb-3 flex flex-col items-center animate-pop stagger"
              [style.--i]="p.delay + 6"
            >
              @if (p.s.rank === 1) {
                <app-icon
                  name="crown"
                  class="mb-1 size-8 text-gold drop-shadow-[0_0_10px_rgb(233_196_106/0.7)] animate-float"
                />
              }
              <app-avatar
                [racer]="p.s.employee"
                [class]="(p.s.rank === 1 ? 'size-20 text-2xl ' : 'size-16 text-xl ') + p.medal.ring"
                class="shadow-xl shadow-black/60"
              />
              <span class="mt-2 max-w-full truncate text-center font-semibold text-white">{{
                p.s.employee.name
              }}</span>
              <span class="text-sm text-slate-300"><app-count-up [value]="p.s.points" /> pts</span>
            </div>
            <div
              class="relative w-full origin-bottom overflow-hidden rounded-t-xl border border-b-0 bg-gradient-to-b to-transparent animate-rise stagger"
              [class]="p.medal.step"
              [style.--i]="p.delay"
            >
              <span class="sr-only">Rank {{ p.s.rank }}</span>
              <span
                class="absolute inset-x-0 top-3 text-center text-4xl font-black italic opacity-80"
                [class]="p.medal.text"
                aria-hidden="true"
                >{{ p.s.rank }}</span
              >
              <span class="gleam absolute inset-0 opacity-20"></span>
            </div>
          </li>
        } @empty {
          <li class="col-span-3 text-center text-sm text-slate-400">No racers yet.</li>
        }
      </ol>
    } @else {
      <ol class="grid gap-3 sm:grid-cols-3">
        @for (s of top(); track s.employee.id; let i = $index) {
          <li
            class="lift flex items-center gap-3 rounded-lg border bg-white/[0.03] px-3 py-2.5 animate-fade-up stagger"
            [class]="medal[i]!.card"
            [style.--i]="i"
          >
            <span
              class="grid size-8 shrink-0 -skew-x-12 place-items-center rounded border border-current text-lg font-black italic"
              aria-hidden="true"
              >{{ s.rank }}</span
            >
            <span class="sr-only">Rank {{ s.rank }}:</span>
            <app-avatar [racer]="s.employee" class="size-8 text-xs" [class]="medal[i]!.ring" />
            <span class="min-w-0 flex-1 truncate font-semibold text-white">{{
              s.employee.name
            }}</span>
            <span class="shrink-0 text-sm text-slate-300"
              ><app-count-up [value]="s.points" /> pts</span
            >
          </li>
        } @empty {
          <li class="text-sm text-slate-400">No racers yet.</li>
        }
      </ol>
    }
  `,
})
export class Podium {
  readonly standings = input.required<Standing[]>();
  readonly stage = input(false);

  protected readonly top = computed(() => this.standings().slice(0, 3));
  protected readonly medal = MEDAL;

  /** Visual order 2-1-3; third rises first, winner last. */
  protected readonly staged = computed(() =>
    this.top().map((s, i) => ({
      s,
      medal: MEDAL[i]!,
      order: [2, 1, 3][i],
      delay: [4, 2, 0][i]!,
    })),
  );
}
