import { Component, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Book } from '../books/book';
import { BookRepository } from '../books/book-repository.service';

@Component({
  selector: 'app-book-detail-page',
  imports: [RouterLink],
  templateUrl: './book-detail.page.html',
  styleUrl: './book-detail.page.css',
})
export class BookDetailPage {
  private readonly repo = inject(BookRepository);
  private readonly router = inject(Router);

  /** Uit de route `boek/:id` (component input binding). */
  readonly id = input.required<string>();

  protected readonly book = signal<Book | undefined>(undefined);
  protected readonly loaded = signal(false);
  protected readonly removeError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.id();
      void this.repo.get(id).then((book) => {
        this.book.set(book);
        this.loaded.set(true);
      });
    });
  }

  protected async remove(): Promise<void> {
    const book = this.book();
    if (!book || !confirm('Dit boek verwijderen?')) return;
    this.removeError.set(null);
    try {
      await this.repo.remove(book.id);
    } catch (error) {
      console.error('Verwijderen mislukt', error);
      const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      this.removeError.set(`Verwijderen is mislukt. ${detail}`);
      return;
    }
    await this.router.navigateByUrl('/');
  }
}
