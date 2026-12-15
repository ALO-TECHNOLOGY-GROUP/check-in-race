import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { ClockService } from './clock.service';
import { ArchivedRace, CheckInReceipt, Employee, RaceSettings, RaceSnapshot } from './models';
import { EmployeeChanges, RaceApi } from './race-api';
import { DEFAULT_SETTINGS, monthKey } from './scoring';

/** How often to look for other people's check-ins. */
const POLL_MS = 60_000;

/**
 * The race, as the local data layer (`RaceApi`) reports it. That layer decides the points and
 * the standings; this store only reads them and sends actions. There are no accounts.
 */
@Injectable({ providedIn: 'root' })
export class RaceStore {
  private readonly api = inject(RaceApi);
  private readonly clock = inject(ClockService);

  private readonly snapshot = signal<RaceSnapshot | null>(null);

  readonly employees = signal<Employee[]>([]);
  readonly archive = signal<ArchivedRace[]>([]);
  readonly loadError = signal<string | null>(null);

  readonly loaded = computed(() => this.snapshot() !== null);
  readonly racers = computed(() => this.employees().filter((e) => e.active));

  readonly settings = computed<RaceSettings>(() => this.snapshot()?.settings ?? DEFAULT_SETTINGS);
  readonly month = computed(() => this.snapshot()?.month ?? monthKey(this.clock.now()));
  readonly today = computed(() => this.snapshot()?.today ?? '');
  readonly timezone = computed(() => this.snapshot()?.timezone ?? '');
  readonly isRaceDay = computed(() => this.snapshot()?.isRaceDay ?? false);
  readonly standings = computed(() => this.snapshot()?.standings ?? []);
  readonly maxPossible = computed(() => this.snapshot()?.maxPossible ?? 0);
  readonly raceDayCount = computed(() => this.snapshot()?.raceDays ?? 0);
  readonly pace = computed(() => this.snapshot()?.pace ?? 0);

  /** Milliseconds to add to this device's clock to get the data layer's (0 outside tests). */
  private readonly serverOffset = signal(0);
  readonly serverNow = computed(() => new Date(this.clock.now().getTime() + this.serverOffset()));

  constructor() {
    void this.refresh();
    void this.refreshEmployees();

    // Someone else changed the shared object: show it right away.
    const stopWatching = this.api.store.watch?.(() => {
      void this.refresh();
      void this.refreshEmployees();
      void this.loadArchive();
    });
    // A slow safety net in case the live connection drops.
    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void this.refresh();
        void this.refreshEmployees();
      }
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void this.refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => {
      stopWatching?.();
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
    });
  }

  async refresh(): Promise<void> {
    try {
      const snapshot = await this.api.race();
      this.serverOffset.set(new Date(snapshot.now).getTime() - Date.now());
      this.snapshot.set(snapshot);
      this.loadError.set(null);
    } catch (err) {
      await this.fail(err);
    }
  }

  async refreshEmployees(): Promise<void> {
    try {
      this.employees.set(await this.api.employees());
    } catch (err) {
      await this.fail(err);
    }
  }

  async loadArchive(): Promise<void> {
    try {
      this.archive.set(await this.api.archives());
    } catch (err) {
      await this.fail(err);
    }
  }

  /** Today's arrival of an employee, from the live standings. */
  todayCheckIn(employeeId: number): { at: string; points: number } | undefined {
    const row = this.standings().find((s) => s.employee.id === employeeId);
    return row?.todayAt ? { at: row.todayAt, points: row.todayPoints ?? 0 } : undefined;
  }

  private async fail(err: unknown): Promise<void> {
    this.loadError.set(messageOf(err));
  }

  // ---- Racing -------------------------------------------------------------------------------

  async checkIn(employeeId: number): Promise<CheckInReceipt> {
    const receipt = await this.api.checkIn(employeeId);
    await this.refresh();
    return receipt;
  }

  async setAvatar(employeeId: number, avatar: string | null): Promise<void> {
    await this.api.setAvatar(employeeId, avatar);
    await Promise.all([this.refreshEmployees(), this.refresh()]);
  }

  // ---- Team -------------------------------------------------------------------------------

  async addEmployee(e: { name: string; photoUrl?: string }): Promise<void> {
    await this.api.addEmployee(e);
    await Promise.all([this.refreshEmployees(), this.refresh()]);
  }

  async updateEmployee(id: number, changes: EmployeeChanges): Promise<void> {
    await this.api.updateEmployee(id, changes);
    await Promise.all([this.refreshEmployees(), this.refresh()]);
  }
}

export function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}
