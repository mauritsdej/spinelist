import { EMPTY, Observable, distinctUntilChanged, fromEvent, map, startWith, switchMap } from 'rxjs';

export type VisibilitySource = EventTarget & { readonly visibilityState: DocumentVisibilityState };

/**
 * Volgt `source` alleen zolang het venster zichtbaar is; bij verbergen wordt opgezegd en bij
 * weer zichtbaar worden opnieuw geabonneerd (en dus vers gelezen).
 *
 * Waarom: een vergeten SpineList-tabblad op de achtergrond las na elke wijziging de lijst opnieuw
 * in. Android bevriest zo'n tabblad soms midden in die leesactie, waarna het de tabel vasthoudt
 * en het opslaan in de app eindeloos moest wachten.
 */
export function whileVisible<T>(source: () => Observable<T>, doc: VisibilitySource = document): Observable<T> {
  return fromEvent(doc, 'visibilitychange').pipe(
    startWith(null),
    map(() => doc.visibilityState !== 'hidden'),
    distinctUntilChanged(),
    switchMap((visible) => (visible ? source() : EMPTY)),
  );
}
