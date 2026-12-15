# SpineList (Boekenscanner) — ontwerp

Datum: 2026-12-15. Status: concept, ter goedkeuring.
Gemarkeerd met *(eigen keuze)*: beslissingen die niet expliciet door de eigenaar zijn genomen en dus nog gecorrigeerd kunnen worden.

## Waarom
De eigenaar wil een lijst van de boeken in de eigen boekenkast, zonder die met de hand samen te stellen. Met een Android-telefoon loop je langs de kast, scant de barcode op elk boek en de app bouwt de lijst op. Daarna blijft de lijst bij: nieuwe boeken scan je erbij, en je kunt zoeken ("heb ik dit al?").

## Doelen
- Een boek toevoegen kost één scan; doorlopend scannen werkt voor een hele plank achter elkaar.
- Boekdata (titel, auteur, omslag) wordt automatisch opgehaald, ook voor Nederlandstalige boeken.
- De lijst is doorzoekbaar en exporteerbaar (CSV) en is te back-uppen en terug te zetten.
- Na elke bouwstap is er iets werkends dat op de telefoon te testen is.

## Niet-doelen (MVP)
- Geen backend, geen account, geen synchronisatie tussen apparaten. Postgres is bewust uitgesteld.
- Geen iOS-ondersteuning (komt later via ZXing).
- Geen offline-wachtrij voor scans: opzoeken vereist internet. De app zelf opent wel offline en de lijst is offline doorzoekbaar.
- Geen uitleen-, lees- of beoordelingsregistratie, geen planken/locaties.

## Anti-doelen
- Data die stilletjes verdwijnt (browserdata gewist, telefoon vervangen) zonder dat er een back-up mogelijk was.
- Dubbele boeken in de lijst door twee keer scannen.
- Een scanflow die bij elk boek een extra tik nodig heeft.

## Randvoorwaarden
- Angular (nieuwste), standalone components, signals, TypeScript strict; @angular/pwa; Dexie.js.
- BarcodeDetector API: wel in Chrome op Android, niet in Chrome op Windows. De ontwikkellaptop kan dus niet scannen; handmatige ISBN-invoer is er vanaf stap 1.
- Camera en service worker vereisen een secure context (HTTPS of `localhost`).
- **Dagelijks gebruik: gehoste versie op gratis statische hosting met HTTPS** (keuze eigenaar). Provider: GitHub Pages met automatische deploy via GitHub Actions bij elke push naar `main` *(eigen keuze; Azure Static Web Apps is een gelijkwaardig alternatief)*. Het account en de repository maakt de eigenaar zelf aan.
- De gehoste versie (eigen origin) en de ontwikkelversie op `localhost` hebben elk hun eigen opslag: testen raakt de echte boekenlijst nooit. De hosting-URL ligt vanaf stap 0 vast, zodat er later niets hoeft te verhuizen.
- Ontwikkelen: `ng serve` op de laptop; op de telefoon via USB met `chrome://inspect` en port forwarding naar `localhost:4200`. Een stap is af als hij op de gehoste versie op de telefoon werkt.
- Updates: de service worker haalt een nieuwe versie op; de app toont "Nieuwe versie beschikbaar — vernieuwen".
- Tests verplicht voor ISBN-validatie en het opzoeken/samenvoegen van boekdata, met gemockte HTTP-calls.

## Aanpakken
1. **Alleen lokaal (IndexedDB) — gekozen.** Geen server, direct bruikbaar, simpel. Nadeel: data staat alleen op de telefoon; opgevangen met JSON-back-up en `navigator.storage.persist()`.
2. **PWA + eigen API + Postgres.** Back-up en meerdere apparaten. Nadeel: server, hosting en login bouwen en onderhouden voordat er iets te scannen valt. Gekozen door de eigenaar: eerst lokaal.
3. **Lokaal nu, met sync later.** Dat is aanpak 1 met één voorzorg: elk boek heeft een stabiele id en een `addedAt`/`updatedAt`, zodat synchronisatie later kan worden toegevoegd zonder datamigratie.

## Ontwerp

### Schermen
- **Lijst (startscherm):** aantal boeken ("128 boeken"), zoekveld (titel, auteur, ISBN; filtert tijdens typen), lijst met omslag-thumbnail, titel en auteur(s), standaard nieuwste eerst. Grote scanknop. Menu naar Instellingen.
- **Scannen:** camerabeeld met doorlopende detectie. Onderin een veld "ISBN invoeren" (en op Windows alleen dat veld, met de melding dat scannen hier niet kan). Na elke herkende ISBN verschijnt een kaartje met omslag, titel en auteur en de status: *Toegevoegd*, *Staat al in je kast* of *Niet gevonden — later aanvullen*.
- **Boekdetail:** alle velden, knoppen *Bewerken* en *Verwijderen* (met bevestiging).
- **Handmatig toevoegen/bewerken:** formulier met titel (verplicht), auteur(s), uitgever, jaar, ISBN (optioneel).
- **Instellingen:** CSV exporteren, back-up exporteren, back-up importeren, opslagstatus (persistent ja/nee).

### Scangedrag
- Alleen EAN-13 met prefix 978 of 979 en geldige checksum telt; andere barcodes (prijs-add-on EAN-5, winkelcodes) worden genegeerd.
- Dezelfde ISBN binnen 3 seconden opnieuw herkend wordt genegeerd (camera ziet hem meerdere keren).
- Bij een nieuwe ISBN: opzoeken, daarna **automatisch opslaan** *(eigen keuze, past bij "geen extra tik")*. Trillen bij succes; ander trilpatroon bij "staat al in je kast".
- Niets gevonden: het boek wordt toch opgeslagen met alleen de ISBN en gemarkeerd als *onvolledig*, zodat je het later aanvult *(eigen keuze)*. In de lijst zijn onvolledige boeken herkenbaar.
- De camera blijft aan tot je het scherm verlaat.

### ISBN-regels
- Invoer accepteert ISBN-10 en ISBN-13, met of zonder streepjes/spaties; `X` als controlecijfer bij ISBN-10.
- ISBN-10 wordt omgezet naar ISBN-13; opslag en dubbelen-check altijd op ISBN-13.

### Boekdata opzoeken
- Open Library en Google Books **parallel** bevragen, elk met een time-out (circa 8 s). Google Books zonder API-sleutel.
- Samenvoegen per veld: eerste niet-lege waarde, Google Books eerst, dan Open Library *(eigen keuze: betere dekking van Nederlandse titels)*.
- Omslag: Google Books-thumbnail (geforceerd naar https), anders Open Library-cover. Omslagen worden als URL opgeslagen, niet als bestand *(eigen keuze; offline zie je dan geen omslag)*.
- Faalt één bron, dan telt het resultaat van de andere; faalt alles door een netwerkfout, dan meldt de app "geen verbinding" en wordt er **niet** als onvolledig opgeslagen.

### Datamodel (Dexie)
```
Book {
  id: string            // UUID, stabiel (voor latere sync)
  isbn13?: string       // uniek indien aanwezig
  title: string         // "" bij onvolledig
  authors: string[]
  publisher?: string
  publishedYear?: number
  coverUrl?: string
  source: 'googlebooks' | 'openlibrary' | 'beide' | 'handmatig' | 'onvolledig'
  addedAt: string       // ISO
  updatedAt: string     // ISO
}
Indexen: id (primary), &isbn13, title, *authors, addedAt
```

### Export en back-up
- **CSV:** UTF-8 met BOM, scheidingsteken `;` (Nederlandse Excel). Kolommen: ISBN, Titel, Auteurs (", "-gescheiden), Uitgever, Jaar, Toegevoegd.
- **Back-up (JSON):** `{ "version": 1, "exportedAt": ..., "books": [...] }`.
- **Import:** voegt samen; bij een gelijke `id` of `isbn13` blijft het bestaande boek staan *(eigen keuze)*. Na import een melding met aantallen (toegevoegd/overgeslagen).
- Bij de eerste opslag vraagt de app `navigator.storage.persist()` aan.

### Bouwvolgorde (elke stap testbaar op de telefoon)
0. Leeg Angular-project met PWA en git; deploy naar de hosting werkt (juiste base-href, SPA-fallback), app installeerbaar vanaf de gehoste URL en de update-melding werkt; ontwikkelroute via USB getest.
1. ISBN-invoer → validatie → opzoeken → kaartje tonen. Tests voor ISBN en opzoeken.
2. Camera-scan naar dezelfde flow.
3. Opslaan, lijst, zoeken, boekdetail met verwijderen.
4. Doorlopend scannen met dubbelen-check en trilfeedback.
5. Handmatig toevoegen/bewerken (ook onvolledige boeken aanvullen), CSV-export, JSON-back-up export/import.

## Aan de bouwer
- Visuele stijl en componentbibliotheek (Angular Material of eigen CSS), mits licht en mobile-first.
- Routing- en mappenstructuur, naamgeving, iconen en app-manifestkleuren.
- Exacte API-velden en mapping van Open Library en Google Books.
- Hoe de camera wordt aangestuurd (resolutie, achtercamera, scanfrequentie).
