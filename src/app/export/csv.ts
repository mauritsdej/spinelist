import { Book } from '../books/book';

const HEADER = ['ISBN', 'Titel', 'Auteurs', 'Uitgever', 'Jaar', 'Toegevoegd'];

function field(value: string): string {
  return /[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** CSV voor Nederlandse Excel: UTF-8 met BOM, `;` als scheidingsteken, CRLF-regeleinden. */
export function booksToCsv(books: Book[]): string {
  const rows = books.map((book) =>
    [
      // ="…" zodat Excel de ISBN als tekst toont in plaats van als 9,78902E+12.
      book.isbn13 ? `="${book.isbn13}"` : '',
      book.title,
      book.authors.join(', '),
      book.publisher ?? '',
      book.publishedYear?.toString() ?? '',
      book.addedAt.slice(0, 10),
    ]
      .map(field)
      .join(';'),
  );
  return '﻿' + [HEADER.join(';'), ...rows].map((row) => row + '\r\n').join('');
}
