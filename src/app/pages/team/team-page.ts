import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Employee } from '../../core/models';
import { RaceStore, messageOf } from '../../core/race-store';
import { Avatar } from '../../shared/avatar';
import { AvatarPicker } from '../../shared/avatar-picker';
import { CountUp } from '../../shared/count-up';
import { Icon } from '../../shared/icon';
import { PageHeader } from '../../shared/page-header';

@Component({
  selector: 'app-team-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvatarPicker, Avatar, CountUp, Icon, PageHeader],
  template: `
    <app-page-header
      icon="users"
      title="Our department"
      subtitle="Everyone in the department races. Tap an avatar to change it."
    />
    <div class="grid gap-6 px-5 py-6 sm:px-10">
      @if (error()) {
        <p
          class="rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 xl:col-span-2 animate-shake"
          role="alert"
        >
          {{ error() }}
        </p>
      }

      <section aria-labelledby="roster-title" class="min-w-0">
        <h2
          id="roster-title"
          class="mb-4 flex items-center gap-3 text-sm font-semibold tracking-[0.15em] text-slate-100 uppercase"
        >
          <app-icon name="users" class="size-5 text-accent" />
          Racers ({{ store.racers().length }})
        </h2>
        <ul class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3 min-[1800px]:grid-cols-4">
          @for (e of employees(); track e.id; let i = $index) {
            @let s = standing().get(e.id);
            <li
              class="panel lift relative flex flex-col overflow-hidden animate-fade-up stagger"
              [class.opacity-50]="!e.active"
              [style.--i]="i"
            >
              <div
                class="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-accent/[0.08] to-transparent"
                aria-hidden="true"
              ></div>
              <div class="relative flex items-center gap-4 p-5">
                <button
                  type="button"
                  class="group/av relative rounded-full disabled:cursor-default"
                  [disabled]="!e.active"
                  attr.aria-label="Change {{ e.name }}’s avatar"
                  [title]="e.active ? 'Change avatar' : ''"
                  (click)="openPicker(e)"
                >
                  <app-avatar
                    [racer]="e"
                    class="size-14 text-lg transition group-enabled/av:group-hover/av:scale-105"
                    [class]="s?.rank === 1 && s.points > 0 ? '!ring-gold' : ''"
                  />
                  @if (e.active) {
                    <span
                      class="absolute -top-1 -left-1 grid size-6 place-items-center rounded-full border-2 border-ink-900 bg-accent text-ink-950 opacity-80 transition group-hover/av:opacity-100"
                      aria-hidden="true"
                      ><app-icon name="pencil" class="size-3"
                    /></span>
                  }
                  @if (s?.todayAt) {
                    <span
                      class="absolute -right-0.5 -bottom-0.5 flex size-4"
                      title="Checked in today"
                    >
                      <span
                        class="absolute inset-0 rounded-full bg-emerald-400 animate-ping-soft"
                      ></span>
                      <span
                        class="relative size-4 rounded-full border-2 border-ink-900 bg-emerald-400"
                      ></span>
                    </span>
                  }
                </button>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-lg font-semibold text-white">{{ e.name }}</p>
                  <p class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                    @if (!e.active) {
                      <span class="rounded-full bg-white/10 px-2 py-0.5 text-slate-300"
                        >Removed</span
                      >
                    } @else if (s?.todayAt) {
                      <span class="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300"
                        >In today</span
                      >
                    } @else {
                      <span class="rounded-full bg-white/[0.06] px-2 py-0.5 text-slate-400"
                        >Not in yet</span
                      >
                    }
                  </p>
                </div>
              </div>

              @if (e.active && s) {
                <dl class="relative grid grid-cols-3 border-t border-white/[0.06] text-center">
                  <div class="py-3">
                    <dt class="text-[0.6rem] tracking-[0.18em] text-slate-500 uppercase">Rank</dt>
                    <dd class="text-lg font-bold text-white tabular-nums">#{{ s.rank }}</dd>
                  </div>
                  <div class="border-x border-white/[0.06] py-3">
                    <dt class="text-[0.6rem] tracking-[0.18em] text-slate-500 uppercase">Points</dt>
                    <dd class="text-lg font-bold text-white">
                      <app-count-up [value]="s.points" />
                    </dd>
                  </div>
                  <div class="py-3">
                    <dt class="text-[0.6rem] tracking-[0.18em] text-slate-500 uppercase">
                      On time
                    </dt>
                    <dd class="text-lg font-bold text-white tabular-nums">
                      {{ s.onTime }}<span class="text-sm text-slate-500">/{{ s.checkIns }}</span>
                    </dd>
                  </div>
                </dl>
              }
            </li>
          } @empty {
            <li class="panel px-5 py-10 text-center text-slate-400 sm:col-span-2">
              No one here yet.
            </li>
          }
        </ul>
      </section>
    </div>

    @if (pickerFor(); as racer) {
      <app-avatar-picker
        #picker
        [racer]="racer"
        (picked)="pickAvatar(racer.id, $event)"
        (closed)="pickerId.set(null)"
      />
    }
  `,
})
export class TeamPage {
  protected readonly store = inject(RaceStore);

  protected readonly employees = computed(() =>
    [...this.store.employees()].sort((a, b) => Number(b.active) - Number(a.active)),
  );
  /** This month's standing per racer, for the card stats. */
  protected readonly standing = computed(
    () => new Map(this.store.standings().map((s) => [s.employee.id, s])),
  );
  /** Whose avatar is being picked. Kept in step with the team list so the choice shows live. */
  protected readonly pickerId = signal<number | null>(null);
  protected readonly pickerFor = computed(() => {
    const id = this.pickerId();
    return this.store.employees().find((e) => e.id === id) ?? null;
  });
  private readonly picker = viewChild<AvatarPicker>('picker');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    void this.store.refreshEmployees();
  }

  protected openPicker(e: Employee): void {
    this.pickerId.set(e.id);
    // The dialog renders on the next change detection; open it once it exists.
    queueMicrotask(() => setTimeout(() => this.picker()?.open()));
  }

  protected pickAvatar(id: number, avatar: string | null): Promise<void> {
    return this.run(() => this.store.setAvatar(id, avatar));
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await action();
    } catch (err) {
      this.error.set(messageOf(err));
    } finally {
      this.busy.set(false);
    }
  }
}
