import { TestBed } from '@angular/core/testing';
import { BOOK_DB, BookDb } from './book-db';
import { BookRepository, DuplicateIsbnError } from './book-repository.service';
import { BookDraft } from './book';

const draft = (over: Partial<BookDraft> = {}): BookDraft => ({
  title: 'De avonden',
  authors: ['Gerard Reve'],
  isbn13: '9789023466796',
  source: 'beide',
  ...over,
});

async function until(condition: () => boolean, timeoutMs = 2000): Promise<void> {
  const start = Date.now();
  while (!condition()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout');
    await new Promise((r) => setTimeout(r, 10));
  }
}

describe('BookRepository', () => {
  let db: BookDb;
  let repo: BookRepository;

  beforeEach(async () => {
    db = new BookDb(`test-${crypto.randomUUID()}`);
    TestBed.configureTestingModule({ providers: [{ provide: BOOK_DB, useValue: db }] });
    repo = TestBed.inject(BookRepository);
  });

  afterEach(async () => {
    await db.delete();
  });

  it('add geeft een boek met id en gelijke tijdstempels', async () => {
    const book = await repo.add(draft());
    expect(book.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(book.addedAt).toBe(book.updatedAt);
    expect(await repo.get(book.id)).toEqual(book);
  });

  it('add met een bestaande isbn13 geeft DuplicateIsbnError', async () => {
    await repo.add(draft());
    await expect(repo.add(draft({ title: 'Ander' }))).rejects.toBeInstanceOf(DuplicateIsbnError);
  });

  it('twee boeken zonder isbn13 mogen naast elkaar bestaan', async () => {
    await repo.add(draft({ isbn13: undefined, title: 'A', source: 'handmatig' }));
    await repo.add(draft({ isbn13: undefined, title: 'B', source: 'handmatig' }));
    expect(await db.books.count()).toBe(2);
  });

  it('findByIsbn vindt het boek', async () => {
    const book = await repo.add(draft());
    expect(await repo.findByIsbn('9789023466796')).toEqual(book);
    expect(await repo.findByIsbn('9780306406157')).toBeUndefined();
  });

  it('update wijzigt velden en updatedAt, niet addedAt', async () => {
    const book = await repo.add(draft());
    await new Promise((r) => setTimeout(r, 5));
    await repo.update(book.id, { title: 'Nieuw' });
    const updated = (await repo.get(book.id))!;
    expect(updated.title).toBe('Nieuw');
    expect(updated.addedAt).toBe(book.addedAt);
    expect(updated.updatedAt > book.updatedAt).toBe(true);
  });

  it('update naar een bestaande isbn13 geeft DuplicateIsbnError', async () => {
    await repo.add(draft());
    const other = await repo.add(draft({ isbn13: '9780306406157' }));
    await expect(repo.update(other.id, { isbn13: '9789023466796' })).rejects.toBeInstanceOf(DuplicateIsbnError);
  });

  it('update met een leeggemaakt veld verwijdert dat veld', async () => {
    const book = await repo.add(draft({ publisher: 'Querido' }));
    await repo.update(book.id, { publisher: undefined });
    expect((await repo.get(book.id))!.publisher).toBeUndefined();
  });

  it('remove verwijdert het boek', async () => {
    const book = await repo.add(draft());
    await repo.remove(book.id);
    expect(await repo.get(book.id)).toBeUndefined();
  });

  it('books is live en gesorteerd op nieuwste eerst', async () => {
    await repo.add(draft({ isbn13: '9789023466796', title: 'Eerste' }));
    await new Promise((r) => setTimeout(r, 5));
    await repo.add(draft({ isbn13: '9780306406157', title: 'Tweede' }));
    await until(() => repo.books().length === 2);
    expect(repo.books().map((b) => b.title)).toEqual(['Tweede', 'Eerste']);
  });

  it('importBooks voegt nieuwe toe en slaat bestaande id of isbn13 over', async () => {
    const existing = await repo.add(draft({ isbn13: '9789023466796', title: 'Bestaand' }));
    const stamp = '2026-01-01T00:00:00.000Z';
    const result = await repo.importBooks([
      { id: 'nieuw', isbn13: '9780306406157', title: 'Nieuw', authors: [], source: 'beide', addedAt: stamp, updatedAt: stamp },
      { id: 'ander-id', isbn13: '9789023466796', title: 'Zelfde ISBN', authors: [], source: 'beide', addedAt: stamp, updatedAt: stamp },
      { id: existing.id, title: 'Zelfde id', authors: [], source: 'handmatig', addedAt: stamp, updatedAt: stamp },
    ]);
    expect(result).toEqual({ added: 1, skipped: 2 });
    expect(await repo.get(existing.id)).toEqual(existing);
    expect((await repo.get('nieuw'))?.addedAt).toBe(stamp);
    expect(await db.books.count()).toBe(2);
  });
});
