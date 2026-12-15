import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BookDetailPage } from './book-detail.page';
import { BookRepository } from '../books/book-repository.service';
import { Book } from '../books/book';

const BOOK: Book = {
  id: 'abc',
  isbn13: '9789023466796',
  title: 'De avonden',
  subtitle: 'Een winterverhaal',
  authors: ['Gerard Reve'],
  publisher: 'De Bezige Bij',
  publishedYear: 1947,
  source: 'beide',
  addedAt: '2026-12-15T10:00:00.000Z',
  updatedAt: '2026-12-15T10:00:00.000Z',
};

describe('BookDetailPage', () => {
  let removed: string[];
  let navigated: unknown[];
  let removeError: Error | null = null;

  beforeEach(() => (removeError = null));

  async function setup(confirmAnswer: boolean, book: Book | null = BOOK) {
    removed = [];
    navigated = [];
    vi.spyOn(window, 'confirm').mockReturnValue(confirmAnswer);
    TestBed.configureTestingModule({
      imports: [BookDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: BookRepository,
          useValue: {
            get: async () => book ?? undefined,
            remove: async (id: string) => {
              if (removeError) throw removeError;
              removed.push(id);
            },
          },
        },
      ],
    });
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockImplementation(async (url) => {
      navigated.push(url);
      return true;
    });
    const fixture = TestBed.createComponent(BookDetailPage);
    fixture.componentRef.setInput('id', 'abc');
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  afterEach(() => vi.restoreAllMocks());

  it('toont alle velden', async () => {
    const el = (await setup(true)).nativeElement as HTMLElement;
    for (const text of ['De avonden', 'Een winterverhaal', 'Gerard Reve', 'De Bezige Bij', '1947', '9789023466796']) {
      expect(el.textContent).toContain(text);
    }
  });

  it('verwijdert na bevestiging en gaat terug naar de lijst', async () => {
    const fixture = await setup(true);
    const button = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Verwijderen'),
    )!;
    button.click();
    await fixture.whenStable();
    expect(window.confirm).toHaveBeenCalledWith('Dit boek verwijderen?');
    expect(removed).toEqual(['abc']);
    expect(navigated).toEqual(['/']);
  });

  it('toont de fout als verwijderen mislukt', async () => {
    removeError = new Error('Internal error opening backing store');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fixture = await setup(true);
    const el = fixture.nativeElement as HTMLElement;
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Verwijderen'))!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(navigated).toEqual([]);
    expect(el.textContent).toContain('Verwijderen is mislukt');
    expect(el.textContent).toContain('Internal error opening backing store');
  });

  it('verwijdert niets zonder bevestiging', async () => {
    const fixture = await setup(false);
    const button = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Verwijderen'),
    )!;
    button.click();
    await fixture.whenStable();
    expect(removed).toEqual([]);
  });

  it('linkt naar bewerken', async () => {
    const el = (await setup(true)).nativeElement as HTMLElement;
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/boek/abc/bewerken');
  });

  it('meldt het als het boek niet bestaat', async () => {
    const el = (await setup(true, null)).nativeElement as HTMLElement;
    expect(el.textContent).toContain('Boek niet gevonden');
  });
});
