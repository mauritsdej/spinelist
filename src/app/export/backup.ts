import { Book, BookSource } from '../books/book';

export interface Backup {
  version: 1;
  exportedAt: string;
  books: Book[];
}

export class BackupError extends Error {
  constructor() {
    super('Dit is geen geldig SpineList-back-upbestand');
    this.name = 'BackupError';
  }
}

const SOURCES: BookSource[] = ['googlebooks', 'openlibrary', 'beide', 'handmatig', 'onvolledig'];

export function createBackup(books: Book[], now: Date): Backup {
  return { version: 1, exportedAt: now.toISOString(), books };
}

function isBook(value: unknown): value is Book {
  if (typeof value !== 'object' || value === null) return false;
  const b = value as Record<string, unknown>;
  const optionalString = (key: string) => b[key] === undefined || typeof b[key] === 'string';
  return (
    typeof b['id'] === 'string' &&
    b['id'] !== '' &&
    typeof b['title'] === 'string' &&
    Array.isArray(b['authors']) &&
    b['authors'].every((a) => typeof a === 'string') &&
    SOURCES.includes(b['source'] as BookSource) &&
    typeof b['addedAt'] === 'string' &&
    typeof b['updatedAt'] === 'string' &&
    optionalString('isbn13') &&
    optionalString('subtitle') &&
    optionalString('publisher') &&
    optionalString('coverUrl') &&
    (b['publishedYear'] === undefined || typeof b['publishedYear'] === 'number')
  );
}

/** Leest een back-upbestand; gooit BackupError bij alles wat geen geldige versie-1-back-up is. */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError();
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new BackupError();
  const d = data as Record<string, unknown>;
  if (d['version'] !== 1 || !Array.isArray(d['books']) || !d['books'].every(isBook)) {
    throw new BackupError();
  }
  return {
    version: 1,
    exportedAt: typeof d['exportedAt'] === 'string' ? d['exportedAt'] : '',
    books: d['books'],
  };
}
