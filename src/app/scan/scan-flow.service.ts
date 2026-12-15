import { Injectable, inject } from '@angular/core';
import { Book } from '../books/book';
import { BookRepository, DuplicateIsbnError } from '../books/book-repository.service';
import { BookLookupService } from '../lookup/book-lookup.service';

export interface ScanOutcome {
  status: 'added' | 'duplicate' | 'incomplete' | 'unavailable';
  isbn13: string;
  book?: Book;
}

const DB_TIMEOUT_MS = 10_000;
const LEZEN = 'Lezen uit de database';
const OPSLAAN = 'Opslaan in de database';

/**
 * Laat een databasestap na `ms` mislukken met een melding die de stap noemt, in plaats van
 * eindeloos te wachten. Rondt de stap later alsnog af, dan wordt dat genegeerd.
 */
function withTimeout<T>(promise: Promise<T>, step: string, ms = DB_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${step} reageert niet (na ${ms / 1000} s)`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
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
    const existing = await withTimeout(this.repo.findByIsbn(isbn13), LEZEN);
    if (existing) return { status: 'duplicate', isbn13, book: existing };

    const result = await this.lookup.lookup(isbn13);
    if (result.status === 'unavailable') return { status: 'unavailable', isbn13 };

    try {
      if (result.status === 'found') {
        const book = await withTimeout(
          this.repo.add({ ...result.data, isbn13, source: result.source }),
          OPSLAAN,
        );
        return { status: 'added', isbn13, book };
      }
      const book = await withTimeout(
        this.repo.add({ isbn13, title: '', authors: [], source: 'onvolledig' }),
        OPSLAAN,
      );
      return { status: 'incomplete', isbn13, book };
    } catch (error) {
      if (error instanceof DuplicateIsbnError) {
        return { status: 'duplicate', isbn13, book: await withTimeout(this.repo.findByIsbn(isbn13), LEZEN) };
      }
      throw error;
    }
  }
}
