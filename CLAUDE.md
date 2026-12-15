# SpineList (Boekenscanner)

PWA die ISBN-barcodes van boeken scant en een lijst van mijn boekenkast bijhoudt.
Ontwerp: `docs/superpowers/specs/2026-12-15-boekenscanner-design.md`

## Stack
- Angular (nieuwste versie, standalone components, signals), TypeScript strict
- @angular/pwa, Dexie.js (IndexedDB)
- Barcode: BarcodeDetector API (Android Chrome). Niet beschikbaar in Chrome op Windows: daar alleen handmatige ISBN-invoer. ZXing-fallback later voor iOS
- Boekdata: Open Library én Google Books parallel bevragen en samenvoegen (Open Library dekt Nederlandse titels slecht)
- Tests: de standaard testrunner van de Angular CLI

## Uitgangspunten
- Mobile-first, eerst Android Chrome; UI in het Nederlands
- Geen backend; alles lokaal opgeslagen. Postgres/sync bewust buiten de MVP
- Kleine, werkende stappen; na elke stap kan ik testen op mijn telefoon
- Schrijf tests voor ISBN-validatie en het opzoeken van boekdata (API-calls gemockt)
- Data mag niet stilletjes verloren gaan: vraag `navigator.storage.persist()` aan en bied een JSON-back-up met import

## Hosting en testen op de telefoon
- Camera en service worker werken alleen in een secure context (HTTPS of `localhost`)
- Echte app: GitHub Pages (HTTPS), automatisch gedeployed via GitHub Actions bij push naar `main`. Een stap is af als hij daar op de telefoon werkt
- Google Books API-sleutel: GitHub-secret `GOOGLE_BOOKS_API_KEY`, bij de deploy-build ingevoegd met `--define`. Staat dus in de gepubliceerde JS; beperkt in Google Cloud tot de Books API en `https://mauritsdej.github.io/*` + `http://localhost:4200/*`. Nooit in git of chat. Lokaal draait de app zonder sleutel
- Ontwikkelen: `ng serve`; op de telefoon via USB, `chrome://inspect` → Port forwarding `4200 → localhost:4200`
- `localhost` en de gehoste versie hebben gescheiden opslag; testen raakt de echte lijst niet
- Service worker draait niet onder `ng serve`; PWA/offline testen op de gehoste versie

## MVP
0. Leeg project, deploy naar GitHub Pages, PWA installeerbaar en update-melding werkt
1. ISBN handmatig invoeren → valideren → boekinfo opzoeken en tonen
2. Camera-scan (EAN-13 978/979) naar dezelfde opzoekflow
3. Opslaan, lijst en zoeken op titel/auteur, verwijderen
4. Doorlopend scannen, dubbelen-check
5. Handmatig toevoegen/aanvullen, CSV-export, JSON-back-up exporteren en importeren

## Later
- Synchronisatie/back-up via Postgres (vereist eigen API, hosting en login)
- iOS-ondersteuning (ZXing)
