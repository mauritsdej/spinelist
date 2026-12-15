import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ScanPage } from './scan.page';
import { BarcodeScannerService } from './barcode-scanner.service';
import { ScanFlowService } from './scan-flow.service';

const A = '9789023466796';
const B = '9780306406157';

describe('ScanPage (camera, doorlopend)', () => {
  let onCode: ((raw: string) => void) | null;
  let startCalls: number;

  /** Een stabiele cameralezing: de detector ziet een boek in beeld meerdere keren. */
  function read(code: string): void {
    onCode!(code);
    onCode!(code);
  }
  let stopCalls: number;
  let handled: string[];
  let active: number;
  let maxActive: number;
  let gate: Promise<void>;

  async function setup(opts: { supported: boolean; startError?: Error; startGate?: Promise<void> }) {
    onCode = null;
    startCalls = 0;
    stopCalls = 0;
    handled = [];
    active = 0;
    maxActive = 0;
    gate = Promise.resolve();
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
              if (opts.startGate) await opts.startGate;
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
              active++;
              maxActive = Math.max(maxActive, active);
              handled.push(isbn);
              await gate;
              active--;
              return {
                status: 'added',
                isbn13: isbn,
                book: { id: isbn, isbn13: isbn, title: `Boek ${isbn}`, authors: [], source: 'beide', addedAt: '', updatedAt: '' },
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

  async function settle(fixture: Awaited<ReturnType<typeof setup>>) {
    for (let i = 0; i < 5; i++) {
      await fixture.whenStable();
      await new Promise((r) => setTimeout(r, 0));
    }
    fixture.detectChanges();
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

  it('houdt de camera aan en toont het laatst gescande boek met een sessieteller', async () => {
    const fixture = await setup({ supported: true });
    read(A);
    await settle(fixture);
    read(B);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    expect(handled).toEqual([A, B]);
    expect(stopCalls).toBe(0);
    expect(el.textContent).toContain(`Boek ${B}`);
    expect(el.textContent).toContain('Deze sessie: 2 toegevoegd');
    expect(el.textContent).not.toContain('Volgende scan');
  });

  it('verwerkt codes één voor één', async () => {
    const fixture = await setup({ supported: true });
    let release!: () => void;
    gate = new Promise<void>((r) => (release = r));
    read(A);
    read(B);
    await settle(fixture);
    expect(handled).toEqual([A]);
    release();
    await settle(fixture);
    expect(handled).toEqual([A, B]);
    expect(maxActive).toBe(1);
  });

  it('negeert niet-boekcodes en herhalingen van dezelfde code', async () => {
    const fixture = await setup({ supported: true });
    onCode!('8710398527738');
    read(A);
    read(A);
    await settle(fixture);
    expect(handled).toEqual([A]);
  });

  it('een eenmalig misgelezen code wordt niet verwerkt, de echte wel', async () => {
    const fixture = await setup({ supported: true });
    onCode!('9789040120138');
    read('9789041420138');
    await settle(fixture);
    expect(handled).toEqual(['9789041420138']);
  });

  it('stopt de camera bij het verlaten van de pagina', async () => {
    const fixture = await setup({ supported: true });
    fixture.destroy();
    expect(stopCalls).toBeGreaterThan(0);
  });

  it('stopt de camera als de pagina verlaten wordt terwijl hij nog opstart (review #2)', async () => {
    let release!: () => void;
    const fixture = await setup({ supported: true, startGate: new Promise<void>((r) => (release = r)) });
    expect(startCalls).toBe(1);
    fixture.destroy();
    const stopsAtDestroy = stopCalls;
    release();
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    expect(stopCalls).toBeGreaterThan(stopsAtDestroy);
  });
});
