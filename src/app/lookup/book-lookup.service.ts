import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { BookData, LookupResult, mapGoogleBooks, mapOpenLibrary, mergeBookData } from './book-data';

export const GOOGLE_BOOKS_URL = 'https://www.googleapis.com/books/v1/volumes';
export const OPEN_LIBRARY_URL = 'https://openlibrary.org/api/books';
const TIMEOUT_MS = 8000;

/**
 * Wordt bij de deploy-build vervangen via `ng build --define` (GitHub-secret). Zonder define
 * (ng serve, tests) bestaat hij niet en werkt de app zonder sleutel.
 */
declare const GOOGLE_BOOKS_API_KEY_BUILD: string | undefined;

/** Google Books API-sleutel; leeg = zonder sleutel. Beperkt in Google Cloud (zie ontwerp). */
export const GOOGLE_BOOKS_API_KEY = new InjectionToken<string>('GOOGLE_BOOKS_API_KEY', {
  providedIn: 'root',
  factory: () =>
    typeof GOOGLE_BOOKS_API_KEY_BUILD === 'string' ? GOOGLE_BOOKS_API_KEY_BUILD : '',
});

@Injectable({ providedIn: 'root' })
export class BookLookupService {
  private readonly http = inject(HttpClient);
  private readonly apiKey = inject(GOOGLE_BOOKS_API_KEY);

  /** Bevraagt Google Books en Open Library parallel en voegt de resultaten samen. */
  async lookup(isbn13: string): Promise<LookupResult> {
    const [google, openLibrary] = await Promise.allSettled([
      this.get(this.googleUrl(isbn13)).then(mapGoogleBooks),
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

  private googleUrl(isbn13: string): string {
    const url = `${GOOGLE_BOOKS_URL}?q=isbn:${isbn13}`;
    return this.apiKey ? `${url}&key=${encodeURIComponent(this.apiKey)}` : url;
  }

  private get(url: string): Promise<unknown> {
    return firstValueFrom(this.http.get<unknown>(url).pipe(timeout(TIMEOUT_MS)));
  }
}
