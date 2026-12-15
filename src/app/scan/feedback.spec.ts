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

  it('trilt lang bij een onvolledig (wel opgeslagen) boek', () => {
    vibrateFor('incomplete');
    expect(calls).toEqual([300]);
  });

  it('trilt drie keer als opzoeken niet lukte', () => {
    vibrateFor('unavailable');
    expect(calls).toEqual([[150, 80, 150, 80, 150]]);
  });

  it('doet niets zonder vibrate-ondersteuning', () => {
    delete (navigator as { vibrate?: unknown }).vibrate;
    expect(() => vibrateFor('added')).not.toThrow();
  });
});
