import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RacerRef } from '../core/models';
import { AVATARS, AVATAR_AUTHORS, AvatarTheme } from './avatar-catalog';
import { Avatar } from './avatar';

type Filter = 'all' | AvatarTheme;

/** A gallery of medieval-fantasy and eastern martial-arts avatars, shown as a modal dialog. */
@Component({
  selector: 'app-avatar-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar],
  template: `
    <dialog
      #dialog
      class="m-auto w-[min(56rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-ink-900 p-0 text-slate-200 shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      aria-labelledby="picker-title"
      (close)="closed.emit()"
      (click)="onBackdrop($event)"
    >
      <div class="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header class="flex items-center gap-4 border-b border-white/10 p-5">
          <app-avatar [racer]="preview()" class="size-14 text-lg" />
          <div class="min-w-0 flex-1">
            <h2 id="picker-title" class="text-lg font-semibold text-white">
              Choose {{ racer().name }}'s avatar
            </h2>
            <p class="text-sm text-slate-400">Tap one to pick it.</p>
          </div>
          <button type="button" class="btn" (click)="close()">Close</button>
        </header>

        <div class="flex flex-wrap gap-2 px-5 pt-4" role="tablist">
          @for (f of filters; track f.id) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="filter() === f.id"
              class="rounded-full border px-3 py-1 text-sm transition"
              [class]="
                filter() === f.id
                  ? 'border-accent bg-accent/15 text-white'
                  : 'border-white/10 text-slate-400 hover:text-white'
              "
              (click)="filter.set(f.id)"
            >
              {{ f.label }}
            </button>
          }
        </div>

        <ul class="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2 overflow-y-auto p-5">
          @for (a of shown(); track a.id) {
            <li>
              <button
                type="button"
                class="flex w-full flex-col items-center gap-2 rounded-xl border p-3 text-xs transition"
                [class]="
                  racer().avatar === a.id
                    ? 'border-accent bg-accent/15 text-white'
                    : 'border-white/[0.06] bg-white/[0.03] text-slate-300 hover:border-white/25 hover:bg-white/[0.07]'
                "
                [attr.aria-pressed]="racer().avatar === a.id"
                (click)="choose(a.id)"
              >
                <app-avatar
                  [racer]="{ id: racer().id, name: racer().name, avatar: a.id }"
                  class="size-14"
                />
                <span class="truncate">{{ a.name }}</span>
              </button>
            </li>
          }
        </ul>

        <footer
          class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3 text-xs text-slate-500"
        >
          <span>
            Icons by {{ authors }} from
            <a href="https://game-icons.net" target="_blank" rel="noopener" class="underline"
              >game-icons.net</a
            >,
            <a
              href="https://creativecommons.org/licenses/by/3.0/"
              target="_blank"
              rel="noopener"
              class="underline"
              >CC BY 3.0</a
            >
          </span>
          @if (racer().avatar) {
            <button type="button" class="btn py-1 text-xs" (click)="choose(null)">
              Remove avatar
            </button>
          }
        </footer>
      </div>
    </dialog>
  `,
})
export class AvatarPicker {
  readonly racer = input.required<RacerRef>();
  readonly picked = output<string | null>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly filters: { id: Filter; label: string }[] = [
    { id: 'all', label: `All (${AVATARS.length})` },
    { id: 'fantasy', label: 'Medieval fantasy' },
    { id: 'eastern', label: 'Eastern martial arts' },
  ];
  protected readonly filter = signal<Filter>('all');
  protected readonly authors = AVATAR_AUTHORS.join(', ');

  protected readonly shown = computed(() =>
    this.filter() === 'all' ? AVATARS : AVATARS.filter((a) => a.theme === this.filter()),
  );
  protected readonly preview = computed(() => this.racer());

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  close(): void {
    this.dialog().nativeElement.close();
  }

  protected choose(id: string | null): void {
    this.picked.emit(id);
  }

  /** A click on the dimmed area outside the dialog box closes it. */
  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }
}
