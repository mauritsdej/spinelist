import { TestBed } from '@angular/core/testing';
import { ScanFlowService } from './scan-flow.service';
import { BookLookupService } from '../lookup/book-lookup.service';
import { LookupResult } from '../lookup/book-data';
import { BOOK_DB, BookDb } from '../books/book-db';
import { BookRepository } from '../books/book-repository.service';

const ISBN = '9789023466796';

describe('ScanFlowService', () => {
  let db: BookDb;
  let flow: ScanFlowService;
  let repo: BookRepository;
  let lookupCalls: number;
  let nextResult: () => Promise<LookupResult>;

  beforeEach(() => {
    db = new BookDb(`test-${crypto.randomUUID()}`);
    lookupCalls = 0;
    nextResult = async () => ({
      status: 'found',
      data: { title: 'De avonden', authors: ['Gerard Reve'] },
      source: 'googlebooks',
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: BOOK_DB, useValue: db },
        {
          provide: BookLookupService,
          useValue: {
            lookup: () => {
              lookupCalls++;
              return nextResult();
            },
          },
        },
      ],
    });
    flow = TestBed.inject(ScanFlowService);
    repo = TestBed.inject(BookRepository);
  });

  afterEach(async () => {
    await db.delete();
  });

  it('slaat een gevonden boek op als added', async () => {
    const outcome = await flow.handleIsbn(ISBN);
    expect(outcome.status).toBe('added');
    expect(outcome.isbn13).toBe(ISBN);
    const saved = await repo.findByIsbn(ISBN);
    expect(saved).toMatchObject({ title: 'De avonden', authors: ['Gerard Reve'], source: 'googlebooks' });
    expect(outcome.book).toEqual(saved);
  });

  it('een bestaande ISBN geeft duplicate zonder op te zoeken', async () => {
    const existing = await repo.add({ isbn13: ISBN, title: 'Al aanwezig', authors: [], source: 'handmatig' });
    const outcome = await flow.handleIsbn(ISBN);
    expect(outcome).toEqual({ status: 'duplicate', isbn13: ISBN, book: existing });
    expect(lookupCalls).toBe(0);
  });

  it('notFound wordt opgeslagen als onvolledig', async () => {
    nextResult = async () => ({ status: 'notFound' });
    const outcome = await flow.handleIsbn(ISBN);
    expect(outcome.status).toBe('incomplete');
    expect(await repo.findByIsbn(ISBN)).toMatchObject({ title: '', authors: [], source: 'onvolledig' });
  });

  it('unavailable slaat niets op', async () => {
    nextResult = async () => ({ status: 'unavailable' });
    const outcome = await flow.handleIsbn(ISBN);
    expect(outcome).toEqual({ status: 'unavailable', isbn13: ISBN });
    expect(await db.books.count()).toBe(0);
  });

  it('dezelfde ISBN twee keer tegelijk geeft één boek (Review Focus 1)', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    nextResult = async () => {
      await gate;
      return { status: 'found', data: { title: 'T', authors: [] }, source: 'beide' };
    };
    const first = flow.handleIsbn(ISBN);
    const second = flow.handleIsbn(ISBN);
    release();
    const statuses = (await Promise.all([first, second])).map((o) => o.status).sort();
    expect(statuses).toEqual(['added', 'duplicate']);
    expect(await db.books.count()).toBe(1);
  });
});
