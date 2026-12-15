import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookCard, CardStatus } from './book-card';
import { BarcodeScannerService } from './barcode-scanner.service';
import { ScanFilter } from './scan-filter';
import { ScanFlowService, ScanOutcome } from './scan-flow.service';
import { vibrateFor } from './feedback';
import { BookData } from '../lookup/book-data';
import { normalizeIsbn } from '../isbn/isbn';

interface CardState {
  status: CardStatus;
  isbn13: string;
  data: BookData | null;
  message?: string;
}

/** unsupported: geen BarcodeDetector; denied: camera geweigerd of mislukt. */
type CameraState = 'starting' | 'active' | 'unsupported' | 'denied';

function errorMessage(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

function cardFromOutcome(outcome: ScanOutcome): CardState {
  const book = outcome.book;
  const data = book && book.source !== 'onvolledig' ? book : null;
  return { status: outcome.status, isbn13: outcome.isbn13, data };
}

@Component({
  selector: 'app-scan-page',
  imports: [RouterLink, BookCard],
  templateUrl: './scan.page.html',
  styleUrl: './scan.page.css',
})
export class ScanPage implements AfterViewInit {
  private readonly flow = inject(ScanFlowService);
  private readonly scanner = inject(BarcodeScannerService);
  private readonly filter = new ScanFilter();
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private destroyed = false;
  /** Gescande ISBN's die nog verwerkt moeten worden, één voor één. */
  private readonly queue: string[] = [];
  private draining = false;

  protected readonly isbnInput = signal('');
  protected readonly card = signal<CardState | null>(null);
  protected readonly camera = signal<CameraState>('starting');
  protected readonly addedThisSession = signal(0);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.scanner.stop();
    });
  }

  async ngAfterViewInit(): Promise<void> {
    if (!(await this.scanner.isSupported())) {
      this.camera.set('unsupported');
      return;
    }
    await this.startCamera();
  }

  protected async startCamera(): Promise<void> {
    if (this.destroyed) return;
    this.camera.set('starting');
    try {
      await this.scanner.start(this.video().nativeElement, (raw) => this.onCode(raw));
      if (this.destroyed) {
        // Pagina verlaten terwijl de camera nog opstartte: alsnog uitzetten.
        this.scanner.stop();
        return;
      }
      this.camera.set('active');
    } catch {
      this.scanner.stop();
      this.camera.set('denied');
    }
  }

  private onCode(raw: string): void {
    if (this.camera() !== 'active') return;
    const isbn13 = this.filter.accept(raw, Date.now());
    if (!isbn13) return;
    this.queue.push(isbn13);
    void this.drain();
  }

  private async drain(): Promise<void> {
    if (this.draining) return;
    this.draining = true;
    try {
      let next: string | undefined;
      while ((next = this.queue.shift()) !== undefined && !this.destroyed) {
        await this.process(next);
      }
    } finally {
      this.draining = false;
    }
  }

  protected async submitIsbn(event: Event): Promise<void> {
    event.preventDefault();
    const raw = this.isbnInput().trim();
    if (raw === '') return;
    const isbn13 = normalizeIsbn(raw);
    if (!isbn13) {
      this.card.set({ status: 'invalid', isbn13: raw, data: null });
      return;
    }
    this.isbnInput.set('');
    await this.process(isbn13);
  }

  private async process(isbn13: string): Promise<void> {
    this.card.set({ status: 'loading', isbn13, data: null });
    let outcome: ScanOutcome;
    try {
      outcome = await this.flow.handleIsbn(isbn13);
    } catch (error) {
      console.error('Verwerken van', isbn13, 'mislukt', error);
      this.card.set({ status: 'error', isbn13, data: null, message: errorMessage(error) });
      return;
    }
    vibrateFor(outcome.status);
    if (outcome.status === 'added' || outcome.status === 'incomplete') {
      this.addedThisSession.update((n) => n + 1);
    }
    this.card.set(cardFromOutcome(outcome));
  }
}
