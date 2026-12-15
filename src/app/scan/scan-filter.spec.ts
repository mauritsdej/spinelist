import { ScanFilter } from './scan-filter';

const A = '9789023466796';
const B = '9780306406157';

describe('ScanFilter', () => {
  it('accepteert een boek-EAN', () => expect(new ScanFilter().accept(A, 0)).toBe(A));

  it('negeert dezelfde code binnen 3 s', () => {
    const f = new ScanFilter();
    f.accept(A, 0);
    expect(f.accept(A, 2999)).toBeNull();
  });

  it('accepteert dezelfde code na 3 s', () => {
    const f = new ScanFilter();
    f.accept(A, 0);
    expect(f.accept(A, 3000)).toBe(A);
  });

  it('accepteert direct een andere code', () => {
    const f = new ScanFilter();
    f.accept(A, 0);
    expect(f.accept(B, 10)).toBe(B);
  });

  it('negeert niet-boekcodes (Review Focus 2)', () => {
    const f = new ScanFilter();
    expect(f.accept('8710398527738', 0)).toBeNull();
    expect(f.accept('52499', 0)).toBeNull();
    expect(f.accept('9789023466797', 0)).toBeNull();
  });

  it('een genegeerde niet-boekcode reset het venster niet', () => {
    const f = new ScanFilter();
    f.accept(A, 0);
    f.accept('52499', 100);
    expect(f.accept(A, 200)).toBeNull();
  });

  it('zolang de camera dezelfde code blijft zien, blijft hij genegeerd', () => {
    const f = new ScanFilter();
    f.accept(A, 0);
    expect(f.accept(A, 2000)).toBeNull();
    expect(f.accept(A, 4000)).toBeNull();
    expect(f.accept(A, 7000)).toBe(A);
  });

  it('twee boeken tegelijk in beeld geven elk maar één keer een scan (review #1)', () => {
    const f = new ScanFilter();
    expect(f.accept(A, 0)).toBe(A);
    expect(f.accept(B, 1)).toBe(B);
    expect(f.accept(A, 250)).toBeNull();
    expect(f.accept(B, 251)).toBeNull();
    expect(f.accept(A, 500)).toBeNull();
  });
});
