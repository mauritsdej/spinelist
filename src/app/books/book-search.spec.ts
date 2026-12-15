import { Book } from './book';
import { filterBooks } from './book-search';

const b = (title: string, authors: string[], isbn13?: string) =>
  ({ id: title, title, authors, isbn13, source: 'handmatig', addedAt: '', updatedAt: '' }) as Book;

describe('filterBooks', () => {
  it('zoekt hoofdletterongevoelig op auteur (Review Focus 5)', () =>
    expect(filterBooks([b('Het boek', ['W.F. Hermans'])], 'hermans').length).toBe(1));

  it('zoekt op titel', () =>
    expect(filterBooks([b('De avonden', []), b('Max Havelaar', [])], 'avond').map((x) => x.title)).toEqual([
      'De avonden',
    ]));

  it('negeert accenten in het boek (Review Focus 5)', () =>
    expect(filterBooks([b('Jane Eyre', ['Charlotte Brontë'])], 'bronte').length).toBe(1));

  it('negeert accenten in de zoekterm', () =>
    expect(filterBooks([b('Jane Eyre', ['Charlotte Bronte'])], 'Brontë').length).toBe(1));

  it('zoekt op ISBN met streepjes', () =>
    expect(filterBooks([b('X', [], '9789023466796')], '978-90-234').length).toBe(1));

  it('lege zoekterm geeft alles', () => expect(filterBooks([b('A', []), b('B', [])], ' ').length).toBe(2));

  it('geen treffer geeft een lege lijst', () => expect(filterBooks([b('A', ['B'])], 'zzz')).toEqual([]));
});
