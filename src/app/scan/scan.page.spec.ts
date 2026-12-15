import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ScanPage } from './scan.page';
import { BookLookupService } from '../lookup/book-lookup.service';
import { LookupResult } from '../lookup/book-data';
import { BarcodeScannerService } from './barcode-scanner.service';

describe('ScanPage (handmatige invoer)', () => {
  let lookupCalls: string[];
  let result: LookupResult;

  async function setup() {
    lookupCalls = [];
    TestBed.configureTestingModule({
      imports: [ScanPage],
      providers: [
        provideRouter([]),
        {
          provide: BarcodeScannerService,
          useValue: { isSupported: async () => false, start: async () => {}, stop: () => {} },
        },
        {
          provide: BookLookupService,
          useValue: {
            lookup: async (isbn: string) => {
              lookupCalls.push(isbn);
              return result;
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

  it('meldt een ongeldig ISBN zonder op te zoeken', async () => {
    const fixture = await setup();
    const el = await submit(fixture, '123');
    expect(el.textContent).toContain('Geen geldig ISBN');
    expect(lookupCalls).toEqual([]);
  });

  it('zoekt een geldig ISBN op en toont het boek', async () => {
    result = { status: 'found', data: { title: 'De avonden', authors: ['Gerard Reve'] }, source: 'beide' };
    const fixture = await setup();
    const el = await submit(fixture, '978-90-234-6679-6');
    expect(lookupCalls).toEqual(['9789023466796']);
    expect(el.textContent).toContain('De avonden');
  });

  it('toont "Geen verbinding" als opzoeken niet lukt', async () => {
    result = { status: 'unavailable' };
    const fixture = await setup();
    const el = await submit(fixture, '9789023466796');
    expect(el.textContent).toContain('Geen verbinding');
  });
});
