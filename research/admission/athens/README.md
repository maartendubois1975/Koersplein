## Aansluiting van 5 december 2026

De bestaande website toont de 89 beoordeelde kandidaten uit
[candidate-companies.json](candidate-companies.json). Het registercontract
borgt ISIN, ticker en handelssegment. De kalenderroute ondersteunt 2026
en 2027 voor XATH en ENAX.

De lokale dagbestandsverwerking staat in
[collect-athens-session.mjs](../../../scripts/history/collect-athens-session.mjs).
Zij verwerkt beide officiële layouts, geeft bron- en identiteitsstatus
terug en bewaart de prijzen met de bestaande archiefversleuteling.
De invoerproeven gebruiken gegenereerde prijsregels. Automatische
broninvoer en openbare koerspublicatie wachten op de toegestane bronroute.

# Athene: voorbereidingsdossier, geen toelating

Gescreend op 3 december 2026. Zie [bronnen, kalender, beslissingen en bronmetingen](preparation.json).
Athene volgt op Milaan en Oslo omdat de beurs zelf gedateerde sluitingsbestanden
met zowel opening, slot als transactieaantallen aanbiedt voor de hoofdmarkt
(XATH) en EN.A. Growth (ENAX). De bestanden hebben verschillende formaten.
Het tweede gebruikt vaste kolombreedtes en prijsvelden in tienduizendsten.
Het script verwerkt alleen een aangeleverd bestand, nooit een automatische download.

- Officieel geïnventariseerd: **211 verschillende instrumenten** over 22 pagina’s.
  124 kregen het label Stock op de hoofdmarkt, 14 op Growth.
  Daarnaast: 9 onder toezicht, 5 geschorst, 58 obligaties en 1 ETF.
  De 138 voorraadlabels betekenen niet dat het 138 geschikte bedrijven zijn.
- **13 eerste kandidaten** hebben afzonderlijk bewijs van bedrijfsactiviteiten,
  een passende zichtbare notering, en een exacte koppeling van ticker/ISIN/segment
  met het bestand van 2 december. Voor alle 13 stonden opening en slot in de bron.
  Alleen twee proefbestanden gemeten; geen prijzen of integrale bronbestanden ingecheckt.
- Een groepsholding mag alleen mee bij aantoonbare operationele activiteit.
  Een fonds blijft uitgesloten, ook bij het beurslabel Stock. Geen tweede
  notering van een bedrijf dat al elders is toegelaten. Bij meerdere venues,
  schorsing, twijfel over de actuele status of meerdere aandelenklassen:
  handmatige beslissing, niet automatisch toelaten.
- De officiële kalender 2026/2027 en het cashmarktschema zijn gekoppeld.
  De gepagineerde sluitingsdatums zitten alleen in dit onderzoeksdossier.
  Behandel bijzondere sessies, afwijkende publicatietijden en marktcorrecties
  afzonderlijk vóór een toekomstige operationele aansluiting.
- Nul transacties en ontbrekende uitvoeringsprijzen blijven apart gelabeld.
  Officieel slot kan dan een referentie zijn; het is geen verzonnen opening.
  De gevonden officiële slotwaarde is niet automatisch gelijk aan de laatste print.

## Eerstvolgende aansluitstap

Rond issuer-bewijs en hoofdnotering af voor de overige kandidaten, met voorrang
voor gewone aandelen op de hoofdmarkt en actieve Growth-ondernemingen. Controleer
de gebruiksrechten van een **exacte** bron voor geautomatiseerde opslag en
publieke herpublicatie. De [websitevoorwaarden](https://athens.euronext.com/en/policy/terms-of-use)
verlenen geen toestemming voor een Koersplein-publicatie. Gratis inzage is niet
hetzelfde als gratis hergebruik. Tot het bewijs rond is: geen schedulerwijziging,
geen prijsarchief en geen publicatie, ook niet op test.

Draai `node research/admission/athens/day-file.test.mjs` voor de offline proef.

## Aanvullende screening en livebesluit, 3 december

Het [bedrijvenbesluit](classification-review-2026-12-03.json) behandelt alle
**152 verschillende aandelenregels uit beide officiële dagbestanden van
2 december**. Dat is een andere telling dan de 138 labels uit de hoofdmarkt
en Growth: het gereguleerde dagbestand bevat ook regels voor toezicht en
schorsing. **89 kandidaten** (82 hoofdmarkt, 7 Growth) hebben bewijs van
operationele activiteit, passende marktidentiteit en minimaal één
uitgevoerde opening in de vier geteste sessies van 27 november t/m
2 december. De overige 63 instrumentregels zijn uitgesloten of wachten
op een expliciete beslissing; ze komen niet op de bedrijvenlijst terecht.
Het gaat om een kandidaatselectie op de peildatum, geen geactiveerde beurs
of verklaring dat alle elders genoteerde aandelen afwezig zijn. Alleen
beslissingen, identiteit en bronhashes zijn opgeslagen, geen prijzen.

## Kosteloze koersrechten: concreet vervolg

- De [Athene-websitevoorwaarden](https://athens.euronext.com/en/policy/terms-of-use)
  verlenen geen toestemming voor een publiek Koersplein-koersenarchief.
  De beurs linkt gebruikers van de [officiële koersbestanden](https://athens.euronext.com/en/more-options/announcements/athens-exchange-group-response-media-reports-regarding-closing-prices)
  expliciet aan die voorwaarden. Handmatige invoer verandert de voorgenomen
  herpublicatie niet.
- Het [kostenoverzicht van Euronext Athene](https://athens.euronext.com/en/market-data/data-services/real-time-feed/data-vendors/price-list)
  noemt vertraagde data zonder beurskosten. [Een oudere brochure voor
  datadistributeurs](https://athens.euronext.com/sites/default/files/2024-10/BENEFITS-OFFERED-TO-DATA-FEED-DISTRIBUTORS-EN-v2.4-new.pdf#page=2)
  biedt ook een kosteloze vertraagde/EOD-feedroute, maar is geen expliciete
  actuele toestemming voor geautomatiseerd gebruik van deze websitebestanden
  of voor een openbaar archief van XATH en ENAX. Vraag of de kosteloze route
  nog bestaat en via welk exact product en welke voorwaarden.
- De [centrale vertraagde Euronext-tape](https://marketdata.euronext.com/data-reporting-service/trades-file)
  heeft voorwaarden voor niet-commerciële verspreiding, maar biedt Athene
  niet als handelslocatie aan. De [lokale Athene-tape](https://athens.euronext.com/en/market-data/data-services/delayed-feed)
  is een afzonderlijke bron. Een tape levert bovendien niet vanzelf het
  officiële slot of een officiële referentie zonder transactie.
- Geen livegang zolang publicatie- en archiefrechten niet bevestigd zijn.
  Vraag de datadienst om schriftelijke bevestiging voor het exacte product,
  XATH/ENAX, openen en sluiten, opname in een publiek historisch archief,
  toegestane automatische opvraging, bronvermelding, eventuele vertraging,
  en alle kosten. Er is niets aangevraagd of gekocht.

Controle: `node research/admission/athens/classification-review.test.mjs`.

## Juridische identiteit per 12 december 2026

[GLEIF](https://www.gleif.org/en/lei-data/gleif-api) koppelt ISIN aan LEI.
Het [beslisbestand](gleif-decisions-2026-12-12.json) behoudt de lokale
ATHEX-identiteit naast de LEI. Voer vanuit de repository
`node scripts/research/athens-issuer-review.mjs` uit om de koppelingen
zonder netwerk opnieuw op te bouwen. De bronkopie bevat 114 zoekresultaten
met exact ISIN-filter en 89 volledige omgekeerde lijsten. Beide richtingen
moeten dezelfde versie, LEI en instrumentidentiteit opleveren.

Bij AAAK, AEGN, AKTR, BYLOT, ELHA, GEKTERNA, HTO, LAMDA, MOH, OTOEL, PPA
en TPEIR zijn extra effecten gevonden. De acht andere ISIN’s van TPEIR
illustreren waarom een LEI alleen geen koersen aan een specifieke lijn
kan koppelen. Een extra ISIN bewijst evenmin dat sprake is van een tweede
aandelennotering. Gebruik per lijn afzonderlijk bewijs voor instrumentsoort,
hoofdnotering en eventuele opvolging. Deze controle activeert geen markt.

## Noteringsduur per uitgever op 12 december 2026

Voer `node scripts/research/test-athens-listing-age.mjs` uit voor de
vastgelegde resultaten en afwijzingsproeven. De momentopname gebruikt
de publieke uitgeversprofielen en hun tab Related Instruments. Alleen
een rij met product Stock en een exacte tickerlink telt. Een gelijknamig
derivaat telt niet mee. De hoofdnotering en de eerste handelsdag van de
individuele lijn blijven open.

Voor een nieuwe controle met rechtmatig verkregen lokale HTML-bestanden
gebruik je `node scripts/research/athens-listing-age.mjs PROFIELMAP EFFECTENMAP`.
Beide mappen gebruiken de ticker als bestandsnaam zonder extensie en de
oorspronkelijke opslagtijd als observatiemoment. Bewaar de bronbestanden
buiten Git. Het dossier bevat hashes en bronlinks. Zonder dezelfde
bronbestanden kan alleen de opgeslagen projectie worden gecontroleerd.

De selectie geldt aan het einde van de observatiedag en stopt op de
eerste verjaardag van de door de beurs opgegeven uitgeversnotering.
Vergelijkingsbedrijven hebben een andere LEI, dezelfde sector en subsector
en waren minstens vijf jaar eerder genoteerd. Deze onderzoekskeuze geeft
geen bewijs van vergelijkbare omvang, huidige handel of historie.

## Toelatingsberichten en eerste vijf beurssessies

Het onderzoeksbestand admissions-2026-12-12.json bevat bronlinks,
tijdstippen en SHA-256 voor de index, het bericht en de PDF. De
publicatietijd komt uit de bijbehorende rij van Corporate Actions.
De lokale kopieën blijven buiten de repository. Gebruik voor herhaling
`node scripts/research/athens-admissions.mjs MAP` met Poppler en per
uitgever de bestanden corpID (index), newID (bericht) en newID.pdf,
waarbij ID respectievelijk 1537, 1540 of 1543 is. Vergelijk de hashes
voordat je gewijzigd bronmateriaal beoordeelt.

De optie `--review 2026-12-12T13:00:00.000Z` werkt offline vanuit
de bewaarde projectie. Een complete eerdere steekproef bewijst alleen
dat uitvoering gerapporteerd is. De functie firstWeek verwerkt aangeleverde
bestanden op datum en bevestigt de eerste uitvoering alleen als alle
voorgaande sessies expliciet zonder uitvoering waren. De vijf sessies
zijn een onderzoeksvenster. Prijzen, volledige PDF’s en handelsbestanden
worden niet gepubliceerd. Licentie voor verder gebruik blijft open.

## Secundaire historische controle

Gebruik `node scripts/research/athens-history-check.mjs MAP 2026-12-11`
met rechtmatig verkregen lokale Stock Analysis-pagina’s buiten de checkout.
Gebruik per ticker de bestanden SYMBOL.company en SYMBOL.history met hun
oorspronkelijke opslagtijd. De onderzoeksuitvoer bewaart de URL, bronhash,
observatietijd en classificatie. Er worden geen pagina’s of koersen opgeslagen
in de repository. Herhaling met latere bronversies kan afwijken.

De kolom voor aangepast slot wordt niet gebruikt. De onderliggende
correctiebasis blijft onbekend. Positief volume is alleen een aanwijzing.
Ook als het slot buiten het dagbereik ligt, blijft het volumeteken apart
zichtbaar. Een nulwaarde bewijst geen afwezige handel. De uitkomsten mogen
geen officiële transacties, historische grafieken of modelinvoer vervangen.
