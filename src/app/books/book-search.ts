import { Book } from './book';

function normalize(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

/** Filtert op titel, ondertitel, auteurs en ISBN; hoofdletter- en accentongevoelig. */
export function filterBooks(books: Book[], query: string): Book[] {
  const q = normalize(query.trim());
  if (!q) return books;
  const qDigits = query.replace(/[\s-]/g, '');
  return books.filter((book) => {
    const haystack = normalize([book.title, book.subtitle ?? '', ...book.authors].join(' '));
    if (haystack.includes(q)) return true;
    return !!book.isbn13 && /^\d+$/.test(qDigits) && book.isbn13.includes(qDigits);
  });
}
