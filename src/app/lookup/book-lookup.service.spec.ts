import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  BookLookupService,
  GOOGLE_BOOKS_API_KEY,
  GOOGLE_BOOKS_URL,
  OPEN_LIBRARY_URL,
} from './book-lookup.service';

const ISBN = '9789023466796';
const googleUrl = `${GOOGLE_BOOKS_URL}?q=isbn:${ISBN}`;
const olUrl = `${OPEN_LIBRARY_URL}?bibkeys=ISBN:${ISBN}&format=json&jscmd=data`;

const googleHit = { totalItems: 1, items: [{ volumeInfo: { title: 'G', authors: ['A'] } }] };
const olHit = { [`ISBN:${ISBN}`]: { title: 'O', publishers: [{ name: 'P' }] } };

describe('BookLookupService met API-sleutel', () => {
  it('stuurt de sleutel mee naar Google Books, niet naar Open Library', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: GOOGLE_BOOKS_API_KEY, useValue: 'TESTKEY' },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const result = TestBed.inject(BookLookupService).lookup(ISBN);
    http.expectOne(`${googleUrl}&key=TESTKEY`).flush(googleHit);
    http.expectOne(olUrl).flush({});
    expect((await result).status).toBe('found');
    http.verify();
  });
});

describe('BookLookupService', () => {
  let service: BookLookupService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(BookLookupService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('bevraagt beide bronnen tegelijk en voegt samen', async () => {
    const result = service.lookup(ISBN);
    http.expectOne(googleUrl).flush(googleHit);
    http.expectOne(olUrl).flush(olHit);
    expect(await result).toEqual({
      status: 'found',
      data: { title: 'G', authors: ['A'], publisher: 'P' },
      source: 'beide',
    });
  });

  it('gebruikt Open Library als Google Books een serverfout geeft', async () => {
    const result = service.lookup(ISBN);
    http.expectOne(googleUrl).flush('kapot', { status: 500, statusText: 'Server Error' });
    http.expectOne(olUrl).flush(olHit);
    const r = await result;
    expect(r.status).toBe('found');
    expect(r.status === 'found' && r.source).toBe('openlibrary');
  });

  it('geeft notFound als beide bronnen niets vinden', async () => {
    const result = service.lookup(ISBN);
    http.expectOne(googleUrl).flush({ totalItems: 0 });
    http.expectOne(olUrl).flush({});
    expect(await result).toEqual({ status: 'notFound' });
  });

  it('geeft unavailable als beide bronnen een netwerkfout geven', async () => {
    const result = service.lookup(ISBN);
    http.expectOne(googleUrl).error(new ProgressEvent('error'));
    http.expectOne(olUrl).error(new ProgressEvent('error'));
    expect(await result).toEqual({ status: 'unavailable' });
  });

  it('geeft notFound als één bron faalt en de andere niets vindt', async () => {
    const result = service.lookup(ISBN);
    http.expectOne(googleUrl).error(new ProgressEvent('error'));
    http.expectOne(olUrl).flush({});
    expect(await result).toEqual({ status: 'notFound' });
  });
});
