import { Component, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Book, BookDraft } from '../books/book';
import { BookRepository, DuplicateIsbnError } from '../books/book-repository.service';
import { normalizeIsbn } from '../isbn/isbn';

const MIN_YEAR = 1450;

interface FormErrors {
  title?: string;
  year?: string;
  isbn?: string;
  save?: string;
}

@Component({
  selector: 'app-book-form-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './book-form.page.html',
  styleUrl: './book-form.page.css',
})
export class BookFormPage {
  private readonly repo = inject(BookRepository);
  private readonly router = inject(Router);

  /** Uit de route `boek/:id/bewerken`; afwezig bij `nieuw`. */
  readonly id = input<string>();

  protected readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true }),
    authors: new FormControl('', { nonNullable: true }),
    publisher: new FormControl('', { nonNullable: true }),
    year: new FormControl('', { nonNullable: true }),
    isbn: new FormControl('', { nonNullable: true }),
  });
  protected readonly errors = signal<FormErrors>({});
  protected readonly existing = signal<Book | undefined>(undefined);

  constructor() {
    effect(() => {
      const id = this.id();
      if (!id) return;
      void this.repo.get(id).then((book) => {
        if (!book) return;
        this.existing.set(book);
        this.form.setValue({
          title: book.title,
          authors: book.authors.join(', '),
          publisher: book.publisher ?? '',
          year: book.publishedYear?.toString() ?? '',
          isbn: book.isbn13 ?? '',
        });
      });
    });
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const v = this.form.getRawValue();
    const errors: FormErrors = {};

    const title = v.title.trim();
    if (!title) errors.title = 'Titel is verplicht';

    let publishedYear: number | undefined;
    if (v.year.trim()) {
      const year = Number(v.year.trim());
      if (!Number.isInteger(year) || year < MIN_YEAR || year > new Date().getFullYear()) {
        errors.year = 'Ongeldig jaar';
      } else {
        publishedYear = year;
      }
    }

    let isbn13: string | undefined;
    if (v.isbn.trim()) {
      isbn13 = normalizeIsbn(v.isbn) ?? undefined;
      if (!isbn13) errors.isbn = 'Geen geldig ISBN';
    }

    this.errors.set(errors);
    if (Object.keys(errors).length > 0) return;

    const authors = v.authors
      .split(',')
      .map((a) => a.trim())
      .filter((a) => a !== '');
    const publisher = v.publisher.trim() || undefined;

    try {
      const existing = this.existing();
      if (existing) {
        const source = existing.source === 'onvolledig' ? 'handmatig' : existing.source;
        await this.repo.update(existing.id, { title, authors, publisher, publishedYear, isbn13, source });
        await this.router.navigateByUrl(`/boek/${existing.id}`);
      } else {
        const draft = Object.fromEntries(
          Object.entries({ title, authors, publisher, publishedYear, isbn13, source: 'handmatig' }).filter(
            ([, value]) => value !== undefined,
          ),
        ) as BookDraft;
        const book = await this.repo.add(draft);
        await this.router.navigateByUrl(`/boek/${book.id}`);
      }
    } catch (error) {
      if (error instanceof DuplicateIsbnError) {
        this.errors.set({ isbn: 'Dit ISBN staat al op je plank' });
        return;
      }
      throw error;
    }
  }
}
