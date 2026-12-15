import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home.page';

describe('HomePage', () => {
  it('toont de titel en een knop naar het scannen', async () => {
    TestBed.configureTestingModule({ imports: [HomePage], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Millshelf');
    const link = el.querySelector('a');
    expect(link?.textContent).toContain('Scannen');
    expect(link?.getAttribute('href')).toContain('scan');
  });
});
