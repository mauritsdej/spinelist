import { Injectable } from '@angular/core';

/** Minimale typen voor de BarcodeDetector API (nog niet in lib.dom). */
interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorInstance {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}
interface BarcodeDetectorConstructor {
  new (options: { formats: string[] }): BarcodeDetectorInstance;
  getSupportedFormats(): Promise<string[]>;
}

const SCAN_INTERVAL_MS = 250;

function detectorClass(): BarcodeDetectorConstructor | undefined {
  return (globalThis as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
}

@Injectable({ providedIn: 'root' })
export class BarcodeScannerService {
  private stream: MediaStream | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  async isSupported(): Promise<boolean> {
    const Detector = detectorClass();
    if (!Detector || !navigator.mediaDevices?.getUserMedia) return false;
    try {
      return (await Detector.getSupportedFormats()).includes('ean_13');
    } catch {
      return false;
    }
  }

  /** Start de achtercamera in `video` en roept `onCode` aan voor elke gedetecteerde EAN-13. */
  async start(video: HTMLVideoElement, onCode: (raw: string) => void): Promise<void> {
    this.stop();
    const Detector = detectorClass();
    if (!Detector) throw new Error('BarcodeDetector niet beschikbaar');
    const detector = new Detector({ formats: ['ean_13'] });

    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    video.srcObject = this.stream;
    video.setAttribute('playsinline', '');
    video.muted = true;
    await video.play();

    let busy = false;
    this.timer = setInterval(async () => {
      if (busy || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      busy = true;
      try {
        for (const code of await detector.detect(video)) onCode(code.rawValue);
      } catch {
        // Eén mislukte detectie is geen probleem; de volgende tik probeert opnieuw.
      } finally {
        busy = false;
      }
    }, SCAN_INTERVAL_MS);
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }
}
