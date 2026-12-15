import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SettingsPage } from './settings.page';
import { Downloader } from '../export/download';
import { BookRepository } from '../books/book-repository.service';
import { Book } from '../books/book';

const BOOK: Book = {
  id: '1',
  isbn13: '9789023466796',
  title: 'De avonden',
  authors: ['Gerard Reve'],
  source: 'beide',
  addedAt: '2026-12-15T10:00:00.000Z',
  updatedAt: '2026-12-15T10:00:00.000Z',
};

describe('SettingsPage', () => {
  let downloads: { filename: string; content: string; mime: string }[];
  let imported: Book[][];

  async function setup(persisted: boolean | undefined) {
    downloads = [];
    imported = [];
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: persisted === undefined ? undefined : { persisted: async () => persisted },
    });
    TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [
        provideRouter([]),
        {
          provide: Downloader,
          useValue: {
            downloadText: (filename: string, content: string, mime: string) =>
              downloads.push({ filename, content, mime }),
          },
        },
        {
          provide: BookRepository,
          useValue: {
            books: signal([BOOK]),
            importBooks: async (books: Book[]) => {
              imported.push(books);
              return { added: 1, skipped: 2 };
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => {
    delete (navigator as { storage?: unknown }).storage;
  });

  function button(fixture: Awaited<ReturnType<typeof setup>>, label: string): HTMLButtonElement {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find((b) =>
      b.textContent?.includes(label),
    )!;
  }

  async function importFile(fixture: Awaited<ReturnType<typeof setup>>, text: string) {
    const input = (fixture.nativeElement as HTMLElement).querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([text], 'backup.json', { type: 'application/json' });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new Event('change'));
    for (let i = 0; i < 5; i++) {
      await fixture.whenStable();
      await new Promise((r) => setTimeout(r, 0));
    }
    fixture.detectChanges();
  }

  it('exporteert een CSV-bestand', async () => {
    const fixture = await setup(true);
    button(fixture, 'CSV exporteren').click();
    expect(downloads.length).toBe(1);
    expect(downloads[0].filename).toMatch(/^spinelist-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(downloads[0].mime).toBe('text/csv;charset=utf-8');
    expect(downloads[0].content).toContain('De avonden');
  });

  it('exporteert een back-up', async () => {
    const fixture = await setup(true);
    button(fixture, 'Back-up exporteren').click();
    expect(downloads[0].filename).toMatch(/^spinelist-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(downloads[0].mime).toBe('application/json');
    expect(JSON.parse(downloads[0].content)).toMatchObject({ version: 1, books: [BOOK] });
  });

  it('importeert een geldige back-up en meldt de aantallen', async () => {
    const fixture = await setup(true);
    await importFile(fixture, JSON.stringify({ version: 1, exportedAt: '', books: [BOOK] }));
    expect(imported).toEqual([[BOOK]]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('1 toegevoegd, 2 overgeslagen');
  });

  it('meldt een ongeldig back-upbestand zonder te importeren', async () => {
    const fixture = await setup(true);
    await importFile(fixture, 'geen json');
    expect(imported).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Dit is geen geldig SpineList-back-upbestand',
    );
  });

  it('toont dat de opslag permanent is', async () => {
    const fixture = await setup(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Opslag is permanent');
  });

  it('waarschuwt als de opslag niet permanent is', async () => {
    const fixture = await setup(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Opslag kan door Chrome worden opgeruimd',
    );
  });
});
