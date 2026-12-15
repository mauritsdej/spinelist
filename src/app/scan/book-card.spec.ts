import { TestBed } from '@angular/core/testing';
import { BookCard, CardStatus } from './book-card';
import { BookData } from '../lookup/book-data';

function render(status: CardStatus, data: BookData | null = null) {
  TestBed.configureTestingModule({ imports: [BookCard] });
  const fixture = TestBed.createComponent(BookCard);
  fixture.componentRef.setInput('status', status);
  fixture.componentRef.setInput('isbn13', '9789023466796');
  fixture.componentRef.setInput('data', data);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('BookCard', () => {
  it('toont titel, auteurs en omslag', () => {
    const el = render('found', {
      title: 'De avonden',
      authors: ['Gerard Reve', 'X'],
      coverUrl: 'https://x/c.jpg',
    });
    expect(el.textContent).toContain('De avonden');
    expect(el.textContent).toContain('Gerard Reve, X');
    expect(el.querySelector('img')?.getAttribute('src')).toBe('https://x/c.jpg');
  });

  const cases: [CardStatus, string][] = [
    ['added', 'Toegevoegd'],
    ['duplicate', 'Staat al op je plank'],
    ['incomplete', 'Niet gevonden — later aanvullen'],
    ['unavailable', 'Geen verbinding'],
    ['invalid', 'Geen geldig ISBN'],
    ['loading', 'Opzoeken…'],
  ];
  for (const [status, label] of cases) {
    it(`toont "${label}" bij status ${status}`, () => {
      expect(render(status).textContent).toContain(label);
    });
  }

  it('toont de ISBN als er geen boekdata is', () => {
    expect(render('incomplete').textContent).toContain('9789023466796');
  });
});
