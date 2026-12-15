import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ScanPage } from './scan.page';
import { BarcodeScannerService } from './barcode-scanner.service';
import { ScanFlowService } from './scan-flow.service';

describe('ScanPage (camera)', () => {
  let onCode: ((raw: string) => void) | null;
  let startCalls: number;
  let stopCalls: number;
  let lookupCalls: string[];

  async function setup(opts: { supported: boolean; startError?: Error }) {
    onCode = null;
    startCalls = 0;
    stopCalls = 0;
    lookupCalls = [];
    TestBed.configureTestingModule({
      imports: [ScanPage],
      providers: [
        provideRouter([]),
        {
          provide: BarcodeScannerService,
          useValue: {
            isSupported: async () => opts.supported,
            start: async (_video: HTMLVideoElement, cb: (raw: string) => void) => {
              startCalls++;
              if (opts.startError) throw opts.startError;
              onCode = cb;
            },
            stop: () => stopCalls++,
          },
        },
        {
          provide: ScanFlowService,
          useValue: {
            handleIsbn: async (isbn: string) => {
              lookupCalls.push(isbn);
              return {
                status: 'added',
                isbn13: isbn,
                book: { id: '1', isbn13: isbn, title: 'Gescand boek', authors: [], source: 'beide', addedAt: '', updatedAt: '' },
              };
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(ScanPage);
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('meldt dat scannen niet kan als de browser het niet ondersteunt', async () => {
    const fixture = await setup({ supported: false });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Scannen kan niet in deze browser — voer het ISBN in',
    );
    expect(startCalls).toBe(0);
  });

  it('meldt het als de camera geweigerd wordt', async () => {
    const fixture = await setup({ supported: true, startError: new DOMException('nee', 'NotAllowedError') });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Geen toegang tot de camera');
  });

  it('zoekt een gescande boekcode op, stopt de camera en biedt een volgende scan', async () => {
    const fixture = await setup({ supported: true });
    expect(startCalls).toBe(1);
    onCode!('9789023466796');
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(lookupCalls).toEqual(['9789023466796']);
    expect(stopCalls).toBe(1);
    expect(el.textContent).toContain('Gescand boek');

    const next = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Volgende scan'),
    );
    expect(next).toBeDefined();
    next!.click();
    await fixture.whenStable();
    expect(startCalls).toBe(2);
  });

  it('negeert niet-boekcodes', async () => {
    const fixture = await setup({ supported: true });
    onCode!('8710398527738');
    await fixture.whenStable();
    expect(lookupCalls).toEqual([]);
    expect(stopCalls).toBe(0);
  });

  it('stopt de camera bij het verlaten van de pagina', async () => {
    const fixture = await setup({ supported: true });
    fixture.destroy();
    expect(stopCalls).toBeGreaterThan(0);
  });
});
