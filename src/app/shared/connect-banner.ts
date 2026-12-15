import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RaceStore } from '../core/race-store';

/** Shown on a device that isn't connected to the shared scoreboard yet. */
@Component({
  selector: 'app-connect-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!store.shared()) {
      <form
        class="m-4 flex flex-wrap items-center gap-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100 sm:mx-10"
        (submit)="$event.preventDefault(); connect(key.value)"
      >
        <span class="min-w-60 flex-1">
          <strong class="text-amber-50">This device isn't connected to the team scoreboard.</strong>
          Check-ins here only stay on this device. Open the join link from the team chat, or paste
          the key here.
        </span>
        <input
          #key
          class="field w-56 py-1.5"
          type="password"
          autocomplete="off"
          placeholder="Scoreboard key"
          aria-label="Scoreboard key"
        />
        <button type="submit" class="btn py-1.5" [disabled]="busy()">Connect</button>
        @if (store.keyError(); as problem) {
          <span class="w-full text-rose-200" role="alert">{{ problem }}</span>
        }
      </form>
    }
  `,
})
export class ConnectBanner {
  protected readonly store = inject(RaceStore);
  protected readonly busy = signal(false);

  protected async connect(raw: string): Promise<void> {
    if (!raw.trim()) return;
    this.busy.set(true);
    try {
      await this.store.connect(raw);
    } finally {
      this.busy.set(false);
    }
  }
}
