import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A number that counts from its previous value to the new one. */
@Component({
  selector: 'app-count-up',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tabular-nums' },
  template: `{{ shown().toLocaleString('en-US') }}`,
})
export class CountUp {
  readonly value = input.required<number>();
  readonly duration = input(1200);

  protected readonly shown = signal(0);
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    effect(() => {
      const to = this.value();
      const ms = this.duration();
      untracked(() => this.animate(to, ms));
    });
  }

  private animate(to: number, ms: number) {
    cancelAnimationFrame(this.frame);
    const from = this.shown();
    if (from === to || reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this.shown.set(to);
      return;
    }
    const startedAt = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      this.shown.set(Math.round(from + (to - from) * eased));
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
}
