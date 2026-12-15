export type BookSource = 'googlebooks' | 'openlibrary' | 'beide' | 'handmatig' | 'onvolledig';

export interface Book {
  /** UUID, stabiel (voor eventuele latere synchronisatie). */
  id: string;
  isbn13?: string;
  title: string;
  subtitle?: string;
  authors: string[];
  publisher?: string;
  publishedYear?: number;
  coverUrl?: string;
  source: BookSource;
  /** ISO-tijdstempel. */
  addedAt: string;
  /** ISO-tijdstempel. */
  updatedAt: string;
}

export type BookDraft = Omit<Book, 'id' | 'addedAt' | 'updatedAt'>;
