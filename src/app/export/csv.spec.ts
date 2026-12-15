import { booksToCsv } from './csv';
import { Book } from '../books/book';

const book = (over: Partial<Book>): Book => ({
  id: '1',
  title: 'T',
  authors: [],
  source: 'beide',
  addedAt: '2026-12-15T10:00:00.000Z',
  updatedAt: '2026-12-15T10:00:00.000Z',
  ...over,
});

const HEADER = '﻿ISBN;Titel;Auteurs;Uitgever;Jaar;Toegevoegd\r\n';

describe('booksToCsv', () => {
  it('geeft alleen de kop bij geen boeken', () => expect(booksToCsv([])).toBe(HEADER));

  it('schrijft een regel per boek', () => {
    const csv = booksToCsv([
      book({
        isbn13: '9789023466796',
        title: 'De avonden',
        authors: ['Gerard Reve', 'X'],
        publisher: 'De Bezige Bij',
        publishedYear: 1947,
      }),
    ]);
    expect(csv).toBe(HEADER + '"=""9789023466796""";De avonden;Gerard Reve, X;De Bezige Bij;1947;2026-12-15\r\n');
  });

  it('laat ontbrekende velden leeg', () => {
    expect(booksToCsv([book({ title: 'T' })])).toBe(HEADER + ';T;;;;2026-12-15\r\n');
  });

  it('quote velden met ; en " (Review Focus 4)', () => {
    expect(booksToCsv([book({ title: 'Hij zei "ja"; nee' })])).toBe(
      HEADER + ';"Hij zei ""ja""; nee";;;;2026-12-15\r\n',
    );
  });

  it('quote velden met een regeleinde (Review Focus 4)', () => {
    expect(booksToCsv([book({ title: 'Regel 1\nRegel 2' })])).toBe(
      HEADER + ';"Regel 1\nRegel 2";;;;2026-12-15\r\n',
    );
  });
});
