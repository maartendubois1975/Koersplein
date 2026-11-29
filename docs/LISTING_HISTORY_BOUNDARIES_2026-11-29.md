# Milaan/Oslo: tien ontbrekende historiekoppelingen

## Ontwerp vóór implementatie

Basis 188772b. De tien ontbrekende huidige identiteiten worden opnieuw via de
bestaande officiële, ongewijzigde historische bron en quote-identiteitscontrole
onderzocht. Bronregels, oorspronkelijke bytes en hashes blijven bewaard in
research. Geen actieve beurscontracten of productiearchieven wijzigen.

De bron geeft soms oude koersen terug onder een nieuwe MIC of ISIN. Een actuele
quote-identiteit bewijst daarom niet de identiteit van alle historische regels.
Leg per huidige identiteit een primair onderbouwde ingangsdatum vast. Onderscheid
nieuwe noteringen, segmentovergangen, ISIN-wijzigingen bij splits en een nieuwe
juridische moedermaatschappij. Gebruik de datum van een segmentovergang nooit
als eerste beursnotering van de onderneming. Geen voorgangerprijzen omrekenen
of stil aaneenplakken. Bronregels vóór de bewezen ingangsdatum gaan apart.

Hergebruik chart-integriteit, kalender en historyCoverage. Rapporteer volledige
OHLCV-dagen en ongedekte beursdagen afzonderlijk. Een nulvolumeprijs vóór de
notering is geen handelsdag. Een ontbrekende/incomplete candle is geen bewezen
NO_TRADES. Bewijs van volledige huidige vensterdekking is geen bewijs van de
volledige levensduur bij een segment-, ISIN- of moedermaatschappijwissel.

Acceptatie: de tien echte bronproeven offline opnieuw parsen, bronhash en exacte
identiteit/valuta/prijsmodus controleren, noteringsgrenzen afdwingen, foutieve
bronbytes en MIC weigeren. Via tijdelijke centrale archieven naar de bestaande
grafiekprojectie testen, inclusief herhaling zonder wijziging. Bestaande 604-
kandidatenproef, 899 actieve bedrijven, voorspellingen en publieke toelating
blijven behouden. Statusoverzicht toont de aanvullende onderzoeksdekking.
Rollback naar 188772b raakt geen opgeslagen operationele koersen.

## Gecontroleerd resultaat

De tien huidige noteringen hebben samen 196 volledige broncandles binnen hun
bewezen huidige identiteit. Negen huidige vensters hebben op iedere beursdag
een volledige candle. Orange Media heeft 19 handelscandles, vier afzonderlijk
bevestigde dagen zonder handel (24–27 november), en twintig oudere ongedekte
beursdagen. Die twintig worden niet automatisch als geen handel aangemerkt.

| Ticker | Huidige identiteit vanaf | Gebeurtenis | Volledige dagen |
| --- | --- | --- | ---: |
| HEDER | 2026-11-26 | nieuwe notering | 2 |
| CDLR | 2026-11-05 | nieuwe juridische moedermaatschappij | 17 |
| CTUS | 2026-11-18 | nieuwe notering | 8 |
| CAPT | 2026-11-25 | MERK naar XOSL | 3 |
| OUTLT | 2026-09-24 | nieuwe notering | 47 |
| VLCC | 2026-10-05 | nieuwe notering | 40 |
| ITD | 2026-11-23 | EXGM naar MTAA | 5 |
| MTVFR | 2026-10-26 | nieuwe ISIN bij omgekeerde split | 25 |
| ADV | 2026-10-19 | nieuwe ISIN bij split | 30 |
| OMG | 2026-09-30 | nieuwe notering | 19 |

De primaire ingangsbesluiten, gedownloade bronbestanden en gehashte historische
AJAX-waarnemingen staan in `research/connection/2026-11-29/listing-history/`.
`boundaries.json` is vastgezet met hash in het bestaande registercontractbestand.
De aparte quote-identiteit van een gepensioneerd segment kan niet als huidige
identiteit worden toegelaten. De twee eerdere segmentproeven blijven alleen
onderzoeksbewijs en zijn niet als fallback geactiveerd.

1649 bronregels vallen vóór de ingangsdatum van de huidige notering. Bij
Intred en Capital Tankers retourneert het actuele endpoint ook de oudere
segmenthistorie. Bij Adventure en Mondo TV France retourneert het actuele
ISIN-endpoint eveneens oudere prijsregels. Daarnaast staan er pre-listing
referentieprijzen zonder handel in de tabellen van nieuwe noteringen. Geen
van deze regels wordt onder de huidige identiteit in een grafiek opgenomen.
De oorspronkelijke bytes blijven beschikbaar voor nader voorgangeronderzoek.

Adventure heeft volgens de primaire mededeling een 8-voor-1-split op
19 oktober 2026. Mondo TV France heeft een 1-voor-10-consolidatie op
26 oktober. Hieruit worden geen aangepaste prijzen of rendementen berekend.
Cadeler heeft een moedermaatschappijwissel; de precieze voorgangerketen is
hiermee nog niet toegelaten. Bij vijf bedrijven blijft voorgangerhistorie
noodzakelijk. De originele beursnotering van Intred lag in juli 2018,
dus november 2026 is nadrukkelijk geen geboorte van zijn gehele historie.

De kalenderdekking is alleen voor het huidige, bewezen venster in 2026 bepaald.
Milaan/Oslo hebben nog geen toegelaten kalenderjaren vóór 2026 in het centrale
kalenderbestand. Dit beperkt een toekomstige levensduurcontrole en mag niet
worden omzeild met een generieke maandag-vrijdagkalender.

## Software en acceptatie

`candidate-listing-history.mjs` hergebruikt de bronparser, chart-integriteit,
handelskalender, no-trade-bevestiging en centrale dekkingsberekening. De
kandidaat-dagcollector weigert nu ook een sessie vóór een bewezen ingangsdatum.
`fetch-candidate-listing-history.mjs` herhaalt de bronacquisitie van de tien
ontbrekende huidige koppelingen, met een expliciet bronvenster en onderzoeksmap.
De contracten van de vijf actieve beurzen en hun opgeslagen koersen wijzigen niet.

`test-candidate-listing-history.mjs` speelt alle echte bronnen opnieuw af en
controleert bronmodus, valuta/MIC, bronbytes, begrenzing, ontbrekende candles,
NO_TRADES, onveranderde herhaling, centrale archivering en grafiekprojectie in
tijdelijke opslag. De vorige volledige 604-bedrijvenproef blijft actief.
De statuspagina toont aanvullende bronhistorie afzonderlijk van de reeds
bestaande opslag. Dit is geen nieuwe publieke koersimport of juridische
publicatietoestemming. Gratis historische publicatiescope en de twee Milanese
transactieverschillen zijn niet door dit bouwblok opgelost.

De oorspronkelijke quote-bytes worden voor deze bronreview optioneel door de
bestaande provider meegeleverd. De review herhaalt zowel transporthash als
quote-parserprojectie, inclusief de laatste handelsdatum. Veranderde
quotevelden kunnen zo geen kunstmatig bewijs van NO_TRADES opleveren.
