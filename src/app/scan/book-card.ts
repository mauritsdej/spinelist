import { Component, computed, input } from '@angular/core';
import { BookData } from '../lookup/book-data';

export type CardStatus =
  | 'loading'
  | 'found'
  | 'added'
  | 'duplicate'
  | 'incomplete'
  | 'unavailable'
  | 'invalid'
  | 'error';

const LABELS: Record<CardStatus, string> = {
  loading: 'Opzoeken…',
  found: '',
  added: 'Toegevoegd',
  duplicate: 'Staat al op je plank',
  incomplete: 'Niet gevonden — later aanvullen',
  unavailable: 'Geen verbinding',
  invalid: 'Geen geldig ISBN',
  error: 'Er ging iets mis',
};

const ICONS: Record<CardStatus, string> = {
  loading: '',
  found: '',
  added: '✓',
  duplicate: '📚',
  incomplete: '?',
  unavailable: '⚠',
  invalid: '✕',
  error: '✕',
};

@Component({
  selector: 'app-book-card',
  template: `
    <article class="card" [class]="status()">
      @if (data()?.coverUrl; as cover) {
        <img [src]="cover" alt="" width="64" />
      } @else {
        <div class="cover-placeholder" aria-hidden="true">📖</div>
      }
      <div class="body">
        @if (label()) {
          <p class="status" role="status">
            @if (icon()) {
              <span class="icon" aria-hidden="true">{{ icon() }}</span>
            }
            {{ label() }}
          </p>
        }
        @if (data(); as book) {
          <p class="title">{{ book.title }}</p>
          @if (book.authors.length) {
            <p class="authors">{{ book.authors.join(', ') }}</p>
          }
        }
        @if (message()) {
          <p class="message">{{ message() }}</p>
        }
        <p class="isbn muted">{{ isbn13() }}</p>
      </div>
    </article>
  `,
  styles: `
    .card {
      display: flex;
      gap: 0.75rem;
      padding: 0.75rem;
      border-radius: var(--radius);
      background: #fff;
      border-left: 0.4rem solid var(--muted);
      box-shadow: 0 1px 3px rgb(0 0 0 / 0.12);
    }
    .card.added { border-left-color: var(--ok); }
    .card.duplicate, .card.incomplete { border-left-color: var(--warn); }
    .card.unavailable, .card.invalid, .card.error { border-left-color: var(--error); }
    img, .cover-placeholder {
      width: 64px;
      height: 96px;
      object-fit: cover;
      border-radius: 0.25rem;
      flex-shrink: 0;
    }
    .cover-placeholder {
      display: grid;
      place-items: center;
      background: var(--accent-soft);
      font-size: 1.75rem;
    }
    p { margin: 0 0 0.25rem; }
    .status {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-weight: 700;
      margin-bottom: 0.4rem;
    }
    .added .status { color: var(--ok); }
    .incomplete .status { color: var(--warn); }
    .unavailable .status, .invalid .status, .error .status { color: var(--error); }
    /* Dubbel boek: de hele kaart valt op, zodat je meteen ziet dat hij al op de plank staat. */
    .card.duplicate { background: #fff3e0; }
    .duplicate .status {
      font-size: 1.15rem;
      color: #fff;
      background: var(--warn);
      padding: 0.25rem 0.6rem;
      border-radius: 999px;
    }
    .title { font-weight: 600; }
    .isbn { font-size: 0.85rem; }
    .message { font-size: 0.85rem; overflow-wrap: anywhere; }
  `,
})
export class BookCard {
  readonly data = input<BookData | null>(null);
  readonly isbn13 = input.required<string>();
  readonly status = input.required<CardStatus>();
  /** Extra uitleg, bijvoorbeeld de technische foutmelding bij status error. */
  readonly message = input<string | null>(null);

  protected readonly label = computed(() => LABELS[this.status()]);
  protected readonly icon = computed(() => ICONS[this.status()]);
}
