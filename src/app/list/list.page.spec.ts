import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ListPage } from './list.page';
import { BookRepository } from '../books/book-repository.service';
import { Book } from '../books/book';

const book = (id: string, title: string, authors: string[], extra: Partial<Book> = {}): Book => ({
  id,
  title,
  authors,
  source: 'beide',
  addedAt: '',
  updatedAt: '',
  ...extra,
});

describe('ListPage', () => {
  async function setup(books: Book[]) {
    TestBed.configureTestingModule({
      imports: [ListPage],
      providers: [provideRouter([]), { provide: BookRepository, useValue: { books: signal(books) } }],
    });
    const fixture = TestBed.createComponent(ListPage);
    await fixture.whenStable();
    return fixture;
  }

  it('toont het aantal boeken en de lijst', async () => {
    const fixture = await setup([book('1', 'De avonden', ['Gerard Reve']), book('2', 'Max Havelaar', ['Multatuli'])]);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('2 boeken');
    expect(el.querySelectorAll('li').length).toBe(2);
    expect(el.textContent).toContain('Gerard Reve');
  });

  it('zegt "1 boek" bij één boek', async () => {
    const fixture = await setup([book('1', 'A', [])]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('1 boek');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('1 boeken');
  });

  it('filtert tijdens het typen', async () => {
    const fixture = await setup([book('1', 'De avonden', ['Gerard Reve']), book('2', 'Max Havelaar', ['Multatuli'])]);
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'multa';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(el.querySelectorAll('li').length).toBe(1);
    expect(el.textContent).toContain('Max Havelaar');
  });

  it('toont een onvolledig boek met ISBN en label', async () => {
    const fixture = await setup([book('1', '', [], { isbn13: '9789023466796', source: 'onvolledig' })]);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('9789023466796');
    expect(el.textContent).toContain('onvolledig');
  });

  it('linkt naar het boekdetail en naar scannen', async () => {
    const fixture = await setup([book('abc', 'A', [])]);
    const el = fixture.nativeElement as HTMLElement;
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/boek/abc');
    expect(hrefs).toContain('/scan');
    expect(hrefs).toContain('/nieuw');
    expect(hrefs).toContain('/instellingen');
  });

  it('toont het logo en de naam SpineList in de kop', async () => {
    const fixture = await setup([]);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1 img')?.getAttribute('src')).toBe('icons/logo.svg');
    expect(el.querySelector('h1')?.textContent?.replace(/\s/g, '')).toBe('spinelist');
    expect(el.querySelector('h1')?.getAttribute('aria-label')).toBe('SpineList');
  });

  it('toont een lege-lijstmelding zonder boeken', async () => {
    const fixture = await setup([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nog geen boeken');
  });
});
