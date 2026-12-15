import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** The current time as a signal, refreshed every 15 seconds so month/day rollovers show up. */
@Injectable({ providedIn: 'root' })
export class ClockService {
  private readonly _now = signal(new Date());
  readonly now = this._now.asReadonly();

  constructor() {
    const id = setInterval(() => this.read(), 15_000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  /** Refreshes the signal and returns the exact current time. */
  read(): Date {
    const now = new Date();
    this._now.set(now);
    return now;
  }
}
