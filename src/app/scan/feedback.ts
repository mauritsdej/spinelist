import { ScanOutcome } from './scan-flow.service';

/** Trilfeedback na een scan: kort bij toegevoegd, dubbel bij "staat al in je kast". */
export function vibrateFor(status: ScanOutcome['status']): void {
  if (typeof navigator.vibrate !== 'function') return;
  if (status === 'added') navigator.vibrate(100);
  else if (status === 'duplicate') navigator.vibrate([80, 60, 80]);
}
