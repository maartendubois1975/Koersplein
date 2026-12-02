# Herhaalbare kandidaatsessie voor Milaan en Oslo

Vanaf de repository-root, met Node 22+ en `unzip`:

```sh
node scripts/history/refresh-candidate-admission-session.mjs --output /absoluut/pad/buiten/checkout
```

Per beurs kiest het commando de laatst volledig afgesloten sessie en gebruikt
het de eigen kalender. Het haalt het passende vertraagde Euronext-bestand
op, controleert de CSV-datum en haalt officiële koersen en quotes op.
Bij `--offline` leest het alleen de al bewaarde bronnen. Optioneel
selecteert `--market XMIL` of `--market XOSL` één beurs. Geef voor een
oudere bewaarde sessie ook `--session YYYY-MM-DD` op.

De privé-invoermap is `<output>/<sessie>/<MIC>/` met `trade.zip` en
`official.json.gz`. Bestaande bestanden worden hergebruikt. Een verkeerde
tape valt af vóór het eerste opslaan. Als één beurs faalt, kan de andere
nog steeds worden verwerkt. Voor nieuwe broninnames wordt de originele
quote bewaard en opnieuw geïnterpreteerd vóór een handelsstatus wordt
afgeleid. Dit beschermt ook bewijs van afwezige handel. De JSON-uitvoer
bevat aantallen en SHA-256-hashes. Ruwe koers- en transactiedata gaan
buiten de checkout en de bestaande kandidaat- en productieregisters
worden door dit commando niet aangepast.
[Euronext-vertraagde transactiebestanden](https://marketdata.euronext.com/data-reporting-service/trades-file)

De [uitvoering met de echte bestanden van 30 november](../research/admission/2026-12-01/session-capture-replay.json)
reproduceerde alle 604 resultaten. Een verkeerd gedateerde tape werd
geweigerd. Een ontbrekend Oslo-bestand verhinderde de Milanese replay niet.
De oudere, bewaarde bronbestanden bevatten alleen de geprojecteerde
quote en staan daarom in het bewijs met nul oorspronkelijke quotes.
Nieuwe innames bewaren die oorspronkelijke respons wel.

## Opeenvolgende sessies doorrekenen

Geef per handelsdag de bewaarde `official.json.gz` en `trade.zip` door aan
`candidate-admission-window.mjs`. Een eerdere `trade-audit.json` kan ook
worden gebruikt. Geef een bestaande beursbevestiging zo nodig mee als
derde veld bij die sessie.

```sh
node scripts/history/candidate-admission-window.mjs CATALOG \
  DAG1/official.json.gz,DAG1/trade.zip DAG2/official.json.gz,DAG2/trade.zip
```

De proef van 27 en 30 november combineerde bewaarde JSON-audits voor de
eerste sessie met privé opgeslagen ZIP-bestanden voor de tweede. De tijdelijke
historie gaf 623 grafiekpunten voor Milaan en 472 voor Oslo, zonder
onbevestigde kandidaatstatus op die twee dagen. Een ZIP van 30 november
bij officieel bewijs voor 27 november werd geweigerd. De proef schrijft
geen grafiekbestanden naar de testsite.

## Historische pistes

Borsa Italiana stelt per instrument een officiële daglijst beschikbaar.
De openbare historische sectie bevat marktstatistieken en FTSE MIB-
overzichten. De gevonden openbare pagina's leveren geen afzonderlijke
daglijst voor de twintig open Orange Media-sessies. DataCedar biedt een
alternatieve historische feed, maar de geraadpleegde dekkings- en
rechtenpagina's geven geen kosteloze herpublicatietoestemming voor deze
bron. Er is geen account of betaald product geopend.
[Borsa Italiana daglijst](https://www.borsaitaliana.it/listino-ufficiale.htm) ·
[Borsa Italiana historisch overzicht](https://www.borsaitaliana.it/borsaitaliana/ufficio-stampa/dati-storici/dati-storici.en.htm) ·
[DataCedar-rechten](https://datacedar.com/data-rights)

De openbare Euronext-noteringspagina en overstapberichten van Capital
Tankers ondersteunen de oude MERK-identiteit. De gezochte laatste
segmentkoers blijft zonder zelfstandig, datumgebonden bewijs. De
twintig Orange Media-sessies houden hun eerdere status. De nieuwe
verzamelroute is geschikt om zulke hiaten bij toekomstige sessies te
verminderen. De bestaande bronrechtencontrole blijft de publicatie bepalen.
[Euronext oude notering](https://live.euronext.com/en/product/equities/MHY1096C1093-MERK/company-information)

EuroCTP vermeldt beide ISIN's in de samengestelde instrumentcatalogus.
Bij Orange Media vereist de detailpagina aanvaarding van voorwaarden
voordat de koersgegevens zichtbaar worden. Zonder die stap is er geen
nieuw gedateerd segmentbewijs aangetroffen. Het gepubliceerde beleid
beschrijft een licentie voor openbare weergave en sluit herdistributie
van de historische bestanden aan eindgebruikers uit onder de standaard
dataovereenkomst. Kosteloze openbare herpublicatie is niet vastgesteld.
[EuroCTP-beleid, §§ 4.7–4.8](https://cdn.auth.euroctp.eu/EuroCTP_Market_Data_Policy.pdf#page=8)

## Annuleringen en berichten over eerdere sessies

De ZIP-route controleert de publicatiedatum van het bestand. Een bericht
over een eerdere uitvoeringsdag wordt apart geregistreerd. De meerdaagse
proef houdt de betrokken eerdere notering onbevestigd totdat de correctie
is herleid. De ruwe dagbestanden blijven bewaard.

Een exact passend `CANC`-bericht voor een eerder gelezen transactie buiten
het orderboek trekt dat volume één keer af. Herhaalde berichten veranderen
het resultaat niet. Tegenstrijdige velden, wijzigingen en annuleringen die
de orderboekprijzen kunnen raken vragen verdere beoordeling per notering.
De gewone CSV-auditaanroep weigert een tegenstrijdig transactie-ID.
[Euronext velddefinitie](https://www.euronext.com/sites/default/files/euronext_cash_and_derivatives_markets_-_optiq_mdg_file_specifications_-_v1.1.0.pdf#page=56)

De drie sessies van 27 en 30 november en 1 december zijn opnieuw door de
bestaande tijdelijke archief- en grafiekroute verwerkt. De opgeslagen
[tellingen van de dagcontrole](../research/admission/2026-12-02/session-capture-replay.json)
bevatten het opgeloste BOHUS-bericht en het open Cadeler-bericht.

## Historische kalender Oslo 2020

Het officiële noteringsschema vermeldt de beursvrije dagen in een aparte
kolom. De kalender bevat tien beursvrije werkdagen en 252 handelsdagen.
8 april was een halve handelsdag. De bronverwijzing volgt nu het gekozen
kalenderjaar en, waar van toepassing, de bron van de halve dag.
[Officieel noteringsschema 2020](https://www.euronext.com/sites/default/files/2020-12/Deadlines%20admission%20to%20listing%202020%20%28Oslo%20B%C3%B8rs%2C%20Euronext%20Expand%29.pdf) ·
[Verslag halve handelsdag, 8 april 2020](https://www.finansavisen.no/nyheter/bors/2020/04/08/7516367/oslo-bors-faller-fra-start)

## Daguitersten met een dark-pooltransactie

De officiële daghoogste van Credem en daglaagste van Nordic Semiconductor
op 1 december komen ieder exact voor in een transactie met marktmechanisme
3 en benchmarkindicator `RFPT`. De vergelijking bewaart de orderboekuitersten
en de uitersten uit deze aparte transactieklasse. Alleen een exacte match
met de oorspronkelijke officiële dagwaarde kan de afwijking verklaren.
De bestaande identiteit-, volume-, laatste-transactie- en integriteitscontrole
blijft onderdeel van de sessiebeoordeling. De officiële bar wordt uit de
bewaarde oorspronkelijke respons overgenomen.
[Euronext RFPT-velddefinitie](https://connect.euronext.com/sites/default/files/it-documentation/optiq-mdg-messages-interface-specification-euronext-cash-and-derivatives-markets-external-v63623.pdf#page=207)

De nieuwe interne proef bevestigt op 1 december alle 604 kandidaatstatussen.
De oudere Cadeler-sessie van 30 november blijft in de meerdaagse proef
onbevestigd wegens het later gepubliceerde annuleringbericht. Een hernieuwde
opvraag van de historische dagrij veranderde de officiële OHLCV-waarden niet.
De rechten en historische toelatingsvoorwaarden blijven open.

## Correctieberichten uit een latere publicatie

De meerdaagse CLI gebruikt bij een oudere ZIP ook latere ZIP-bestanden
waarin berichten over die uitvoeringsdag voorkomen. Per aanvullend bestand
worden de eigen publicatiedatum en het CSV-schema gecontroleerd. Daarna
worden uitsluitend de regels voor de oudere uitvoeringsdag aan dezelfde
audit toegevoegd. Een annulering moet exact aan de oorspronkelijke transactie
passen. De bestaande onderverdeling van handelsmechanismen blijft gelden.
Herhaalde annuleringen verminderen het volume één keer.

De review behoudt een onbevestigde status als de gecorrigeerde tape en de
officiële dagrij verschillen. Bij Cadeler op 30 november is de koppeling
met het op 1 december gepubliceerde bericht bewezen. De opnieuw opgevraagde
officiële dagrij heeft nog hetzelfde volume. Het opgeslagen
[correctiebewijs](../research/admission/2026-12-02/cadeler-correction.json)
bevat de bronhashes en uitkomst. De ruwe dagbestanden staan buiten GitHub.
De regressietest maakt tijdelijke ZIP-bestanden met het bestaande
commandoregelprogramma `zip` en leest ze met `unzip`.

## Milanese historische kalenders 2017–2022

De bestaande kalender is uitgebreid met zes jaren. De getelde handelsdagen
zijn 254 in 2017, 252 in 2018, 252 in 2019, 255 in 2020, 256 in 2021 en
256 in 2022. Sluitingen die uitsluitend voor After Hours gelden, sluiten
de gewone aandelenhandel niet. De
[broncontrole](../research/admission/2026-12-02/historical-calendar-review.json)
bevat de oorspronkelijke PDF-hashes. De documenten voor 2021 en 2022 zijn
Borsa-publicaties die bij respectievelijk AITI en ASSIOM FOREX bewaard staan.


## Bestaande dagworkflow uitgebreid op 2 december

De twee kandidaatbeurzen lopen als afzonderlijke verzameljobs in
`approved-daily-session.yml`, naast de vijf operationele beurzen. Iedere
beurs gebruikt de laatst volledig afgesloten eigen kalendersessie.
`--reuse-reviewed` hergebruikt een volledige, eerder bevestigde dagcontrole
voor dezelfde catalogus. Onbevestigde dagen worden opnieuw onderzocht.

De job bewaart alleen de beperkte review-JSON als artifact. Het nieuwe
`archive-candidate-session-reviews.mjs` controleert sessie, catalogushash,
identiteiten, aantallen en bronhashes en schrijft
`research/admission/daily/YYYY-MM-DD/MIC.json`. Onbekende velden, ruwe
koersen en transacties komen niet in deze projectie. Een ontbrekend
marktresultaat wordt expliciet BLOCKED. Een fout bij één beurs laat de
andere archivering doorlopen. Geldig eerder bewijs wordt niet door een
ontbrekend bestand overschreven.

De kandidaatarchivering volgt pas na de bestaande testpublicatiestap,
ook wanneer die stap wordt overgeslagen of mislukt. Zo houdt zij de
operationele keten vrij. Bij nieuwe kandidaatbestanden voert dezelfde
volledige regressieworkflow de exacte nieuwe commit uit en bewaart
`candidate-regression-evidence`. De gewone publicatiestap behoudt
`approved-regression-evidence` en alle bestaande READY-voorwaarden.
Er is geen tweede publisher of scheduler toegevoegd.

De herbruikbare dagworkflow accepteert optioneel `candidates_only: true`.
Dit slaat de operationele collectie over en gebruikt dezelfde twee
kandidaatjobs en archivering. De bestaande default-branch-brug blijft
ongewijzigd en gebruikt normaal de volledige dagworkflow.

Ruwe kandidaatbronnen op een GitHub-runner zijn tijdelijk en komen niet
in artifacts of GitHub. Deze archivering bewaart uitsluitend de interne
dagbeoordeling. Zij levert geen blijvende kandidaatkoershistorie of
openbare publicatietoestemming. Voor een latere volledige herberekening
blijft de oorspronkelijke broninvoer nodig. De operationele historie
van de vijf toegelaten beurzen gebruikt het bestaande blijvende archief.

De Milanese kalender omvat nu ook 2013–2016, met respectievelijk 252,
252, 254 en 256 gewone handelsdagen. De vier oorspronkelijke
beursdocumenten zijn visueel gecontroleerd en hun hashes zijn toegevoegd
aan de bestaande kalenderbroncontrole. Daarmee is 2013–2027 aaneengesloten
gedekt. De voorwaarden voor toelating van Milaan en Oslo blijven gelden.

## Eerdere broncontrole Oslo 2019

Op 2 december is aanvullend gezocht naar de oorspronkelijke cashkalender
voor 2019. Het gevonden officiële Euronext-document is de kalender van
**Block MTF**, met Britse tijden. Het zegt dat zijn sluitingen de primaire
markten in het algemeen volgen. Die scope bewijst geen volledige,
datumgebonden Oslo-cashkalender. De migratiehandleiding v2.3.1, §3.1.1.5,
beschrijft het behoud van de lokale Oslo-kalender en de feestdagcategorieën,
maar is geen afzonderlijke kalenderbeslissing voor heel 2019.

De PDF-hashes zijn `2384b14b734e42786930cd982e419c275a58bec6efd6e380d5bb85d7830257bf`
voor Block MTF 2019 en
`e008ae870be27551be88139318526b0280e55b291166157cae56106f0288632d`
voor de migratiehandleiding. Een toenmalig E24-bericht van 16 april bevestigt
vervroegde sluiting op 17 april om 13.10 lokale tijd en de aansluitende
paassluitingen, op basis van DNB Markets. Deze secundaire bevestiging is
geen volledig primair jaarbesluit. Deze beoordeling is ingehaald door de hieronder vastgelegde oorspronkelijke beurskalenders.

[Euronext Block MTF 2019](https://www.euronext.com/sites/default/files/block_trading_holidays_2019.pdf) ·
[Oslo-migratiehandleiding](https://connect2.euronext.com/sites/default/files/it-documentation/Oslo_Bors_Migration%20Guidelines%20-%20v2.3.1_0.pdf#page=24) ·
[E24, 16 april 2019](https://e24.no/bors/nyheter/a/267770)


## Bevestigde historische Oslo-kalenders 2015–2019

De oorspronkelijke openingstijdenpagina van Oslo Børs is teruggevonden in het
webarchief. De archiefkopieën bevatten de specifieke cashkalenders met
respectievelijk 251, 253, 251, 249 en 249 handelsdagen. De officiële pagina
classificeert de woensdag voor Pasen als halve aandelenhandelsdag en bevestigt
ook 8 april 2020. De bestaande conservatieve verzameltijd blijft gelden.
Het [bronbewijs](../research/admission/2026-12-02/oslo-historical-calendar-review.json)
bevat de URL's, oorspronkelijke SHA-256-hashes en de kalenderbeslissingen.
