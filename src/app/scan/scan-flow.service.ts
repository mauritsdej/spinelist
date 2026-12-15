import { Injectable, inject } from '@angular/core';
import { Book } from '../books/book';
import { BookRepository, DuplicateIsbnError } from '../books/book-repository.service';
import { BookLookupService } from '../lookup/book-lookup.service';

export interface ScanOutcome {
  status: 'added' | 'duplicate' | 'incomplete' | 'unavailable';
  isbn13: string;
  book?: Book;
}

/** Verwerkt een gescande of ingevoerde ISBN: dubbelen-check, opzoeken en opslaan. */
@Injectable({ providedIn: 'root' })
export class ScanFlowService {
  private readonly repo = inject(BookRepository);
  private readonly lookup = inject(BookLookupService);
  private readonly inFlight = new Set<string>();

  async handleIsbn(isbn13: string): Promise<ScanOutcome> {
    if (this.inFlight.has(isbn13)) return { status: 'duplicate', isbn13 };
    this.inFlight.add(isbn13);
    try {
      return await this.process(isbn13);
    } finally {
      this.inFlight.delete(isbn13);
    }
  }

  private async process(isbn13: string): Promise<ScanOutcome> {
    const existing = await this.repo.findByIsbn(isbn13);
    if (existing) return { status: 'duplicate', isbn13, book: existing };

    const result = await this.lookup.lookup(isbn13);
    if (result.status === 'unavailable') return { status: 'unavailable', isbn13 };

    try {
      if (result.status === 'found') {
        const book = await this.repo.add({ ...result.data, isbn13, source: result.source });
        return { status: 'added', isbn13, book };
      }
      const book = await this.repo.add({ isbn13, title: '', authors: [], source: 'onvolledig' });
      return { status: 'incomplete', isbn13, book };
    } catch (error) {
      if (error instanceof DuplicateIsbnError) {
        return { status: 'duplicate', isbn13, book: await this.repo.findByIsbn(isbn13) };
      }
      throw error;
    }
  }
}
