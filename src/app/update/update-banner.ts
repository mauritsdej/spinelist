import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';

@Component({
  selector: 'app-update-banner',
  template: `
    @if (updateReady()) {
      <button type="button" class="update-banner" (click)="reload()">
        Nieuwe versie beschikbaar — vernieuwen
      </button>
    }
  `,
  styles: `
    .update-banner {
      display: block;
      width: 100%;
      padding: 0.75rem 1rem;
      border: 0;
      background: var(--accent);
      color: #fff;
      font: inherit;
      text-align: center;
    }
  `,
})
export class UpdateBanner {
  protected readonly updateReady = signal(false);

  constructor() {
    const swUpdate = inject(SwUpdate);
    if (!swUpdate.isEnabled) return;
    swUpdate.versionUpdates
      .pipe(
        filter((event) => event.type === 'VERSION_READY'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.updateReady.set(true));
  }

  protected reload(): void {
    document.location.reload();
  }
}
