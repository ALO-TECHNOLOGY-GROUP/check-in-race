import { ChangeDetectionStrategy, Component, input } from '@angular/core';

const PIECES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const reach = 70 + (i % 3) * 22;
  return {
    x: Math.round(Math.cos(angle) * reach),
    y: Math.round(Math.sin(angle) * reach),
    color: ['#8db8ee', '#e9c46a', '#f4f6fa', '#8fb9ff', '#d39a6a'][i % 5],
    round: i % 2 === 0,
  };
});

/**
 * A one-shot confetti burst. Change `key` to play it again; it is purely decorative.
 */
@Component({
  selector: 'app-burst',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'pointer-events-none absolute inset-0 grid place-items-center',
    'aria-hidden': 'true',
  },
  styles: `
    i {
      position: absolute;
      width: 7px;
      height: 11px;
      opacity: 0;
      animation: burst 0.9s cubic-bezier(0.15, 0.8, 0.3, 1) forwards;
    }
    @keyframes burst {
      0% {
        opacity: 1;
        transform: translate(0, 0) rotate(0) scale(0.6);
      }
      70% {
        opacity: 1;
      }
      100% {
        opacity: 0;
        transform: translate(var(--x), calc(var(--y) + 24px)) rotate(320deg) scale(1);
      }
    }
  `,
  template: `
    @for (k of [key()]; track k) {
      @if (k > 0) {
        @for (p of pieces; track $index) {
          <i
            [style.--x.px]="p.x"
            [style.--y.px]="p.y"
            [style.background]="p.color"
            [style.border-radius]="p.round ? '9999px' : '2px'"
          ></i>
        }
      }
    }
  `,
})
export class Burst {
  /** Incremented by the parent to fire; 0 shows nothing. */
  readonly key = input(0);
  protected readonly pieces = PIECES;
}
