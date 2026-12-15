import { Component, computed, input } from '@angular/core';
import { BookData } from '../lookup/book-data';

export type CardStatus =
  | 'loading'
  | 'found'
  | 'added'
  | 'duplicate'
  | 'incomplete'
  | 'unavailable'
  | 'invalid';

const LABELS: Record<CardStatus, string> = {
  loading: 'Opzoeken…',
  found: '',
  added: 'Toegevoegd',
  duplicate: 'Staat al in je kast',
  incomplete: 'Niet gevonden — later aanvullen',
  unavailable: 'Geen verbinding',
  invalid: 'Geen geldig ISBN',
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
          <p class="status">{{ label() }}</p>
        }
        @if (data(); as book) {
          <p class="title">{{ book.title }}</p>
          @if (book.authors.length) {
            <p class="authors">{{ book.authors.join(', ') }}</p>
          }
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
    .card.unavailable, .card.invalid { border-left-color: var(--error); }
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
    .status { font-weight: 700; }
    .title { font-weight: 600; }
    .isbn { font-size: 0.85rem; }
  `,
})
export class BookCard {
  readonly data = input<BookData | null>(null);
  readonly isbn13 = input.required<string>();
  readonly status = input.required<CardStatus>();

  protected readonly label = computed(() => LABELS[this.status()]);
}
