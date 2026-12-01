# Historische noteringsketens voor Milaan en Oslo

| Huidig symbool | Eerste beursnotering | Onmiddellijke voorganger | Overgang naar huidige notering | OHLCV-kandidaten in bewaarde respons |
| --- | --- | --- | --- | ---: |
| CDLR | 27 november 2020 | DK0061412772 / XOSL, CADLR | 5 november 2026, nieuwe Britse moeder, 1 voor 1 | 0 |
| CAPT | 17 maart 2026 | MHY1096C1093 / MERK | 25 november 2026, naar XOSL | 175 |
| ITD | 18 juli 2018 | IT0005337818 / EXGM | 23 november 2026, naar MTAA | 496 |
| MTVFR | 25 maart 2013 | FR0014011ND8 / EXGM vanaf 11 augustus 2025 | 26 oktober 2026, 1 voor 10 | 285 |
| ADV | 8 augustus 2024 | IT0005607715 / EXGM | 19 oktober 2026, 8 voor 1 | 408 |

De oorspronkelijke koersresponsen worden op hash en parseruitvoer opnieuw
gecontroleerd met `node scripts/history/candidate-listing-history.mjs --predecessors`.
De grenzen, identiteit en primaire bronnen staan in
`research/connection/2026-11-29/listing-history/predecessors.json`.
De CAPT- en ITD-proeven gebruikten het oude segmentendpoint. De quote bevestigde
het oude segment niet en het endpoint gaf ook datums uit het opvolgende segment.
Voor ADV en MTVFR komen de teruggegeven voorgangerkandidaten uit het huidige
ISIN-endpoint. De metadata van de huidige quote bevestigt die oude prijzen niet.
Voor CDLR geeft die route geen volledige voorgangercandle. Voor MTVFR bewijst
het oorspronkelijke Borsa-besluit het eerder gebruikte ISIN FR0011443266 en
ticker MTF. De uitgever meldt zowel in 2025 als in 2026 een omgekeerde split
van 1 voor 10. Laat verhoudingen als bronmetadata staan totdat de prijsbasis
van elk segment zelfstandig is bewezen.

De Euronext-kalender staaft Oslo 2021, met 31 maart als halve handelsdag.
De voortgang op basis 4ad48a88 bevatte al 2022–2025 voor Oslo en 2023–2025
voor Milaan. De geharmoniseerde kalender van Euronext meldt uitdrukkelijk dat
het Oslo-schema voor 2020 onafhankelijk was. Voor eerdere perioden is markt-
en jaarspecifiek bewijs nodig. De audit rekent onbekende dagen niet als handelsdag.
Zie [Euronext-handelskalenders](https://www.euronext.com/en/trading/trading-hours-holidays)
en [de Euronext-mededeling over 2020](https://www.euronext.com/en/about/media/euronext-press-releases/euronext-announces-2020-holiday-calendar-its-cash-and).

De MiFID-transactiebestanden zijn een prospectieve onderzoeksmogelijkheid,
met bronvermelding en voorwaarden voor verdere verspreiding. Het beperkte
bronvenster kan oude koershiaten niet vullen. Een afgeleide transactieprijs
is op zichzelf geen officiële slotreferentie. De gewone Euronext-databeleidspagina
beschrijft gratis intern gebruik van vertraagde data en aparte voorwaarden
voor distributie. Het gratis voorbeeldpakket van OHLC dekt deze markten niet.
Er is geen bewezen kosteloze archief- en openbare publicatieroute gevonden
voor de vijf voorgangerreeksen of het volledige Milaan/Oslo-universum.
Zie [MiFID-data](https://www.euronext.com/en/data/pricing-specs-agreements/mifid-ii-compliant-data),
[databeleid](https://www.euronext.com/en/data/real-time-data/pricing-specs-agreements/market-data-pricing-policies)
en [OHLC-dekking](https://ohlc.io/data/historical-stock-prices).

Volgend bronwerk: voorganger-specifieke responsen en historische kalenders,
20 open Orange Media-sessies, de UCG-volumevergelijking en de SOM-uitvoeringslaag.
Het kandidaatonderzoek schrijft geen nieuwe koersdagen in het openbare archief.
