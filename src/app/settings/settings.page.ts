import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookRepository } from '../books/book-repository.service';
import { BackupError, createBackup, parseBackup } from '../export/backup';
import { booksToCsv } from '../export/csv';
import { Downloader } from '../export/download';

function today(): string {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

@Component({
  selector: 'app-settings-page',
  imports: [RouterLink],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.css',
})
export class SettingsPage {
  private readonly repo = inject(BookRepository);
  private readonly downloader = inject(Downloader);

  protected readonly importMessage = signal<{ text: string; error: boolean } | null>(null);
  /** null = onbekend (browser zegt niets). */
  protected readonly persisted = signal<boolean | null>(null);

  constructor() {
    void navigator.storage
      ?.persisted?.()
      .then((value) => this.persisted.set(value))
      .catch(() => undefined);
  }

  protected exportCsv(): void {
    this.downloader.downloadText(`spinelist-${today()}.csv`, booksToCsv(this.repo.books()), 'text/csv;charset=utf-8');
  }

  protected exportBackup(): void {
    const backup = createBackup(this.repo.books(), new Date());
    this.downloader.downloadText(`spinelist-backup-${today()}.json`, JSON.stringify(backup, null, 2), 'application/json');
  }

  protected async importBackup(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      const { added, skipped } = await this.repo.importBooks(backup.books);
      this.importMessage.set({ text: `${added} toegevoegd, ${skipped} overgeslagen`, error: false });
    } catch (error) {
      if (!(error instanceof BackupError)) throw error;
      this.importMessage.set({ text: error.message, error: true });
    } finally {
      input.value = '';
    }
  }
}
