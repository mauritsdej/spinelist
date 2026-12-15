import { TestBed } from '@angular/core/testing';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { UpdateBanner } from './update-banner';

describe('UpdateBanner', () => {
  let events: Subject<VersionEvent>;

  function setup(isEnabled: boolean) {
    events = new Subject<VersionEvent>();
    TestBed.configureTestingModule({
      imports: [UpdateBanner],
      providers: [{ provide: SwUpdate, useValue: { isEnabled, versionUpdates: events } }],
    });
    const fixture = TestBed.createComponent(UpdateBanner);
    fixture.detectChanges();
    return fixture;
  }

  it('toont niets zolang er geen nieuwe versie is', () => {
    const fixture = setup(true);
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });

  it('toont de melding als een nieuwe versie klaarstaat', () => {
    const fixture = setup(true);
    events.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'a' },
      latestVersion: { hash: 'b' },
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Nieuwe versie beschikbaar — vernieuwen',
    );
  });

  it('negeert andere versie-events', () => {
    const fixture = setup(true);
    events.next({ type: 'VERSION_DETECTED', version: { hash: 'b' } });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });

  it('doet niets als de service worker uit staat', () => {
    const fixture = setup(false);
    events.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'a' },
      latestVersion: { hash: 'b' },
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });
});
