import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { BookData, LookupResult, mapGoogleBooks, mapOpenLibrary, mergeBookData } from './book-data';

export const GOOGLE_BOOKS_URL = 'https://www.googleapis.com/books/v1/volumes';
export const OPEN_LIBRARY_URL = 'https://openlibrary.org/api/books';
const TIMEOUT_MS = 8000;

@Injectable({ providedIn: 'root' })
export class BookLookupService {
  private readonly http = inject(HttpClient);

  /** Bevraagt Google Books en Open Library parallel en voegt de resultaten samen. */
  async lookup(isbn13: string): Promise<LookupResult> {
    const [google, openLibrary] = await Promise.allSettled([
      this.get(`${GOOGLE_BOOKS_URL}?q=isbn:${isbn13}`).then(mapGoogleBooks),
      this.get(`${OPEN_LIBRARY_URL}?bibkeys=ISBN:${isbn13}&format=json&jscmd=data`).then((json) =>
        mapOpenLibrary(json, isbn13),
      ),
    ]);

    if (google.status === 'rejected' && openLibrary.status === 'rejected') {
      return { status: 'unavailable' };
    }
    const value = (r: PromiseSettledResult<BookData | null>) =>
      r.status === 'fulfilled' ? r.value : null;
    const merged = mergeBookData(value(google), value(openLibrary));
    return merged ? { status: 'found', ...merged } : { status: 'notFound' };
  }

  private get(url: string): Promise<unknown> {
    return firstValueFrom(this.http.get<unknown>(url).pipe(timeout(TIMEOUT_MS)));
  }
}
