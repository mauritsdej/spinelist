import { Injectable, Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { liveQuery } from 'dexie';
import { from } from 'rxjs';
import { Book, BookDraft } from './book';
import { BOOK_DB } from './book-db';

export class DuplicateIsbnError extends Error {
  constructor(readonly isbn13: string) {
    super(`ISBN ${isbn13} staat al in je kast`);
    this.name = 'DuplicateIsbnError';
  }
}

function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

function isConstraintError(error: unknown): boolean {
  const e = error as { name?: string; inner?: { name?: string } } | null;
  return e?.name === 'ConstraintError' || e?.inner?.name === 'ConstraintError';
}

@Injectable({ providedIn: 'root' })
export class BookRepository {
  private readonly db = inject(BOOK_DB);
  private persistRequested = false;

  /** Alle boeken, live bijgewerkt, nieuwste eerst. */
  readonly books: Signal<Book[]> = toSignal(
    from(liveQuery(() => this.db.books.orderBy('addedAt').reverse().toArray())),
    { initialValue: [] },
  );

  async add(draft: BookDraft): Promise<Book> {
    const now = new Date().toISOString();
    const book = withoutUndefined<Book>({ ...draft, id: crypto.randomUUID(), addedAt: now, updatedAt: now });
    try {
      await this.db.books.add(book);
    } catch (error) {
      if (isConstraintError(error) && draft.isbn13) throw new DuplicateIsbnError(draft.isbn13);
      throw error;
    }
    this.requestPersistence();
    return book;
  }

  async update(id: string, changes: Partial<BookDraft>): Promise<void> {
    const existing = await this.db.books.get(id);
    if (!existing) return;
    const updated = withoutUndefined<Book>({
      ...existing,
      ...changes,
      id,
      addedAt: existing.addedAt,
      updatedAt: new Date().toISOString(),
    });
    try {
      await this.db.books.put(updated);
    } catch (error) {
      if (isConstraintError(error) && updated.isbn13) throw new DuplicateIsbnError(updated.isbn13);
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    await this.db.books.delete(id);
  }

  findByIsbn(isbn13: string): Promise<Book | undefined> {
    return this.db.books.where('isbn13').equals(isbn13).first();
  }

  get(id: string): Promise<Book | undefined> {
    return this.db.books.get(id);
  }

  private requestPersistence(): void {
    if (this.persistRequested) return;
    this.persistRequested = true;
    void navigator.storage?.persist?.().catch(() => undefined);
  }
}
