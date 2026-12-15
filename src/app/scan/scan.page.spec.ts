import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ScanPage } from './scan.page';
import { BarcodeScannerService } from './barcode-scanner.service';
import { ScanFlowService, ScanOutcome } from './scan-flow.service';

describe('ScanPage (handmatige invoer)', () => {
  beforeEach(() => (failWith = null));
  let handled: string[];
  let outcome: ScanOutcome;
  let failWith: Error | null;

  afterEach(() => vi.restoreAllMocks());

  async function setup() {
    handled = [];
    TestBed.configureTestingModule({
      imports: [ScanPage],
      providers: [
        provideRouter([]),
        {
          provide: BarcodeScannerService,
          useValue: { isSupported: async () => false, start: async () => {}, stop: () => {} },
        },
        {
          provide: ScanFlowService,
          useValue: {
            handleIsbn: async (isbn: string) => {
              handled.push(isbn);
              if (failWith) throw failWith;
              return outcome;
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(ScanPage);
    await fixture.whenStable();
    return fixture;
  }

  async function submit(fixture: Awaited<ReturnType<typeof setup>>, value: string) {
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input[name="isbn"]') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    return el;
  }

  it('meldt een ongeldig ISBN zonder te verwerken', async () => {
    const fixture = await setup();
    const el = await submit(fixture, '123');
    expect(el.textContent).toContain('Geen geldig ISBN');
    expect(handled).toEqual([]);
  });

  it('negeert een lege invoer, zoals bij dubbel tikken (review #3)', async () => {
    const fixture = await setup();
    const el = await submit(fixture, '  ');
    expect(el.textContent).not.toContain('Geen geldig ISBN');
    expect(el.querySelector('app-book-card')).toBeNull();
    expect(handled).toEqual([]);
  });

  it('verwerkt een geldig ISBN en toont "Toegevoegd" met het boek', async () => {
    outcome = {
      status: 'added',
      isbn13: '9789023466796',
      book: {
        id: '1',
        isbn13: '9789023466796',
        title: 'De avonden',
        authors: ['Gerard Reve'],
        source: 'beide',
        addedAt: '',
        updatedAt: '',
      },
    };
    const fixture = await setup();
    const el = await submit(fixture, '978-90-234-6679-6');
    expect(handled).toEqual(['9789023466796']);
    expect(el.textContent).toContain('Toegevoegd');
    expect(el.textContent).toContain('De avonden');
  });

  it('toont "Staat al op je plank" bij een dubbel boek', async () => {
    outcome = { status: 'duplicate', isbn13: '9789023466796' };
    const fixture = await setup();
    expect((await submit(fixture, '9789023466796')).textContent).toContain('Staat al op je plank');
  });

  it('toont "Niet gevonden — later aanvullen" bij een onvolledig boek', async () => {
    outcome = { status: 'incomplete', isbn13: '9789023466796' };
    const fixture = await setup();
    expect((await submit(fixture, '9789023466796')).textContent).toContain(
      'Niet gevonden — later aanvullen',
    );
  });

  it('blijft niet op "Opzoeken…" hangen als verwerken een fout geeft, maar toont de fout', async () => {
    failWith = new Error('Internal error opening backing store');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fixture = await setup();
    const el = await submit(fixture, '9789023466796');
    expect(el.textContent).not.toContain('Opzoeken…');
    expect(el.textContent).toContain('Er ging iets mis');
    expect(el.textContent).toContain('Internal error opening backing store');
  });

  it('toont "Geen verbinding" als opzoeken niet lukt', async () => {
    outcome = { status: 'unavailable', isbn13: '9789023466796' };
    const fixture = await setup();
    expect((await submit(fixture, '9789023466796')).textContent).toContain('Geen verbinding');
  });
});
