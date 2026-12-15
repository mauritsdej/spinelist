import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookRepository } from '../books/book-repository.service';
import { filterBooks } from '../books/book-search';

@Component({
  selector: 'app-list-page',
  imports: [RouterLink],
  templateUrl: './list.page.html',
  styleUrl: './list.page.css',
})
export class ListPage {
  private readonly repo = inject(BookRepository);

  protected readonly query = signal('');
  protected readonly count = computed(() => this.repo.books().length);
  protected readonly visible = computed(() => filterBooks(this.repo.books(), this.query()));
}
