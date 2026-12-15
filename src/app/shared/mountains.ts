import { ChangeDetectionStrategy, Component } from '@angular/core';

let nextId = 0;

/** Layered mountain silhouette used as decorative scenery. */
@Component({
  selector: 'app-mountains',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none block', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 800 200" preserveAspectRatio="none" class="size-full">
      <defs>
        <linearGradient [attr.id]="id + '-far'" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3a4658" />
          <stop offset="1" stop-color="#121925" />
        </linearGradient>
        <linearGradient [attr.id]="id + '-near'" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#232d3c" />
          <stop offset="1" stop-color="#0a0e15" />
        </linearGradient>
      </defs>
      <path
        d="M0 120 L70 70 L120 95 L200 30 L260 80 L330 55 L410 100 L480 45 L560 90 L640 40 L720 85 L800 60 L800 200 L0 200Z"
        [attr.fill]="'url(#' + id + '-far)'"
        opacity=".55"
      />
      <path
        d="M200 30 L215 48 L205 46 L198 56 L190 44Z M480 45 L495 62 L484 60 L476 70 L470 58Z M640 40 L655 58 L643 55 L636 64 L630 53Z"
        fill="#9aa8bb"
        opacity=".35"
      />
      <path
        d="M0 160 L90 110 L150 140 L240 95 L320 150 L420 115 L500 150 L600 105 L690 145 L800 120 L800 200 L0 200Z"
        [attr.fill]="'url(#' + id + '-near)'"
      />
    </svg>
  `,
})
export class Mountains {
  /** Unique per instance: a shared id breaks when the first copy is hidden with display:none. */
  protected readonly id = `mtn-${nextId++}`;
}
