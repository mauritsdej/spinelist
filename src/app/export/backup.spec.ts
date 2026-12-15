import { BackupError, createBackup, parseBackup } from './backup';
import { Book } from '../books/book';

const BOOKS: Book[] = [
  {
    id: '1',
    isbn13: '9789023466796',
    title: 'De avonden',
    authors: ['Gerard Reve'],
    source: 'beide',
    addedAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
  },
];
const NOW = new Date('2026-12-15T12:00:00.000Z');

describe('createBackup', () => {
  it('maakt versie 1 met exportdatum', () =>
    expect(createBackup(BOOKS, NOW)).toEqual({
      version: 1,
      exportedAt: '2026-12-15T12:00:00.000Z',
      books: BOOKS,
    }));
});

describe('parseBackup', () => {
  it('leest een eigen back-up terug', () =>
    expect(parseBackup(JSON.stringify(createBackup(BOOKS, NOW))).books).toEqual(BOOKS));

  const invalid: [string, string][] = [
    ['geen JSON', 'geen json'],
    ['onbekende versie', '{"version":2,"exportedAt":"x","books":[]}'],
    ['ontbrekende boeken', '{"version":1}'],
    ['boek zonder id', '{"version":1,"books":[{"title":"T","authors":[],"source":"beide","addedAt":"","updatedAt":""}]}'],
    ['boek met verkeerde auteurs', '{"version":1,"books":[{"id":"1","title":"T","authors":"A","source":"beide","addedAt":"","updatedAt":""}]}'],
    ['boek met onbekende bron', '{"version":1,"books":[{"id":"1","title":"T","authors":[],"source":"x","addedAt":"","updatedAt":""}]}'],
    ['JSON-array', '[]'],
  ];
  for (const [name, text] of invalid) {
    it(`weigert ${name} (Review Focus 3)`, () => {
      expect(() => parseBackup(text)).toThrow(BackupError);
      expect(() => parseBackup(text)).toThrow('Dit is geen geldig SpineList-back-upbestand');
    });
  }
});
