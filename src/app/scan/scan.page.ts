import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookCard, CardStatus } from './book-card';
import { BookData, LookupResult } from '../lookup/book-data';
import { BookLookupService } from '../lookup/book-lookup.service';
import { normalizeIsbn } from '../isbn/isbn';

interface CardState {
  status: CardStatus;
  isbn13: string;
  data: BookData | null;
}

function cardFromLookup(isbn13: string, result: LookupResult): CardState {
  switch (result.status) {
    case 'found':
      return { status: 'found', isbn13, data: result.data };
    case 'notFound':
      return { status: 'incomplete', isbn13, data: null };
    case 'unavailable':
      return { status: 'unavailable', isbn13, data: null };
  }
}

@Component({
  selector: 'app-scan-page',
  imports: [RouterLink, BookCard],
  templateUrl: './scan.page.html',
  styleUrl: './scan.page.css',
})
export class ScanPage {
  private readonly lookup = inject(BookLookupService);

  protected readonly isbnInput = signal('');
  protected readonly card = signal<CardState | null>(null);

  protected async submitIsbn(event: Event): Promise<void> {
    event.preventDefault();
    const raw = this.isbnInput().trim();
    const isbn13 = normalizeIsbn(raw);
    if (!isbn13) {
      this.card.set({ status: 'invalid', isbn13: raw, data: null });
      return;
    }
    this.card.set({ status: 'loading', isbn13, data: null });
    const result = await this.lookup.lookup(isbn13);
    this.card.set(cardFromLookup(isbn13, result));
    this.isbnInput.set('');
  }
}
