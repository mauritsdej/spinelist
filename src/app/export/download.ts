import { Injectable } from '@angular/core';

/** Laat de browser tekst als bestand downloaden (injecteerbaar, zodat tests het kunnen vervangen). */
@Injectable({ providedIn: 'root' })
export class Downloader {
  downloadText(filename: string, content: string, mime: string): void {
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
