import { Observable } from 'rxjs';
import { VisibilitySource, whileVisible } from './while-visible';

function fakeDocument(initial: DocumentVisibilityState) {
  const target = new EventTarget() as EventTarget & { visibilityState: DocumentVisibilityState };
  target.visibilityState = initial;
  const set = (state: DocumentVisibilityState) => {
    target.visibilityState = state;
    target.dispatchEvent(new Event('visibilitychange'));
  };
  return { doc: target as VisibilitySource, set };
}

/** Bron die bijhoudt hoe vaak hij geabonneerd en weer opgezegd is. */
function trackedSource() {
  const stats = { subscribed: 0, unsubscribed: 0 };
  const source = () =>
    new Observable<number>((subscriber) => {
      stats.subscribed++;
      subscriber.next(stats.subscribed);
      return () => stats.unsubscribed++;
    });
  return { stats, source };
}

describe('whileVisible', () => {
  it('abonneert direct als het venster zichtbaar is', () => {
    const { doc } = fakeDocument('visible');
    const { stats, source } = trackedSource();
    const values: number[] = [];
    whileVisible(source, doc).subscribe((v) => values.push(v));
    expect(stats.subscribed).toBe(1);
    expect(values).toEqual([1]);
  });

  it('zegt op als het venster verborgen wordt, zodat een achtergrondtabblad de database niet aanraakt', () => {
    const { doc, set } = fakeDocument('visible');
    const { stats, source } = trackedSource();
    whileVisible(source, doc).subscribe();
    set('hidden');
    expect(stats.unsubscribed).toBe(1);
  });

  it('abonneert opnieuw (verse gegevens) als het venster weer zichtbaar wordt', () => {
    const { doc, set } = fakeDocument('visible');
    const { stats, source } = trackedSource();
    const values: number[] = [];
    whileVisible(source, doc).subscribe((v) => values.push(v));
    set('hidden');
    set('visible');
    expect(stats.subscribed).toBe(2);
    expect(values).toEqual([1, 2]);
  });

  it('start niet zolang het venster verborgen is', () => {
    const { doc } = fakeDocument('hidden');
    const { stats, source } = trackedSource();
    whileVisible(source, doc).subscribe();
    expect(stats.subscribed).toBe(0);
  });
});
