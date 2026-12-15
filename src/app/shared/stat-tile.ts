import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CountUp } from './count-up';
import { Icon, IconName } from './icon';

/** A small labelled figure. Pass `value` to count up, or project text instead. */
@Component({
  selector: 'app-stat-tile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CountUp, Icon],
  host: {
    class:
      'lift flex items-center gap-3 rounded-xl border border-white/10 bg-ink-950/60 px-4 py-3 backdrop-blur animate-fade-up stagger',
  },
  template: `
    <span
      class="grid size-10 shrink-0 place-items-center rounded-lg bg-white/[0.06]"
      [class]="tone()"
    >
      <app-icon [name]="icon()" class="size-5" />
    </span>
    <span class="min-w-0">
      <span class="block text-[0.65rem] font-medium tracking-[0.18em] text-slate-400 uppercase">{{
        label()
      }}</span>
      <span class="block text-xl font-bold text-white">
        @if (value() !== undefined) {
          <app-count-up [value]="value()!" />{{ suffix() }}
        } @else {
          <ng-content />
        }
      </span>
    </span>
  `,
})
export class StatTile {
  readonly icon = input.required<IconName>();
  readonly label = input.required<string>();
  readonly value = input<number>();
  readonly suffix = input('');
  readonly tone = input('text-accent');
}
