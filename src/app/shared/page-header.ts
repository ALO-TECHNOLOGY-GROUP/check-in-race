import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon, IconName } from './icon';
import { Mountains } from './mountains';

/** Page title band with scenery. Extra content (e.g. stat tiles) is projected below the title. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Mountains],
  host: {
    class: 'relative block overflow-hidden border-b border-white/10 px-5 pt-8 pb-7 sm:px-10',
  },
  template: `
    <div
      class="pointer-events-none absolute inset-0 bg-gradient-to-br from-ink-950 via-ink-900 to-[#1b2535]"
      aria-hidden="true"
    ></div>
    <div
      class="pointer-events-none absolute -top-24 right-[12%] size-72 rounded-full bg-accent/10 blur-3xl animate-glow"
      aria-hidden="true"
    ></div>
    <app-mountains class="absolute -right-[6%] bottom-0 h-32 w-[80%] opacity-50 animate-drift" />

    <div class="relative flex items-center gap-4">
      @if (icon(); as name) {
        <span
          class="grid size-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.05] text-accent shadow-[0_0_30px_-10px] shadow-accent/60 animate-pop"
        >
          <app-icon [name]="name" class="size-7" />
        </span>
      }
      <div class="min-w-0 animate-fade-up">
        <p class="eyebrow">{{ eyebrow() }}</p>
        <h1 class="mt-1 text-3xl font-black tracking-wide text-white uppercase sm:text-4xl">
          {{ title() }}
        </h1>
      </div>
    </div>
    @if (subtitle()) {
      <p
        class="relative mt-3 max-w-2xl text-sm text-slate-400 animate-fade-up stagger"
        style="--i: 2"
      >
        {{ subtitle() }}
      </p>
    }
    <div class="relative">
      <ng-content />
    </div>
  `,
})
export class PageHeader {
  readonly eyebrow = input('Department check-in race');
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly icon = input<IconName>();
}
