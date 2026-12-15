# Google Books API-sleutel — kort ontwerp

## Waarom
Zonder sleutel deelt SpineList de gratis Google Books-quota met iedereen en krijgt hij
regelmatig HTTP 429. Dan valt alleen Open Library over, die Nederlandse titels slecht dekt,
en worden boeken "onvolledig" opgeslagen.

## Doel en grenzen
- Doel: Google Books-verzoeken van de gehoste app gaan met een eigen sleutel.
- Geen doel: de sleutel echt geheim houden. SpineList heeft geen backend; een sleutel die de
  browser gebruikt, staat altijd in de gedownloade code.
- Anti-doel: de sleutel in de git-repo of in de chat.

## Aanpakken
- **A. GitHub-secret, bij de build ingevoegd (gekozen).** Geen sleutel in git; de sleutel staat
  wel in de gepubliceerde JS en wordt in Google Cloud beperkt.
- B. Sleutel invullen in de app, per apparaat bewaard. Moet op elk apparaat opnieuw.
- C. Kleine proxy (bijv. Cloudflare Worker): echt geheim, maar een backend, en dat valt buiten de MVP.

## Ontwerp
- `ng build --define "GOOGLE_BOOKS_API_KEY=\"…\""` vervangt de globale `GOOGLE_BOOKS_API_KEY`.
  Zonder define (lokaal `ng serve`, tests) is de sleutel leeg en werkt alles zoals nu.
- Een InjectionToken `GOOGLE_BOOKS_API_KEY` levert de sleutel aan `BookLookupService`. Is hij
  niet leeg, dan krijgt de Google-URL `&key=<sleutel>`. Open Library blijft ongewijzigd.
- De deploy-workflow geeft de repository-secret `GOOGLE_BOOKS_API_KEY` door aan de build.
  Ontbreekt de secret, dan wordt de app zonder sleutel gebouwd.
- Beperking in Google Cloud (taak van de eigenaar):
  - API-beperking: alleen de Books API.
  - Websitebeperking: `https://mauritsdej.github.io/*` en `http://localhost:4200/*`. Niet op
    `/spinelist/*`: bij een cross-origin verzoek stuurt de browser standaard alleen de
    origin als Referer (`strict-origin-when-cross-origin`).

## Tests
- Met een sleutel bevat de Google-URL `key=<sleutel>`.
- Zonder sleutel blijft de Google-URL ongewijzigd (de bestaande tests).

## Aan de bouwer overgelaten
- Plaats van de token en precieze naamgeving.
