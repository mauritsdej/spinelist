import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BookFormPage } from './book-form.page';
import { BookRepository, DuplicateIsbnError } from '../books/book-repository.service';
import { Book, BookDraft } from '../books/book';

const EXISTING: Book = {
  id: 'abc',
  isbn13: '9789023466796',
  title: '',
  authors: [],
  source: 'onvolledig',
  addedAt: '2026-12-15T10:00:00.000Z',
  updatedAt: '2026-12-15T10:00:00.000Z',
};

describe('BookFormPage', () => {
  let added: BookDraft[];
  let updated: [string, Partial<BookDraft>][];
  let navigated: unknown[];
  let addError: Error | null;

  async function setup(id?: string, existing: Book = EXISTING) {
    added = [];
    updated = [];
    navigated = [];
    addError = null;
    TestBed.configureTestingModule({
      imports: [BookFormPage],
      providers: [
        provideRouter([]),
        {
          provide: BookRepository,
          useValue: {
            get: async () => existing,
            add: async (draft: BookDraft) => {
              if (addError) throw addError;
              added.push(draft);
              return { ...draft, id: 'new-id', addedAt: '', updatedAt: '' };
            },
            update: async (bookId: string, changes: Partial<BookDraft>) => {
              updated.push([bookId, changes]);
            },
          },
        },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockImplementation(async (url) => {
      navigated.push(url);
      return true;
    });
    const fixture = TestBed.createComponent(BookFormPage);
    if (id) fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => vi.restoreAllMocks());

  function fill(fixture: Awaited<ReturnType<typeof setup>>, values: Record<string, string>) {
    const el = fixture.nativeElement as HTMLElement;
    for (const [name, value] of Object.entries(values)) {
      const input = el.querySelector(`[name="${name}"]`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
  }

  async function save(fixture: Awaited<ReturnType<typeof setup>>) {
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    return el;
  }

  it('voegt een nieuw boek handmatig toe', async () => {
    const fixture = await setup();
    fill(fixture, { title: ' De avonden ', authors: 'A, B ,', publisher: 'P', year: '1999', isbn: '0-306-40615-2' });
    await save(fixture);
    expect(added).toEqual([
      {
        title: 'De avonden',
        authors: ['A', 'B'],
        publisher: 'P',
        publishedYear: 1999,
        isbn13: '9780306406157',
        source: 'handmatig',
      },
    ]);
    expect(navigated).toEqual(['/boek/new-id']);
  });

  it('laat lege optionele velden weg', async () => {
    const fixture = await setup();
    fill(fixture, { title: 'T' });
    await save(fixture);
    expect(added).toEqual([{ title: 'T', authors: [], source: 'handmatig' }]);
  });

  it('eist een titel', async () => {
    const fixture = await setup();
    fill(fixture, { title: '  ' });
    const el = await save(fixture);
    expect(el.textContent).toContain('Titel is verplicht');
    expect(added).toEqual([]);
  });

  it('weigert een ongeldig ISBN', async () => {
    const fixture = await setup();
    fill(fixture, { title: 'T', isbn: '123' });
    const el = await save(fixture);
    expect(el.textContent).toContain('Geen geldig ISBN');
    expect(added).toEqual([]);
  });

  it('weigert een ongeldig jaar', async () => {
    const fixture = await setup();
    fill(fixture, { title: 'T', year: '1200' });
    const el = await save(fixture);
    expect(el.textContent).toContain('Ongeldig jaar');
    expect(added).toEqual([]);
  });

  it('meldt een dubbel ISBN', async () => {
    const fixture = await setup();
    addError = new DuplicateIsbnError('9780306406157');
    fill(fixture, { title: 'T', isbn: '9780306406157' });
    const el = await save(fixture);
    expect(el.textContent).toContain('Dit ISBN staat al op je plank');
  });

  it('vult een onvolledig boek aan: bron wordt handmatig', async () => {
    const fixture = await setup('abc');
    const isbnInput = (fixture.nativeElement as HTMLElement).querySelector('[name="isbn"]') as HTMLInputElement;
    expect(isbnInput.value).toBe('9789023466796');
    fill(fixture, { title: 'Aangevuld', authors: 'X' });
    await save(fixture);
    expect(updated).toEqual([
      [
        'abc',
        {
          title: 'Aangevuld',
          authors: ['X'],
          publisher: undefined,
          publishedYear: undefined,
          isbn13: '9789023466796',
          source: 'handmatig',
        },
      ],
    ]);
    expect(navigated).toEqual(['/boek/abc']);
  });

  it('bewerken van een gevonden boek houdt de bron', async () => {
    const fixture = await setup('abc', { ...EXISTING, title: 'Oud', source: 'googlebooks' });
    fill(fixture, { title: 'Nieuw' });
    await save(fixture);
    expect(updated[0][1].source).toBe('googlebooks');
    expect(updated[0][1].title).toBe('Nieuw');
  });
});
