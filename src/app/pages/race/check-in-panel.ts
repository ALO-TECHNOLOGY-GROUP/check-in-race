import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RaceStore, messageOf } from '../../core/race-store';
import { formatClock, minutesOfDay, officeMinutes, pointsAtMinutes } from '../../core/scoring';
import { Avatar } from '../../shared/avatar';
import { Burst } from '../../shared/burst';
import { Icon } from '../../shared/icon';

/** The big CHECK IN button: tap your name, then check in. No PIN. */
@Component({
  selector: 'app-check-in-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, Avatar, Burst, Icon, RouterLink],
  template: `
    <div class="relative flex h-full flex-col justify-center gap-3">
      <app-burst [key]="celebrations()" />
      @if (store.racers().length === 0) {
        <p class="text-sm text-slate-400">
          No racers yet. <a routerLink="/team" class="text-accent underline">Add your team</a> to
          start the race.
        </p>
      } @else {
        <div>
          <span class="eyebrow mb-2 block">Who are you?</span>
          <div
            class="grid grid-cols-2 gap-2 sm:grid-cols-4"
            role="radiogroup"
            aria-label="Your name"
          >
            @for (e of store.racers(); track e.id) {
              @let done = store.todayCheckIn(e.id);
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="selected() === e.id"
                class="flex min-w-0 flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center transition"
                [class]="tileClass(e.id, !!done)"
                [disabled]="!!done || busy()"
                (click)="select(e.id)"
              >
                <app-avatar [racer]="e" class="size-11 text-sm" />
                <span class="w-full min-w-0">
                  <span class="block truncate font-semibold">{{ e.name }}</span>
                  @if (done) {
                    <span class="block truncate text-[0.7rem] text-emerald-300"
                      >✓ {{ done.at | date: 'h:mm a' }} · +{{ done.points }}</span
                    >
                  }
                </span>
              </button>
            }
          </div>
        </div>

        <button
          type="button"
          class="group relative flex w-full items-center justify-center gap-4 overflow-hidden rounded-xl border px-6 py-5 text-2xl font-bold tracking-wider uppercase transition sm:text-3xl"
          [class]="buttonClass()"
          [disabled]="!chosen() || !raceDay() || busy()"
          (click)="checkIn()"
        >
          @if (chosen() && raceDay() && !busy()) {
            <span
              class="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-sheen"
              aria-hidden="true"
            ></span>
          }
          <app-icon name="fingerprint" class="size-9 transition-transform group-hover:scale-110" />
          @if (!raceDay()) {
            No race today
          } @else if (busy()) {
            Checking in…
          } @else if (chosen(); as c) {
            <span class="flex flex-col items-start leading-tight">
              Check in
              <span class="text-sm font-semibold tracking-normal normal-case opacity-80"
                >as {{ c.name }}</span
              >
            </span>
          } @else {
            Check in
          }
        </button>

        <p
          class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-slate-300"
        >
          <app-icon name="clock" class="size-4 text-slate-400" />
          @if (raceDay()) {
            Check-in window: {{ deadline() }} · now worth
            <strong class="text-white">+{{ worthNow() }} pts</strong>
          } @else {
            Today is not a race day. See you next working day!
          }
        </p>
      }

      @if (error()) {
        <p
          class="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200 animate-shake"
          role="alert"
        >
          {{ error() }}
        </p>
      }
      <p aria-live="polite" class="text-center">
        @if (announcement()) {
          <span
            class="inline-block rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 text-sm font-semibold text-emerald-300 animate-pop"
            >{{ announcement() }}</span
          >
        }
      </p>
    </div>
  `,
})
export class CheckInPanel {
  protected readonly store = inject(RaceStore);

  protected readonly raceDay = this.store.isRaceDay;
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly announcement = signal('');
  /** Bumped on every successful check-in to fire the confetti. */
  protected readonly celebrations = signal(0);
  protected readonly selected = signal<number | null>(null);

  /** The picked racer, while they still can check in today. */
  protected readonly chosen = computed(() => {
    const id = this.selected();
    if (id === null || this.store.todayCheckIn(id)) return undefined;
    return this.store.racers().find((e) => e.id === id);
  });

  protected readonly deadline = computed(() =>
    formatClock(minutesOfDay(this.store.settings().checkInTime)),
  );

  protected readonly worthNow = computed(() =>
    pointsAtMinutes(
      officeMinutes(this.store.serverNow(), this.store.timezone()),
      this.store.settings(),
    ),
  );

  protected select(id: number): void {
    this.selected.set(this.selected() === id ? null : id);
    this.error.set(null);
  }

  protected tileClass(id: number, done: boolean): string {
    if (done) return 'cursor-default border-emerald-400/20 bg-emerald-500/5 text-slate-300';
    if (this.selected() === id)
      return 'border-accent bg-accent/15 text-white shadow-[0_0_24px_-8px] shadow-accent';
    return 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25 hover:bg-white/[0.06]';
  }

  protected buttonClass(): string {
    if (!this.raceDay() || !this.chosen())
      return 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500';
    return 'border-sky-200/40 bg-gradient-to-b from-accent to-accent-strong text-ink-950 shadow-[0_0_40px_-10px] shadow-accent hover:brightness-110 active:scale-[0.99]';
  }

  protected async checkIn(): Promise<void> {
    const racer = this.chosen();
    if (!racer) return;
    this.busy.set(true);
    this.error.set(null);
    this.announcement.set('');
    try {
      const { points } = await this.store.checkIn(racer.id);
      this.selected.set(null);
      this.announcement.set(`✓ ${racer.name} checked in. +${points} pts`);
      this.celebrations.update((n) => n + 1);
      setTimeout(() => this.announcement.set(''), 8000);
    } catch (err) {
      this.error.set(messageOf(err));
    } finally {
      this.busy.set(false);
    }
  }
}
