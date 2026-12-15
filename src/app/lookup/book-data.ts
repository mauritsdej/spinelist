export interface BookData {
  title: string;
  subtitle?: string;
  authors: string[];
  publisher?: string;
  publishedYear?: number;
  coverUrl?: string;
}

export type LookupSource = 'googlebooks' | 'openlibrary' | 'beide';

export type LookupResult =
  | { status: 'found'; data: BookData; source: LookupSource }
  | { status: 'notFound' }
  | { status: 'unavailable' };

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function texts(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return values.map(text).filter((v): v is string => v !== undefined);
}

function yearFrom(value: unknown): number | undefined {
  const match = typeof value === 'string' ? /\d{4}/.exec(value) : null;
  return match ? Number(match[0]) : undefined;
}

function httpsUrl(value: unknown): string | undefined {
  const url = text(value);
  return url?.replace(/^http:\/\//i, 'https://');
}

/** Verwijdert velden met waarde undefined, zodat afwezige velden echt afwezig zijn. */
function compact(data: BookData): BookData {
  return Object.fromEntries(
    Object.entries(data).filter(([, v]) => v !== undefined),
  ) as unknown as BookData;
}

export function mapGoogleBooks(json: unknown): BookData | null {
  if (!isObject(json) || !Array.isArray(json['items'])) return null;
  const first: unknown = json['items'][0];
  if (!isObject(first) || !isObject(first['volumeInfo'])) return null;
  const info = first['volumeInfo'];
  const title = text(info['title']);
  if (!title) return null;
  const imageLinks = isObject(info['imageLinks']) ? info['imageLinks'] : {};
  return compact({
    title,
    subtitle: text(info['subtitle']),
    authors: texts(info['authors']),
    publisher: text(info['publisher']),
    publishedYear: yearFrom(info['publishedDate']),
    coverUrl: httpsUrl(imageLinks['thumbnail']),
  });
}

export function mapOpenLibrary(json: unknown, isbn13: string): BookData | null {
  if (!isObject(json)) return null;
  const record = json[`ISBN:${isbn13}`];
  if (!isObject(record)) return null;
  const title = text(record['title']);
  if (!title) return null;
  const names = (list: unknown) =>
    texts(Array.isArray(list) ? list.map((item) => (isObject(item) ? item['name'] : undefined)) : []);
  const cover = isObject(record['cover']) ? record['cover'] : {};
  return compact({
    title,
    subtitle: text(record['subtitle']),
    authors: names(record['authors']),
    publisher: names(record['publishers'])[0],
    publishedYear: yearFrom(record['publish_date']),
    coverUrl: httpsUrl(cover['medium']),
  });
}

/** Per veld de eerste niet-lege waarde: Google Books eerst, dan Open Library. */
export function mergeBookData(
  google: BookData | null,
  openLibrary: BookData | null,
): { data: BookData; source: LookupSource } | null {
  if (!google && !openLibrary) return null;
  if (!google) return { data: openLibrary!, source: 'openlibrary' };
  if (!openLibrary) return { data: google, source: 'googlebooks' };
  const data = compact({
    title: google.title || openLibrary.title,
    subtitle: google.subtitle ?? openLibrary.subtitle,
    authors: google.authors.length > 0 ? google.authors : openLibrary.authors,
    publisher: google.publisher ?? openLibrary.publisher,
    publishedYear: google.publishedYear ?? openLibrary.publishedYear,
    coverUrl: google.coverUrl ?? openLibrary.coverUrl,
  });
  return { data, source: 'beide' };
}
