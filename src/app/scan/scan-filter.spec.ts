import { ScanFilter } from './scan-filter';

const A = '9789023466796';
const B = '9780306406157';

describe('ScanFilter zonder bevestiging', () => {
  it('accepteert een boek-EAN', () => expect(new ScanFilter({ confirmations: 1 }).accept(A, 0)).toBe(A));

  it('negeert dezelfde code binnen 3 s', () => {
    const f = new ScanFilter({ confirmations: 1 });
    f.accept(A, 0);
    expect(f.accept(A, 2999)).toBeNull();
  });

  it('accepteert dezelfde code na 3 s', () => {
    const f = new ScanFilter({ confirmations: 1 });
    f.accept(A, 0);
    expect(f.accept(A, 3000)).toBe(A);
  });

  it('accepteert direct een andere code', () => {
    const f = new ScanFilter({ confirmations: 1 });
    f.accept(A, 0);
    expect(f.accept(B, 10)).toBe(B);
  });

  it('negeert niet-boekcodes (Review Focus 2)', () => {
    const f = new ScanFilter({ confirmations: 1 });
    expect(f.accept('8710398527738', 0)).toBeNull();
    expect(f.accept('52499', 0)).toBeNull();
    expect(f.accept('9789023466797', 0)).toBeNull();
  });

  it('een genegeerde niet-boekcode reset het venster niet', () => {
    const f = new ScanFilter({ confirmations: 1 });
    f.accept(A, 0);
    f.accept('52499', 100);
    expect(f.accept(A, 200)).toBeNull();
  });

  it('zolang de camera dezelfde code blijft zien, blijft hij genegeerd', () => {
    const f = new ScanFilter({ confirmations: 1 });
    f.accept(A, 0);
    expect(f.accept(A, 2000)).toBeNull();
    expect(f.accept(A, 4000)).toBeNull();
    expect(f.accept(A, 7000)).toBe(A);
  });

  it('twee boeken tegelijk in beeld geven elk maar één keer een scan (review #1)', () => {
    const f = new ScanFilter({ confirmations: 1 });
    expect(f.accept(A, 0)).toBe(A);
    expect(f.accept(B, 1)).toBe(B);
    expect(f.accept(A, 250)).toBeNull();
    expect(f.accept(B, 251)).toBeNull();
    expect(f.accept(A, 500)).toBeNull();
  });
});

describe('ScanFilter met bevestiging (standaard)', () => {
  // Echte misleesactie: beide hebben een geldig controlecijfer.
  const MISREAD = '9789040120138';
  const REAL = '9789041420138';

  it('een code die één keer gelezen is, telt nog niet', () => {
    expect(new ScanFilter().accept(A, 0)).toBeNull();
  });

  it('een code die twee keer gelezen is, telt één keer', () => {
    const f = new ScanFilter();
    f.accept(A, 0);
    expect(f.accept(A, 250)).toBe(A);
    expect(f.accept(A, 500)).toBeNull();
  });

  it('een eenmalige misleesactie gevolgd door de echte code geeft alleen de echte code', () => {
    const f = new ScanFilter();
    const results = [f.accept(MISREAD, 0), f.accept(REAL, 250), f.accept(REAL, 500), f.accept(REAL, 750)];
    expect(results.filter((r) => r !== null)).toEqual([REAL]);
  });

  it('twee lezingen te ver uit elkaar tellen niet als bevestiging', () => {
    const f = new ScanFilter();
    f.accept(A, 0);
    expect(f.accept(A, 1500)).toBeNull();
    expect(f.accept(A, 1750)).toBe(A);
  });

  it('blijft het boek in beeld, dan telt het niet opnieuw; na 3 s weg wel (weer met bevestiging)', () => {
    const f = new ScanFilter();
    f.accept(A, 0);
    expect(f.accept(A, 250)).toBe(A);
    expect(f.accept(A, 2000)).toBeNull();
    expect(f.accept(A, 4500)).toBeNull();
    expect(f.accept(A, 8000)).toBeNull();
    expect(f.accept(A, 8250)).toBe(A);
  });
});
