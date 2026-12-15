import { isBookEan } from '../isbn/isbn';

/**
 * Filtert ruwe barcodes uit de camera: alleen boek-EAN's tellen, en een code
 * wordt genegeerd zolang hij binnen `windowMs` opnieuw gezien wordt (de camera
 * ziet een boek dat in beeld blijft vele keren per seconde). Dit geldt per code,
 * zodat twee boeken die tegelijk in beeld zijn elk maar één keer tellen.
 */
export class ScanFilter {
  private readonly lastSeen = new Map<string, number>();

  constructor(private readonly windowMs = 3000) {}

  accept(raw: string, now: number): string | null {
    if (!isBookEan(raw)) return null;
    this.prune(now);
    const previous = this.lastSeen.get(raw);
    this.lastSeen.set(raw, now);
    return previous !== undefined && now - previous < this.windowMs ? null : raw;
  }

  private prune(now: number): void {
    for (const [code, seenAt] of this.lastSeen) {
      if (now - seenAt >= this.windowMs) this.lastSeen.delete(code);
    }
  }
}
