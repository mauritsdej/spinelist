import { ScanOutcome } from './scan-flow.service';

const PATTERNS: Record<ScanOutcome['status'], number | number[]> = {
  added: 100,
  duplicate: [80, 60, 80],
  incomplete: 300,
  unavailable: [150, 80, 150, 80, 150],
};

/**
 * Trilfeedback na een scan, zodat je zonder op het scherm te kijken een plank kunt scannen:
 * kort = toegevoegd, dubbel = staat al op je plank, lang = onvolledig opgeslagen, drie keer = mislukt.
 */
export function vibrateFor(status: ScanOutcome['status']): void {
  if (typeof navigator.vibrate !== 'function') return;
  navigator.vibrate(PATTERNS[status]);
}
