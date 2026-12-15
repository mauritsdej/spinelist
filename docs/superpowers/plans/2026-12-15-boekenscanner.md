# SpineList (Boekenscanner) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Een Android-PWA die ISBN-barcodes van boeken scant, de boekdata opzoekt en een lokaal opgeslagen, doorzoekbare en exporteerbare lijst van de boekenkast bijhoudt.

**Architecture:** Angular standalone-app zonder backend, gehost op GitHub Pages. Pure functies (ISBN, samenvoegen van boekdata, zoeken, CSV/back-up) staan los van Angular en hebben unit tests; services verbinden ze met HttpClient, Dexie (IndexedDB) en de camera. Elke mijlpaal (0–5) eindigt met een deploy en een test op de telefoon.

**Tech Stack:** Angular (nieuwste, standalone, signals, strict), @angular/pwa, Dexie.js, BarcodeDetector API, Open Library + Google Books, standaard testrunner van de Angular CLI, `fake-indexeddb` voor repository-tests, GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-15-boekenscanner-design.md` (lees die naast dit plan) en `CLAUDE.md`.

## Global Constraints

- UI-teksten in het Nederlands. Vaste teksten: `Toegevoegd`, `Staat al in je kast`, `Niet gevonden — later aanvullen`, `Geen verbinding`, `{n} boeken`, `Nieuwe versie beschikbaar — vernieuwen`.
- Geen backend, geen accounts, geen eigen API. Alle boekdata in IndexedDB (Dexie-database `spinelist`).
- Alleen EAN-13 met prefix `978`/`979` en geldige checksum telt als scan. Opslag en dubbelen-check altijd op ISBN-13.
- Opzoeken: Google Books en Open Library parallel, time-out 8000 ms per bron, Google Books zonder API-sleutel, per veld eerste niet-lege waarde (Google Books eerst). Omslag-URL's altijd `https://`.
- Dezelfde ISBN binnen 3000 ms opnieuw gescand wordt genegeerd.
- Routing met `withHashLocation()` *(eigen keuze: geen 404-truc nodig op GitHub Pages)*.
- Tests draaien met `npx ng test --watch=false`; HTTP altijd gemockt (`HttpTestingController`), IndexedDB via `import 'fake-indexeddb/auto'`.
- Een mijlpaal is pas af als hij op de gehoste versie op de telefoon werkt.

## Review Focus

1. **Dezelfde ISBN twee keer tegelijk verwerkt** (dubbel tikken op "Opzoeken", of scan terwijl het opzoeken nog loopt) → één boek in de lijst, de tweede meldt `Staat al in je kast`. Test in Task 7.
2. **Camera leest een niet-boekbarcode** (EAN-5 prijscode, `871…`-winkelcode, beschadigde code) → genegeerd, geen kaartje. Test in Task 5.
3. **Back-upbestand is geen geldige JSON of heeft een onbekende versie** → duidelijke foutmelding, niets geïmporteerd. Test in Task 10.
4. **Titel of auteur bevat `;`, `"` of een regeleinde** → CSV blijft correct te openen in Excel. Test in Task 10.
5. **Zoeken met andere hoofdletters of zonder accenten** (`hermans`, `Brontë` als `bronte`) → vindt het boek. Test in Task 6.

---

## Mijlpaal 0 — Project en hosting

### Task 1: Angular-project, PWA, deploy naar GitHub Pages, update-melding

**Files:**
- Create (via CLI): Angular-project in de root (`package.json`, `angular.json`, `src/…`)
- Create: `.github/workflows/deploy.yml`
- Create: `src/app/update/update-banner.ts`
- Create: `src/app/home/home.page.ts` (tijdelijk startscherm, vervangen in Task 7)
- Modify: `src/app/app.config.ts`, `src/app/app.routes.ts`, `src/app/app.ts`

**Interfaces:**
- Produces: routes `''` → startscherm, `'scan'` → scanpagina (vanaf Task 4). `UpdateBanner` component (`<app-update-banner />`) in de app-shell.

- [ ] **Step 1: Project aanmaken in de bestaande map**

Run: `npx @angular/cli@latest new spinelist --directory . --routing --style=css --ssr=false`
Expected: project aangemaakt, git-repo geïnitialiseerd, `CLAUDE.md` en `docs/` ongemoeid.

- [ ] **Step 2: PWA en Dexie toevoegen**

Run: `npx ng add @angular/pwa --skip-confirmation` en `npm install dexie` en `npm install -D fake-indexeddb`
Expected: `ngsw-config.json` en `public/manifest.webmanifest` bestaan. Zet in het manifest `name` en `short_name` op `SpineList`, `lang` op `nl`.

- [ ] **Step 3: Hash-routing en tijdelijk startscherm**

`provideRouter(routes, withHashLocation())` in `app.config.ts`; `HomePage` toont de titel "SpineList" en een knop "Scannen" naar `#/scan`.

- [ ] **Step 4: `UpdateBanner`**

Luistert op `SwUpdate.versionUpdates` naar `VERSION_READY`, toont dan `Nieuwe versie beschikbaar — vernieuwen`; klik → `document.location.reload()`. Doet niets als `SwUpdate.isEnabled` false is (dev).

- [ ] **Step 5: Deploy-workflow**

`.github/workflows/deploy.yml`: trigger op push naar `main` en handmatig; jobs: checkout, setup-node (LTS) met npm-cache, `npm ci`, `npx ng test --watch=false`, `npx ng build --base-href "/${{ github.event.repository.name }}/"`, `actions/upload-pages-artifact` met pad `dist/spinelist/browser`, `actions/deploy-pages`. Permissions: `pages: write`, `id-token: write`.

- [ ] **Step 6: Lokaal verifiëren**

Run: `npx ng test --watch=false` en `npx ng build`
Expected: tests PASS, build zonder fouten.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "Project, PWA, hash-routing, update-melding en Pages-deploy"
```

- [ ] **Step 8: Eigenaar — GitHub koppelen (handwerk, niet door de agent)**

De eigenaar maakt een GitHub-repository `spinelist` aan, zet bij Settings → Pages de bron op "GitHub Actions", voegt de remote toe en pusht `main`. De agent geeft de commando's, pusht niet zelf zonder toestemming.

- [ ] **Step 9: Test op de telefoon**

Expected: `https://<gebruiker>.github.io/spinelist/` opent, is te installeren, werkt na installatie offline. Een tweede push toont de update-melding. USB-route: `ng serve` + `chrome://inspect` port forwarding `4200 → localhost:4200` opent de app op de telefoon.

---

## Mijlpaal 1 — ISBN invoeren en boek opzoeken

### Task 2: ISBN-validatie en -conversie

**Files:**
- Create: `src/app/isbn/isbn.ts`
- Test: `src/app/isbn/isbn.spec.ts`

**Interfaces:**
- Produces:
  - `normalizeIsbn(input: string): string | null` — accepteert ISBN-10/13 met streepjes/spaties, `x`/`X` als ISBN-10-controlecijfer; geeft geldige ISBN-13 of `null`.
  - `isBookEan(raw: string): boolean` — precies 13 cijfers, prefix `978`/`979`, geldige checksum.
  - Weergave toont de ruwe ISBN-13; geen opmaakfunctie (YAGNI).

- [ ] **Step 1: Write the failing tests**

```ts
describe('normalizeIsbn', () => {
  it('accepteert geldige ISBN-13', () => expect(normalizeIsbn('9789023466796')).toBe('9789023466796'));
  it('negeert streepjes en spaties', () => expect(normalizeIsbn('978-90-234-6679-6')).toBe('9789023466796'));
  it('zet ISBN-10 om naar ISBN-13', () => expect(normalizeIsbn('0-306-40615-2')).toBe('9780306406157'));
  it('accepteert X als controlecijfer', () => expect(normalizeIsbn('080442957X')).toBe('9780804429573'));
  it('weigert foute checksum', () => expect(normalizeIsbn('9789023466797')).toBeNull());
  it('weigert onzin', () => expect(normalizeIsbn('abc')).toBeNull());
  it('weigert lege invoer', () => expect(normalizeIsbn('  ')).toBeNull());
});
describe('isBookEan', () => {
  it('accepteert 979-prefix', () => expect(isBookEan('9791032305690')).toBe(true));
  it('weigert niet-boek-EAN', () => expect(isBookEan('8710398527738')).toBe(false));
  it('weigert EAN-5 add-on', () => expect(isBookEan('52499')).toBe(false));
  it('weigert ISBN-10-vorm', () => expect(isBookEan('0306406152')).toBe(false));
});
```

Controleer elke testwaarde vóór gebruik met een onafhankelijke checksumberekening; vervang een waarde die niet klopt door een andere geldige ISBN.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx ng test --watch=false`
Expected: FAIL, `normalizeIsbn` bestaat niet.

- [ ] **Step 3: Implement `normalizeIsbn` en `isBookEan` in `isbn.ts`**

ISBN-13-checksum: gewichten 1,3 afwisselend, som mod 10 = 0. ISBN-10: gewichten 10..1, som mod 11 = 0. Omzetting: `978` + eerste 9 cijfers + nieuw ISBN-13-controlecijfer.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx ng test --watch=false` — Expected: PASS

- [ ] **Step 5: Commit** — `git commit -m "ISBN-validatie en -conversie"` (met `isbn.ts`, `isbn.spec.ts`)

### Task 3: Boekdata opzoeken en samenvoegen

**Files:**
- Create: `src/app/lookup/book-data.ts` (types, mappers, merge — puur)
- Create: `src/app/lookup/book-lookup.service.ts`
- Test: `src/app/lookup/book-data.spec.ts`, `src/app/lookup/book-lookup.service.spec.ts`
- Modify: `src/app/app.config.ts` (`provideHttpClient()`)

**Interfaces:**
- Consumes: ISBN-13 strings uit Task 2.
- Produces:
  ```ts
  export interface BookData { title: string; subtitle?: string; authors: string[]; publisher?: string; publishedYear?: number; coverUrl?: string; }
  export type LookupSource = 'googlebooks' | 'openlibrary' | 'beide';
  export type LookupResult =
    | { status: 'found'; data: BookData; source: LookupSource }
    | { status: 'notFound' }
    | { status: 'unavailable' };
  export function mapGoogleBooks(json: unknown): BookData | null;
  export function mapOpenLibrary(json: unknown, isbn13: string): BookData | null;
  export function mergeBookData(google: BookData | null, openLibrary: BookData | null): { data: BookData; source: LookupSource } | null;
  // BookLookupService
  lookup(isbn13: string): Promise<LookupResult>;
  ```
- Endpoints: `https://www.googleapis.com/books/v1/volumes?q=isbn:{isbn13}` (gebruik `items[0].volumeInfo`: `title`, `subtitle`, `authors`, `publisher`, `publishedDate`, `imageLinks.thumbnail`) en `https://openlibrary.org/api/books?bibkeys=ISBN:{isbn13}&format=json&jscmd=data` (sleutel `ISBN:{isbn13}`: `title`, `subtitle`, `authors[].name`, `publishers[].name`, `publish_date`, `cover.medium`).

- [ ] **Step 1: Write the failing tests for de pure functies**

```ts
it('mapGoogleBooks leest het eerste item', () => {
  const d = mapGoogleBooks({ totalItems: 1, items: [{ volumeInfo: { title: 'De avonden', authors: ['Gerard Reve'], publishedDate: '1947-10-01', imageLinks: { thumbnail: 'http://books.google.com/x.jpg' } } }] });
  expect(d).toEqual({ title: 'De avonden', authors: ['Gerard Reve'], publishedYear: 1947, coverUrl: 'https://books.google.com/x.jpg' });
});
it('mapGoogleBooks geeft null zonder items of zonder titel', () => {
  expect(mapGoogleBooks({ totalItems: 0 })).toBeNull();
  expect(mapGoogleBooks({ items: [{ volumeInfo: { authors: ['X'] } }] })).toBeNull();
});
it('mapOpenLibrary haalt jaar uit vrije datum', () => {
  const d = mapOpenLibrary({ 'ISBN:9789023466796': { title: 'T', authors: [{ name: 'A' }], publishers: [{ name: 'P' }], publish_date: 'May 2019', cover: { medium: 'https://covers.openlibrary.org/b/id/1-M.jpg' } } }, '9789023466796');
  expect(d).toEqual({ title: 'T', authors: ['A'], publisher: 'P', publishedYear: 2019, coverUrl: 'https://covers.openlibrary.org/b/id/1-M.jpg' });
});
it('mapOpenLibrary geeft null bij leeg object', () => expect(mapOpenLibrary({}, '9789023466796')).toBeNull());
it('mergeBookData: Google wint per veld, Open Library vult aan', () => {
  const r = mergeBookData({ title: 'G', authors: [] }, { title: 'O', authors: ['A'], publisher: 'P' });
  expect(r).toEqual({ data: { title: 'G', authors: ['A'], publisher: 'P' }, source: 'beide' });
});
it('mergeBookData met één bron', () => expect(mergeBookData(null, { title: 'O', authors: [] })?.source).toBe('openlibrary'));
it('mergeBookData met geen bron', () => expect(mergeBookData(null, null)).toBeNull());
```

- [ ] **Step 2: Run tests to verify they fail** — `npx ng test --watch=false`, Expected: FAIL

- [ ] **Step 3: Implement de mappers en `mergeBookData` in `book-data.ts`**

Lege strings en lege arrays tellen als "leeg". Jaar: eerste `\d{4}` in de datumstring. `http://` → `https://` voor omslagen. Weggelaten velden zijn afwezig, niet `undefined` (zodat `toEqual` klopt).

- [ ] **Step 4: Write the failing service tests (`HttpTestingController`)**

- `lookup` stuurt beide requests tegelijk; beide antwoorden → `status: 'found'`, `source: 'beide'`.
- Google geeft HTTP 500, Open Library geeft data → `found`, `source: 'openlibrary'`.
- Beide geven leeg resultaat → `notFound`.
- Beide geven een netwerkfout (`req.error(new ProgressEvent('error'))`) → `unavailable`.
- Eén netwerkfout, andere leeg → `notFound` (volgens spec: de andere bron telt).

- [ ] **Step 5: Implement `BookLookupService.lookup`**

`firstValueFrom(http.get(url).pipe(timeout(8000)))` per bron in `Promise.allSettled`; een rejected bron telt als "mislukt", een geslaagde bron met `null` als "leeg". Alleen als beide mislukt zijn: `unavailable`.

- [ ] **Step 6: Run tests to verify they pass** — Expected: PASS

- [ ] **Step 7: Commit** — `git commit -m "Boekdata opzoeken bij Google Books en Open Library"`

### Task 4: Scanpagina met handmatige ISBN-invoer en boekkaartje

**Files:**
- Create: `src/app/scan/scan.page.ts` (+ template/css)
- Create: `src/app/scan/book-card.ts` (presentational: `book: BookData | null`, `status` input)
- Modify: `src/app/app.routes.ts` (`'scan'`)

**Interfaces:**
- Consumes: `normalizeIsbn` (Task 2), `BookLookupService.lookup` (Task 3).
- Produces: `BookCard` met inputs `data: BookData | null`, `isbn13: string`, `status: CardStatus` waar `type CardStatus = 'loading' | 'found' | 'added' | 'duplicate' | 'incomplete' | 'unavailable' | 'invalid'`. Teksten: `added` → `Toegevoegd`, `duplicate` → `Staat al in je kast`, `incomplete` → `Niet gevonden — later aanvullen`, `unavailable` → `Geen verbinding`, `invalid` → `Geen geldig ISBN`.

- [ ] **Step 1: Bouw de scanpagina**: invoerveld "ISBN invoeren" (inputmode `numeric`, Enter of knop "Opzoeken") → `normalizeIsbn` → `invalid` of `lookup` → kaartje met omslag, titel, auteurs. In deze mijlpaal nog niets opslaan; `found` toont alleen de data.
- [ ] **Step 2: Verifieer** — `npx ng test --watch=false` PASS; `ng serve`, invoer `9789023466796` toont een kaartje.
- [ ] **Step 3: Commit en push** — `git commit -m "Scanpagina met handmatige ISBN-invoer"`; na push werkt het op de gehoste versie op de telefoon, ook met een paar Nederlandse boeken uit de eigen kast.

---

## Mijlpaal 2 — Camera-scan

### Task 5: Barcode-scanner en scanfilter

**Files:**
- Create: `src/app/scan/barcode-scanner.service.ts`
- Create: `src/app/scan/scan-filter.ts`
- Test: `src/app/scan/scan-filter.spec.ts`
- Modify: `src/app/scan/scan.page.ts`

**Interfaces:**
- Consumes: `isBookEan` (Task 2).
- Produces:
  - `class ScanFilter { constructor(windowMs = 3000); accept(raw: string, now: number): string | null }` — geeft ISBN-13 terug als `raw` een boek-EAN is en niet dezelfde code als de vorige geaccepteerde binnen `windowMs`; anders `null`.
  - `BarcodeScannerService`: `isSupported(): Promise<boolean>` (`'BarcodeDetector' in window` én `getSupportedFormats()` bevat `ean_13`), `start(video: HTMLVideoElement, onCode: (raw: string) => void): Promise<void>` (achtercamera via `facingMode: 'environment'`, detectie elke ~250 ms, formaat `ean_13`), `stop(): void` (stopt alle tracks).

- [ ] **Step 1: Write the failing tests**

```ts
it('accepteert een boek-EAN', () => expect(new ScanFilter().accept('9789023466796', 0)).toBe('9789023466796'));
it('negeert dezelfde code binnen 3 s', () => { const f = new ScanFilter(); f.accept('9789023466796', 0); expect(f.accept('9789023466796', 2999)).toBeNull(); });
it('accepteert dezelfde code na 3 s', () => { const f = new ScanFilter(); f.accept('9789023466796', 0); expect(f.accept('9789023466796', 3000)).toBe('9789023466796'); });
it('accepteert direct een andere code', () => { const f = new ScanFilter(); f.accept('9789023466796', 0); expect(f.accept('9780306406157', 10)).toBe('9780306406157'); });
it('negeert niet-boekcodes', () => { const f = new ScanFilter(); expect(f.accept('8710398527738', 0)).toBeNull(); expect(f.accept('52499', 0)).toBeNull(); });
```

- [ ] **Step 2: Run tests to verify they fail** — Expected: FAIL
- [ ] **Step 3: Implement `ScanFilter`** — Expected na run: PASS
- [ ] **Step 4: Implement `BarcodeScannerService` en koppel aan de scanpagina**: video bovenaan; in deze mijlpaal stopt de camera na de eerste geaccepteerde code en toont het kaartje met een knop "Volgende scan". Niet ondersteund → geen video, melding `Scannen kan niet in deze browser — voer het ISBN in`. Camera geweigerd → melding `Geen toegang tot de camera`. Camera stopt bij verlaten van de pagina (`DestroyRef`).
- [ ] **Step 5: Commit en push** — `git commit -m "Barcodes scannen met de camera"`; test op de telefoon met echte boeken, inclusief een boek met prijscode-add-on.

---

## Mijlpaal 3 — Opslaan, lijst en zoeken

### Task 6: Boekmodel, database, repository en zoeken

**Files:**
- Create: `src/app/books/book.ts`, `src/app/books/book-db.ts`, `src/app/books/book-repository.service.ts`, `src/app/books/book-search.ts`
- Test: `src/app/books/book-repository.service.spec.ts`, `src/app/books/book-search.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  export type BookSource = 'googlebooks' | 'openlibrary' | 'beide' | 'handmatig' | 'onvolledig';
  export interface Book { id: string; isbn13?: string; title: string; subtitle?: string; authors: string[]; publisher?: string; publishedYear?: number; coverUrl?: string; source: BookSource; addedAt: string; updatedAt: string; }
  export type BookDraft = Omit<Book, 'id' | 'addedAt' | 'updatedAt'>;
  // book-db.ts: Dexie-db 'spinelist', version(1).stores({ books: 'id, &isbn13, title, *authors, addedAt' })
  // BookRepository
  readonly books: Signal<Book[]>;                 // live, gesorteerd op addedAt aflopend
  add(draft: BookDraft): Promise<Book>;           // gooit DuplicateIsbnError bij bestaande isbn13
  update(id: string, changes: Partial<BookDraft>): Promise<void>;  // zet updatedAt
  remove(id: string): Promise<void>;
  findByIsbn(isbn13: string): Promise<Book | undefined>;
  get(id: string): Promise<Book | undefined>;
  // book-search.ts
  export function filterBooks(books: Book[], query: string): Book[];
  ```
- `id` via `crypto.randomUUID()`. Bij de eerste `add` roept de repository één keer `navigator.storage?.persist?.()` aan.

- [ ] **Step 1: Write the failing tests**

Repository (met `import 'fake-indexeddb/auto'` en per test een verse database via `db.delete()` + `db.open()`):
- `add` geeft een `Book` met `id`, `addedAt === updatedAt`.
- tweede `add` met dezelfde `isbn13` → `DuplicateIsbnError`; twee boeken zonder `isbn13` mogen naast elkaar bestaan.
- `update` wijzigt velden en `updatedAt`, niet `addedAt`.
- `remove` → `get` geeft `undefined`.

Zoeken:
```ts
const b = (title: string, authors: string[], isbn13?: string) => ({ id: title, title, authors, isbn13, source: 'handmatig', addedAt: '', updatedAt: '' } as Book);
it('zoekt hoofdletterongevoelig op auteur', () => expect(filterBooks([b('Het boek', ['W.F. Hermans'])], 'hermans').length).toBe(1));
it('negeert accenten', () => expect(filterBooks([b('Jane Eyre', ['Charlotte Brontë'])], 'bronte').length).toBe(1));
it('zoekt op ISBN met streepjes', () => expect(filterBooks([b('X', [], '9789023466796')], '978-90-234').length).toBe(1));
it('lege zoekterm geeft alles', () => expect(filterBooks([b('A', []), b('B', [])], ' ').length).toBe(2));
```

- [ ] **Step 2: Run tests to verify they fail** — Expected: FAIL
- [ ] **Step 3: Implement** — `books` via Dexie `liveQuery` + `toSignal`; normaliseren voor zoeken met `toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')`; ISBN-zoeken zonder streepjes/spaties.
- [ ] **Step 4: Run tests to verify they pass** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Boekenopslag met Dexie en zoeken"`

### Task 7: Opslaan na scan, lijst en boekdetail

**Files:**
- Create: `src/app/scan/scan-flow.service.ts`, `src/app/list/list.page.ts`, `src/app/book-detail/book-detail.page.ts`
- Test: `src/app/scan/scan-flow.service.spec.ts`
- Modify: `src/app/scan/scan.page.ts`, `src/app/app.routes.ts`
- Delete: `src/app/home/home.page.ts`

**Interfaces:**
- Consumes: `BookLookupService.lookup` (Task 3), `BookRepository` (Task 6), `CardStatus` (Task 4).
- Produces:
  ```ts
  export interface ScanOutcome { status: 'added' | 'duplicate' | 'incomplete' | 'unavailable'; isbn13: string; book?: Book; }
  // ScanFlowService
  handleIsbn(isbn13: string): Promise<ScanOutcome>;
  ```
- Routes: `''` → `ListPage`, `'boek/:id'` → `BookDetailPage`.

- [ ] **Step 1: Write the failing tests** (lookup gemockt, repository op `fake-indexeddb`)
  - bestaande ISBN → `duplicate`, lookup niet aangeroepen.
  - `found` → `added`, boek opgeslagen met `source` uit het resultaat.
  - `notFound` → `incomplete`, boek opgeslagen met `title: ''`, `authors: []`, `source: 'onvolledig'`.
  - `unavailable` → `unavailable`, niets opgeslagen.
  - **Review Focus 1:** twee gelijktijdige `handleIsbn('9789023466796')` (lookup resolvet pas na beide aanroepen) → precies één boek; uitkomsten zijn `added` en `duplicate`.
- [ ] **Step 2: Run tests to verify they fail** — Expected: FAIL
- [ ] **Step 3: Implement `handleIsbn`** — eerst `findByIsbn`; lopende verwerking per ISBN bijhouden in een `Map<string, Promise<ScanOutcome>>` zodat een tweede aanroep op dezelfde ISBN `duplicate` krijgt; een `DuplicateIsbnError` uit `add` ook vertalen naar `duplicate`.
- [ ] **Step 4: Run tests to verify they pass** — Expected: PASS
- [ ] **Step 5: UI** — scanpagina gebruikt `handleIsbn` (camera en invoerveld). `ListPage`: kop `{n} boeken`, zoekveld (filtert tijdens typen via `filterBooks`), rijen met thumbnail, titel (bij onvolledig: ISBN + label "onvolledig"), auteurs; grote knop "Scannen". `BookDetailPage`: alle velden, "Verwijderen" met `confirm('Dit boek verwijderen?')`, daarna terug naar de lijst.
- [ ] **Step 6: Commit en push** — `git commit -m "Boeken opslaan na scan, lijst en detail"`; op de telefoon: scan 3 boeken, zoek er één, verwijder er één, herstart de app → lijst intact.

---

## Mijlpaal 4 — Doorlopend scannen

### Task 8: Doorlopende scanmodus met trilfeedback

**Files:**
- Modify: `src/app/scan/scan.page.ts`
- Create: `src/app/scan/feedback.ts`

**Interfaces:**
- Consumes: `ScanFilter` (Task 5), `ScanFlowService.handleIsbn` (Task 7).
- Produces: `vibrateFor(status: ScanOutcome['status']): void` — `added` → `navigator.vibrate(100)`, `duplicate` → `navigator.vibrate([80, 60, 80])`, overige → geen trilling; doet niets zonder `navigator.vibrate`.

- [ ] **Step 1: Camera blijft aan**: elke code gaat door `ScanFilter.accept(raw, Date.now())` → `handleIsbn` → `vibrateFor` → kaartje van de laatste scan bovenop, met eronder een teller "Deze sessie: {n} toegevoegd". Knop "Volgende scan" vervalt. Codes worden één voor één verwerkt (wachtrij), niet parallel.
- [ ] **Step 2: Verifieer** — `npx ng test --watch=false` PASS.
- [ ] **Step 3: Commit en push** — `git commit -m "Doorlopend scannen met trilfeedback"`; op de telefoon een hele plank achter elkaar scannen, één boek twee keer → `Staat al in je kast` met dubbele tril.

---

## Mijlpaal 5 — Handmatig, export en back-up

### Task 9: Handmatig toevoegen en bewerken

**Files:**
- Create: `src/app/book-form/book-form.page.ts`
- Modify: `src/app/app.routes.ts`, `src/app/list/list.page.ts`, `src/app/book-detail/book-detail.page.ts`

**Interfaces:**
- Consumes: `BookRepository.add/update/get` (Task 6), `normalizeIsbn` (Task 2).
- Routes: `'nieuw'` en `'boek/:id/bewerken'`.

- [ ] **Step 1: Formulier** (reactive forms, typed): titel (verplicht), auteurs (één veld, komma-gescheiden → `string[]`, getrimd, leeg eruit), uitgever, jaar (geheel getal 1450–huidig jaar), ISBN (optioneel; als ingevuld moet `normalizeIsbn` slagen). Nieuw → `add` met `source: 'handmatig'`; bewerken van een `onvolledig` boek → `source` wordt `'handmatig'`. `DuplicateIsbnError` → foutmelding `Dit ISBN staat al in je kast`.
- [ ] **Step 2: Toegang**: lijst heeft "Handmatig toevoegen", detail heeft "Bewerken".
- [ ] **Step 3: Commit en push** — `git commit -m "Boeken handmatig toevoegen en bewerken"`; op de telefoon een onvolledig boek aanvullen.

### Task 10: CSV-export, back-up exporteren en importeren, instellingen

**Files:**
- Create: `src/app/export/csv.ts`, `src/app/export/backup.ts`, `src/app/settings/settings.page.ts`, `src/app/export/download.ts`
- Test: `src/app/export/csv.spec.ts`, `src/app/export/backup.spec.ts`
- Modify: `src/app/books/book-repository.service.ts` (+ spec), `src/app/app.routes.ts`, `src/app/list/list.page.ts`

**Interfaces:**
- Consumes: `Book`, `BookRepository` (Task 6).
- Produces:
  ```ts
  export function booksToCsv(books: Book[]): string;   // begint met '﻿', scheidingsteken ';', regeleinde '\r\n'
  export interface Backup { version: 1; exportedAt: string; books: Book[]; }
  export function createBackup(books: Book[], now: Date): Backup;
  export function parseBackup(text: string): Backup;   // gooit BackupError('Dit is geen geldig SpineList-back-upbestand')
  // BookRepository
  importBooks(books: Book[]): Promise<{ added: number; skipped: number }>;  // overslaan bij bestaande id of isbn13
  // download.ts
  export function downloadText(filename: string, content: string, mime: string): void;
  ```
- CSV-kolommen: `ISBN;Titel;Auteurs;Uitgever;Jaar;Toegevoegd` (Auteurs `, `-gescheiden, Toegevoegd als `YYYY-MM-DD`). Bestandsnamen: `spinelist-YYYY-MM-DD.csv`, `spinelist-backup-YYYY-MM-DD.json`.

- [ ] **Step 1: Write the failing tests**
  - `booksToCsv([])` → `'﻿ISBN;Titel;Auteurs;Uitgever;Jaar;Toegevoegd\r\n'`.
  - **Review Focus 4:** titel `Hij zei "ja"; nee` → veld `"Hij zei ""ja""; nee"`; titel met `\n` → tussen aanhalingstekens.
  - `createBackup` → `version: 1`, `exportedAt` = ISO van `now`.
  - `parseBackup(JSON.stringify(createBackup(books, now)))` geeft dezelfde boeken.
  - **Review Focus 3:** `parseBackup('geen json')`, `parseBackup('{"version":2,"books":[]}')`, `parseBackup('{"version":1}')` → `BackupError`.
  - `importBooks`: één nieuw, één met bestaande `isbn13`, één met bestaande `id` → `{ added: 1, skipped: 2 }`, bestaande boeken ongewijzigd.
- [ ] **Step 2: Run tests to verify they fail** — Expected: FAIL
- [ ] **Step 3: Implement** de functies; `importBooks` in één Dexie-transactie.
- [ ] **Step 4: Run tests to verify they pass** — Expected: PASS
- [ ] **Step 5: Instellingenpagina** (`'instellingen'`, bereikbaar vanuit de lijst): "CSV exporteren", "Back-up exporteren", "Back-up importeren" (`<input type="file" accept=".json,application/json">` → melding `{added} toegevoegd, {skipped} overgeslagen` of de `BackupError`-tekst), opslagstatus via `navigator.storage.persisted()`: `Opslag is permanent` / `Opslag kan door Chrome worden opgeruimd`.
- [ ] **Step 6: Commit en push** — `git commit -m "CSV-export en back-up"`; op de telefoon: CSV openen in Excel/Sheets, back-up maken, een boek verwijderen, back-up importeren → boek terug.

---

## Na de MVP (niet in dit plan)
- Synchronisatie/back-up via Postgres (eigen API, hosting, login).
- iOS-ondersteuning met ZXing.
