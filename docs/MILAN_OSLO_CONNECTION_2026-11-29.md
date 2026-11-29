# Milaan en Oslo — bronketen en historische dekking

## Ontwerp vóór implementatie

Basis d727df1, uitsluitend consolidation-20261116. De opdracht geeft
beursgegevens voorrang op nieuwe voorspellingen. De bestaande dagelijkse
onderzoeksjob wordt daarom tijdens deze bouwfase overgeslagen via één
vastgelegde fase-instelling. Bestaande voorspellingen blijven bewaard.

De selectie omvat 360 Milanese en 244 Oslo-ondernemingen. Op 29 november zijn
alle 604 officiële dagtabellen voor 27 november en bijbehorende quote-identiteiten
opgevraagd. Voor Oslo matchen alle 244 identiteiten en NOK-valuta's. Het
officiële transactiebestand bevat voor die selectie 233 verhandelde listings.
De dagtabel en een expliciete oudere laatste transactie bevestigen de overige
elf no-trade-gevallen. Ook het volledige Milanese transactiebestand is
opgehaald. De bestaande CSV-auditor wordt hergebruikt.

De bestaande auditor laat gedetailleerde vergelijking alleen voor Milaan toe.
Maak de identiteit-, valuta-, transactie-ID- en OHLC-volumevergelijking ook voor
Oslo bruikbaar. De laatste-tien-minuten-VWAP-analyse blijft uitsluitend voor
Milaan beschikbaar. Oslo krijgt geen gekopieerde Milanese sluitingsdefinitie.

Een herhaalbare bronreview gebruikt de bestaande collector en archiver met
exact gevalideerde kandidaatregisters en gehashte bronwaarnemingen. Dit voltooit
de technische Oslo-route in dezelfde keten als Milaan. Activering vereist
afzonderlijke toelating; een replay in tijdelijke opslag geeft geen bronrecht.

Meet de bestaande eigen historie-opslag voor ieder van de 604 geselecteerde
bedrijven. Gebruik exacte MIC/ISIN/symbool/valuta. Een oudste beschikbare koers
bewijst geen eerste noteringsdatum. Geef volledige positieve OHLCV, ontbrekende
identiteitskoppelingen, bronconflicten en onbekende noteringsstart afzonderlijk
weer. Haal geen nieuw betaald abonnement of handelsaccount op.

De MiFID-transactiebestanden hebben eigen gratis voorwaarden voor gebruik en
voorwaardelijke verspreiding. De actuele ESMA-Q&A's 1553 en 1554 en de
Euronext-voorwaarden worden naast de eerdere EMDA-review gelegd. Dat is geen
automatische toestemming voor het afzonderlijke historische AJAX-endpoint.
Een laatste transactie en de officiële slotreferentie kunnen verschillen.
Alleen werkelijke overeenstemming telt als bevestiging.

## Acceptatie en rollback

Replay beide complete kandidaatregisters via broncontrole, bestaande collector,
centrale archiver en grafiekprojectie in tijdelijke opslag. Herhaling moet
idempotent zijn. Verkeerde MIC/valuta, wijziging van bronbytes, ontbrekende
sessies, dubbele of conflicterende transacties en onjuiste no-trade-besluiten
moeten blokkeren. Voer de bestaande regressies, historietests, codeaudit,
onderzoekstests en Paris-selectiecontrole uit. De vijf bestaande operationele
contracten blijven 899 bedrijven omvatten totdat nieuwe bronnen zelfstandig
zijn toegelaten. Software rollback naar d727df1 behoudt alle koersarchieven.

## Uitgevoerd en gemeten

De herhaalbare bronreview staat in `scripts/history/candidate-session-review.mjs`.
De gecomprimeerde officiële dagtabellen, transactiebestand-audit, SHA-256-bewijs,
volledige kandidaat-replay en historische dekkingslijst staan per beurs onder
`research/connection/2026-11-29/`. `test-candidate-session-review.mjs` herhaalt
beide volledige registers zonder netwerk, archiveert naar tijdelijke opslag,
controleert idempotentie en projecteert de werkelijk bevestigde grafiekpunten.
Bronbytes, verkeerde valuta, foutieve quote-tijd en gewijzigde parserprojecties
worden geweigerd. De bestaande vijf contracten worden daarbij niet geactiveerd
of veranderd. De CSV-auditor ondersteunt Oslo zonder de Milanese VWAP-definitie.

| Controle | Oslo | Milaan |
| --- | ---: | ---: |
| Geselecteerde bedrijven en quote-identiteiten | 244 | 360 |
| Officiële bronfouten | 0 | 0 |
| Verhandelde bedrijven op 27 november | 233 | 315 |
| Bevestigd volume | 233 | 314 |
| Bevestigde laatste transactieprijs | 233 | 315 |
| Bevestigd zonder handel | 11 | 45 |
| Nog onbevestigd in collector | 0 | 2 |
| Bestaande historiekoppelingen met volledige OHLCV-dagen | 238 | 356 |
| Volledige waargenomen OHLCV-dagen in bestaande opslag | 690893 | 1080014 |
| Volledigheid vanaf eerste notering bewezen | nee | nee |

Historie is een inventarisatie van reeds bestaande eigen opslag. Dat is geen
nieuwe openbare import, bewijs van dagelijkse kalenderdekking of toestemming
om alle bestaande providergegevens opnieuw te verspreiden. De oudste
waarneming is geen automatisch bevestigde eerste notering. Per reeks zijn
identiteit, bron, hash, aantal volledige dagen en eerste/laatste datum bewaard.
`audit-candidate-retained-history.mjs` kan deze read-only audit herhalen met een
manifest en uitvoermap. Er wordt niets naar de Worker geschreven.

Twee Milanese verschillen blijven expliciet open:

- UCG: dagtabelvolume 7111972, volledig geselecteerd tapevolume 7111143.
  Het verschil is 829 aandelen. Geen gevonden dubbele transactie-ID's.
- SOM: officieel laag 23,5, orderboeklaag 23,6. De drie dark-transacties
  omvatten twee uitvoeringen op 23,5. Dit verklaart een mogelijke
  mechanismedefinitie, maar verleent geen algemene automatische acceptatieregel.

Vijf Milanese slotreferenties verschillen van de laatste uitgevoerde
transactie. De officiële slotreferentie blijft intact. Laatste transactie,
slotreferentie en VWAP blijven afzonderlijke begrippen.

## Gratis bron en publicatie: precieze afbakening

Onderzochte primaire bronnen:

- https://marketdata.euronext.com/data-reporting-service/trades-file
- https://www.euronext.com/sites/default/files/stld/terms_and_conditions_for_delayed_data.pdf
- https://www.esma.europa.eu/publications-data/questions-answers/1553
- https://www.esma.europa.eu/publications-data/questions-answers/1554

De MiFID-bestanden voor MIL en OSL zijn daadwerkelijk zonder account opgehaald.
De actuele Euronext-pagina biedt gratis vertraagde bestanden en omschrijft
voorwaarden voor hergebruik en verspreiding. Onder meer bronvermelding en een
voorgeschreven disclaimer spelen een rol. De voorwaarden onderscheiden gratis
verspreiding van verspreiding tegen betaling en commercieel voordeel. ESMA
Q&A 1553 beschrijft de grenzen aan beperkingen op gratis vertraagde verspreiding.
De aparte historische AJAX-tabellen en historie die vanuit oudere leveranciers
is opgeslagen vallen daarmee niet automatisch onder dezelfde bewezen scope.
Dit is dus geen conclusie dat alle gratis publicatie onmogelijk is, of dat
voor ieder afzonderlijk gegeven altijd schriftelijke toestemming nodig is.

De volgende bronstap is het exacte toepassingsgebied voor de historische
bronroute vaststellen en/of een dagelijkse tape-route met de bijbehorende
attributievoorwaarden volledig afmaken. De lange geschiedenis vereist ook
startnoteringen, opvolgende ISIN's en ontbrekende jaren per bedrijf. De
operationele toelatingscontrole blijft hiervoor staan. Het technische Oslo-
bronregister is bijgewerkt naar de daadwerkelijk geteste officiële route.
De oude 294-symbolen-preflight geldt niet meer als toelating van deze 244.

## Product en planning

Voorbereide beurzen tonen een doorzoekbaar bedrijvenregister met Bedrijf,
Ticker en ISIN. De lege opening/slot/status-kolommen uit de aangeleverde
screenshot zijn verwijderd. Actieve beurzen behouden hun koerstabel.
Het statusoverzicht gebruikt de nieuwe gehashte bronproeven en historische
dekkingsaantallen. Nieuwe voorspellingsverwerking staat tijdens MARKET_DATA
uit via `data/development-phase.json`; dagelijkse koersen, opslag en
publicatie blijven in de workflow actief.
