import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RacerRef } from '../core/models';
import { avatarUrl, findAvatar } from './avatar-catalog';

/**
 * A racer's chosen gallery avatar, else their photo, else their initials. Size it with a class
 * on the host, e.g. `size-10`.
 */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full ring-2 ring-white/15 select-none',
    '[style.background]': 'background()',
  },
  template: `
    @if (glyph(); as g) {
      <span
        class="size-[68%] bg-white/90 drop-shadow-[0_1px_1px_rgb(0_0_0/0.4)]"
        [style]="g"
        aria-hidden="true"
      ></span>
    } @else if (racer().photoUrl && !failed()) {
      <img
        [src]="racer().photoUrl"
        alt=""
        class="size-full object-cover grayscale-[35%]"
        loading="lazy"
        decoding="async"
        (error)="failed.set(true)"
      />
    } @else {
      <span class="text-[0.8em] font-semibold tracking-wide text-white/90" aria-hidden="true">{{
        initials()
      }}</span>
    }
  `,
})
export class Avatar {
  readonly racer = input.required<RacerRef>();
  protected readonly failed = signal(false);

  /** Mask styles that paint the chosen gallery icon in the current colour. */
  protected readonly glyph = computed(() => {
    const a = findAvatar(this.racer().avatar);
    if (!a) return null;
    const mask = `url(${avatarUrl(a.id)}) center / contain no-repeat`;
    return { mask, '-webkit-mask': mask };
  });

  protected readonly initials = computed(() =>
    this.racer()
      .name.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join(''),
  );

  /** A stable, muted blue-ish tint per name so racers are easy to tell apart. */
  protected readonly background = computed(() => {
    let hash = 0;
    for (const ch of this.racer().name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
    const hue = 190 + (Math.abs(hash) % 70);
    return `linear-gradient(145deg, hsl(${hue} 35% 38%), hsl(${hue} 40% 18%))`;
  });
}
