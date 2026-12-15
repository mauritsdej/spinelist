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
import { BookData, LookupResult } from '../lookup/book-data';
import { BookLookupService } from '../lookup/book-lookup.service';
import { normalizeIsbn } from '../isbn/isbn';

interface CardState {
  status: CardStatus;
  isbn13: string;
  data: BookData | null;
}

/** unsupported: geen BarcodeDetector; denied: camera geweigerd/mislukt; paused: gestopt na een scan. */
type CameraState = 'starting' | 'active' | 'paused' | 'unsupported' | 'denied';

function cardFromLookup(isbn13: string, result: LookupResult): CardState {
  switch (result.status) {
    case 'found':
      return { status: 'found', isbn13, data: result.data };
    case 'notFound':
      return { status: 'incomplete', isbn13, data: null };
    case 'unavailable':
      return { status: 'unavailable', isbn13, data: null };
  }
}

@Component({
  selector: 'app-scan-page',
  imports: [RouterLink, BookCard],
  templateUrl: './scan.page.html',
  styleUrl: './scan.page.css',
})
export class ScanPage implements AfterViewInit {
  private readonly lookup = inject(BookLookupService);
  private readonly scanner = inject(BarcodeScannerService);
  private readonly filter = new ScanFilter();
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private destroyed = false;

  protected readonly isbnInput = signal('');
  protected readonly card = signal<CardState | null>(null);
  protected readonly camera = signal<CameraState>('starting');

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
    this.scanner.stop();
    this.camera.set('paused');
    void this.process(isbn13);
  }

  protected async submitIsbn(event: Event): Promise<void> {
    event.preventDefault();
    const raw = this.isbnInput().trim();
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
    const result = await this.lookup.lookup(isbn13);
    this.card.set(cardFromLookup(isbn13, result));
  }
}
