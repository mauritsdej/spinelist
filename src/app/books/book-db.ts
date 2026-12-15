import { InjectionToken } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { Book } from './book';

export class BookDb extends Dexie {
  books!: Table<Book, string>;

  constructor(name = 'millshelf') {
    super(name);
    this.version(1).stores({ books: 'id, &isbn13, title, *authors, addedAt' });
  }
}

export const BOOK_DB = new InjectionToken<BookDb>('BOOK_DB', {
  providedIn: 'root',
  factory: () => new BookDb(),
});
