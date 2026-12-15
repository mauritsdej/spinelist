import { isBookEan } from '../isbn/isbn';

export interface ScanFilterOptions {
  /** Zo lang wordt een getelde code genegeerd zolang hij in beeld blijft. */
  windowMs?: number;
  /** Zo vaak moet dezelfde code gelezen zijn voordat hij telt. */
  confirmations?: number;
  /** Binnen deze tijd moet de volgende identieke lezing komen om mee te tellen. */
  confirmWindowMs?: number;
}

/**
 * Filtert ruwe barcodes uit de camera:
 * - alleen boek-EAN's tellen;
 * - een code telt pas als hij `confirmations` keer kort na elkaar gelezen is. Een
 *   misleesactie kan toevallig een geldig controlecijfer hebben (bijv. 9789040120138
 *   in plaats van 9789041420138), maar herhaalt zich vrijwel nooit precies;
 * - een getelde code wordt genegeerd zolang hij binnen `windowMs` opnieuw gezien
 *   wordt (de camera ziet een boek dat in beeld blijft vele keren per seconde). Dit
 *   geldt per code, zodat twee boeken die tegelijk in beeld zijn elk maar één keer tellen.
 */
export class ScanFilter {
  private readonly windowMs: number;
  private readonly confirmations: number;
  private readonly confirmWindowMs: number;
  /** Getelde codes en wanneer ze voor het laatst gezien zijn. */
  private readonly lastSeen = new Map<string, number>();
  /** Nog niet bevestigde codes. */
  private readonly candidates = new Map<string, { count: number; seenAt: number }>();

  constructor(options: ScanFilterOptions = {}) {
    this.windowMs = options.windowMs ?? 3000;
    this.confirmations = options.confirmations ?? 2;
    this.confirmWindowMs = options.confirmWindowMs ?? 1000;
  }

  accept(raw: string, now: number): string | null {
    if (!isBookEan(raw)) return null;
    this.prune(now);
    if (this.lastSeen.has(raw)) {
      this.lastSeen.set(raw, now);
      return null;
    }
    const count = (this.candidates.get(raw)?.count ?? 0) + 1;
    if (count < this.confirmations) {
      this.candidates.set(raw, { count, seenAt: now });
      return null;
    }
    this.candidates.delete(raw);
    this.lastSeen.set(raw, now);
    return raw;
  }

  private prune(now: number): void {
    for (const [code, seenAt] of this.lastSeen) {
      if (now - seenAt >= this.windowMs) this.lastSeen.delete(code);
    }
    for (const [code, { seenAt }] of this.candidates) {
      if (now - seenAt >= this.confirmWindowMs) this.candidates.delete(code);
    }
  }
}
