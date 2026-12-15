import { vibrateFor } from './feedback';

describe('vibrateFor', () => {
  let calls: (number | number[])[];

  beforeEach(() => {
    calls = [];
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: (pattern: number | number[]) => {
        calls.push(pattern);
        return true;
      },
    });
  });

  afterEach(() => {
    delete (navigator as { vibrate?: unknown }).vibrate;
  });

  it('trilt kort bij toegevoegd', () => {
    vibrateFor('added');
    expect(calls).toEqual([100]);
  });

  it('trilt dubbel bij een dubbel boek', () => {
    vibrateFor('duplicate');
    expect(calls).toEqual([[80, 60, 80]]);
  });

  it('trilt niet bij andere uitkomsten', () => {
    vibrateFor('incomplete');
    vibrateFor('unavailable');
    expect(calls).toEqual([]);
  });

  it('doet niets zonder vibrate-ondersteuning', () => {
    delete (navigator as { vibrate?: unknown }).vibrate;
    expect(() => vibrateFor('added')).not.toThrow();
  });
});
