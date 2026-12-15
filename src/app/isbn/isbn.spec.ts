import { isBookEan, normalizeIsbn } from './isbn';

describe('normalizeIsbn', () => {
  it('accepteert geldige ISBN-13', () => expect(normalizeIsbn('9789023466796')).toBe('9789023466796'));
  it('negeert streepjes en spaties', () =>
    expect(normalizeIsbn(' 978-90-234 6679-6 ')).toBe('9789023466796'));
  it('zet ISBN-10 om naar ISBN-13', () => expect(normalizeIsbn('0-306-40615-2')).toBe('9780306406157'));
  it('accepteert X als controlecijfer', () => expect(normalizeIsbn('080442957X')).toBe('9780804429573'));
  it('accepteert kleine x als controlecijfer', () =>
    expect(normalizeIsbn('080442957x')).toBe('9780804429573'));
  it('weigert foute checksum bij ISBN-13', () => expect(normalizeIsbn('9789023466797')).toBeNull());
  it('weigert foute checksum bij ISBN-10', () => expect(normalizeIsbn('0306406153')).toBeNull());
  it('weigert X midden in een ISBN-10', () => expect(normalizeIsbn('08044X9575')).toBeNull());
  it('weigert ISBN-13 met niet-boekprefix', () => expect(normalizeIsbn('8710398527738')).toBeNull());
  it('weigert onzin', () => expect(normalizeIsbn('abc')).toBeNull());
  it('weigert lege invoer', () => expect(normalizeIsbn('  ')).toBeNull());
});

describe('isBookEan', () => {
  it('accepteert 978-prefix', () => expect(isBookEan('9789023466796')).toBe(true));
  it('accepteert 979-prefix', () => expect(isBookEan('9791032305690')).toBe(true));
  it('weigert foute checksum', () => expect(isBookEan('9789023466797')).toBe(false));
  it('weigert niet-boek-EAN', () => expect(isBookEan('8710398527738')).toBe(false));
  it('weigert EAN-5 add-on', () => expect(isBookEan('52499')).toBe(false));
  it('weigert ISBN-10-vorm', () => expect(isBookEan('0306406152')).toBe(false));
  it('weigert streepjes (ruwe scan)', () => expect(isBookEan('978-9023466796')).toBe(false));
});
