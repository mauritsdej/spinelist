import { isBookEan } from '../isbn/isbn';

/**
 * Filtert ruwe barcodes uit de camera: alleen boek-EAN's tellen, en dezelfde
 * code wordt genegeerd zolang hij binnen `windowMs` opnieuw gezien wordt
 * (de camera ziet een boek dat in beeld blijft vele keren per seconde).
 */
export class ScanFilter {
  private lastCode: string | null = null;
  private lastSeenAt = 0;

  constructor(private readonly windowMs = 3000) {}

  accept(raw: string, now: number): string | null {
    if (!isBookEan(raw)) return null;
    const repeat = raw === this.lastCode && now - this.lastSeenAt < this.windowMs;
    this.lastCode = raw;
    this.lastSeenAt = now;
    return repeat ? null : raw;
  }
}
