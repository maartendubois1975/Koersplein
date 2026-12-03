# Koersplein ontwikkeloverdracht

## Actueel checkpoint — 3 december 2026

Vers onderzoek en herstel van de historiebrug staan op de ontwikkelbranch.
De zes opnieuw getoetste archiefresponsen kwamen exact overeen met de
eerdere bronhashes. De hercontrole bevestigt vier conflicterende
aansluitdagen, met bredere afwijkingen bij NOD en SCATC, en telt 87
complete officiële rijen ná de betwiste aansluitdagen. Geen van die rijen
is stilzwijgend aangehecht. Voor GAIN en CREG levert de huidige beursbron
alleen latere referentierijen, geen onafhankelijke bevestiging van de 396
eerder open sessies. Een ontbrekende beursrij kan nu wel worden aangevuld
uit reeds onafhankelijk geverifieerd dagbewijs; tegenstrijdige rijen
blijven geblokkeerd en worden apart geteld.
[Bronbewijs, rechten en replay](../research/admission/2026-12-03/README.md).

De [dagworkflow van 2 december](https://github.com/maartendubois1975/Koersplein/actions/runs/46944881910)
is geslaagd. De 705 bronnen zijn gearchiveerd op `abdd1e8`; de
kandidaatdagreviews zijn opgeslagen op `683eabb`. Milaan heeft vier
onbevestigde kandidaatstatussen, Oslo nul. Render meldt `683eabb` live;
de projectverifier bevestigde `HISTORY_TEST_PASSED` en de hashes van de
vijf openbare dagbestanden. Voor dit nieuwe onderzoek is geen extra
Render-publicatie gestart. De toelatingsstatus van beide beurzen en
de vijf operationele registers blijven ongewijzigd.

De volledige lokale `npm test` en `npm run history:test` slaagden.
`npm run audit:codebase` gaf nul fouten en de bestaande brondiversiteits-
waarschuwing voor Oslo. De zes bronproeven zijn reproduceerbaar met de
controle in het onderzoeksdossier.

Volgende onafhankelijke stap: zoek datumgebonden officiële controlegegevens
voor de zestien betwiste overlapdagen over vier noteringen. Beoordeel daarna
ook de vier afzonderlijke open Milanese dagstatussen van 2 december. Houd
de routes voor historische datarechten en vertraagde transactiedata
gescheiden; geen kandidaatkoersen publiceren zonder passend bewijs.

## Vorig checkpoint — 2 december 2026

Werk uitsluitend op `consolidation-20261116`. Lees eerst de actuele
GitHub-head en [AGENTS.md](../AGENTS.md). De vaste uitvoering blijft de
bestaande `European staging daily refresh`-brug met de herbruikbare
`approved-daily-session.yml`. Er zijn geen nieuwe schedulers of publishers.
De centrale ChatGPT-ontwikkelopdracht is dezelfde bestaande taak.

### Gebouwd en getest

Softwarecommit [226eec0](https://github.com/maartendubois1975/Koersplein/commit/226eec07de0ef182c291763a42460c30fe2ab33d)
voegt onafhankelijke kandidaatverzameljobs voor Milaan en Oslo toe aan de
dagworkflow. De normale collector en archief-CLI zijn lokaal uitgevoerd.
De bestaande bevestigde dagcontroles voor 1 december zijn hergebruikt.
De twee beperkte dagreviews zijn met [7e91bf1](https://github.com/maartendubois1975/Koersplein/commit/7e91bf1e6e1ba085b8d5716fe8a3c4ac2e068c29)
vastgelegd in `research/admission/daily/2026-12-01/`.
Er zijn geen bronprijzen opnieuw opgehaald voor dit hergebruik.

| Kandidaatbeurs | Ondernemingen | Verhandeld | Geen handel | Onbevestigd |
| --- | ---: | ---: | ---: | ---: |
| Milaan | 360 | 308 | 52 | 0 |
| Oslo | 244 | 230 | 14 | 0 |

`--reuse-reviewed` hergebruikt volledige dagreviews met dezelfde
catalogushash. De archivering controleert identiteit, sessie, aantallen
en bronhashes en exporteert alleen toegestane reviewvelden. Ruwe
kandidaatkoersen en tapes staan buiten de checkout. Runnerbronnen zijn
tijdelijk en worden niet als artifact bewaard. Deze dagarchivering is
geen blijvende kandidaatkoershistorie of openbare publicatietoestemming.

`candidate-collect` blokkeert de vijf operationele beurzen niet.
`candidate-archive` volgt na de bestaande publicatiestap, ook als die
mislukt of wordt overgeslagen. Een gewijzigde kandidaatcommit krijgt
dezelfde volledige regressie, met artifact `candidate-regression-evidence`.
De operationele publisher behoudt `approved-regression-evidence` en de
bestaande exacte-commit- en READY-voorwaarden. `candidates_only: true`
gebruikt dezelfde workflow voor alleen kandidaatwerk.

De nieuwe geplande kandidaatjobs zijn nog niet in een echte dagrun
geverifieerd. De GitHub-koppeling kan hier geen workflow dispatchen en er
is geen aangemelde GitHub CLI. De lokale normale aanroepen en GitHub-
regressie zijn uitgevoerd. Controleer bij de eerste geplande dagrun
`candidate-collect`, `candidate-archive` en `candidate-regression` en gebruik
daarna hun permanente resultaat. Zie [de bestaande verzamelroute](MILAN_OSLO_CANDIDATE_COLLECTION_2026-12-01.md).

Milanese kalenderjaren 2013–2016 zijn toegevoegd op grond van vier visueel
gecontroleerde oorspronkelijke Borsa Italiana-documenten. Zij bevatten
252, 252, 254 en 256 gewone handelsdagen, samen 1.014. Daarmee is
2013–2027 aaneengesloten gedekt. De zes eerder verwerkte jaren 2017–2022
blijven geldig. Alleen sluitingen van de gewone aandelenhandel sluiten
een cashsessie. After Hours-sluitingen zijn afzonderlijk herkend.
[Kalenderbroncontrole met oorspronkelijke hashes](../research/admission/2026-12-02/historical-calendar-review.json).
Oslo heeft nu historische kalenderdekking vanaf 2015. De door Oslo Børs
zelf gepubliceerde kalenders uit het webarchief bevestigen voor 2015–2019
samen 1.253 handelsdagen, inclusief vijf halve handelsdagen. Dezelfde bron
bevestigt de halve handelsdag van 8 april 2020. Jaren vóór 2015 blijven
onbekend. [Oorspronkelijke beursbronnen en hashes](../research/admission/2026-12-02/oslo-historical-calendar-review.json).

Lokaal zijn `npm test`, `audit:codebase`, `history:test`, alle researchtests
en de read-only Parijsselectiecontrole geslaagd. De code-audit had nul
fouten. De volledige [GitHub-regressie 46886551533](https://github.com/maartendubois1975/Koersplein/actions/runs/46886551533)
is geslaagd en geeft `TEST_PUBLICATION_EVIDENCE READY` voor exact
`7e91bf1e6e1ba085b8d5716fe8a3c4ac2e068c29`. Gebruik dit bewijs opnieuw.

### Operationele gegevens en publicatie

De vijf toegelaten beurzen bevatten 899 ondernemingen. De dag van
1 december is blijvend gearchiveerd. Er zijn 718 verhandelde ondernemingen,
173 zonder handel en acht expliciet onbevestigde gevallen. Behoud de
bestaande registers, historie en bevroren voorspellingen.
`data/development-phase.json` houdt nieuwe voorspellingverwerking uit.
De contracten staan in [company-register-contracts.json](../data/company-register-contracts.json)
en de bronroutes in [market-source-registry.json](../data/market-source-registry.json).

De testsite publiceert nu exact `7e91bf1e6e1ba085b8d5716fe8a3c4ac2e068c29`
onder Render-deployment `dep-dc81d7m7bikc73f9ui7g`. De livegang is op
2 december om 14:17 Nederlandse tijd gecontroleerd met de bestaande
verifier. Die bevestigde `HISTORY_TEST_PASSED`, het exacte commitbewijs,
register-, kalender- en eventhashes en de exacte vijf dagbestandhashes
voor 899 ondernemingen. Het [livebewijs](../research/admission/2026-12-02/live-verification.json)
bevat die uitkomst. De bronpin en de daadwerkelijke Render-checkout waren
identiek aan het geslaagde GitHub-bewijs. Er is één deploy gestart via de
bestaande koppeling. De build duurde ongeveer vijftien minuten.

De laatste checkpointwijziging bevat alleen overdracht, onderzoeksnotities
en het geverifieerde livebewijs. Dat vormt geen nieuwe softwareversie die
opnieuw gepubliceerd moet worden. De live software-SHA hierboven blijft
de precieze publicatie-identiteit.

### Historische grafieken uit het GitHub-archief

De bestaande testpublisher kan de al gepubliceerde eigenaarshistorie nu rechtstreeks
uit een gecontroleerd GitHub-archief lezen. De [bronbeoordeling](../research/admission/2026-12-02/retained-chart-archive.json)
legt 705 bestaande bronreeksen en 3.543.173 koersrecords per identiteit vast,
inclusief de SHA-256 van de oorspronkelijke bytes. De manifestkoppelingen, valuta,
historiereeksen en voorgangergrenzen worden opnieuw gecontroleerd. De ruwe bytes
bewaren ook referentierijen die de bestaande grafiekfilters uitsluiten. Dagarchief,
grafiekmerge en bevroren voorspellingen behouden hun bestaande gegevensbronnen.

De lokale volledige offline replay publiceerde 792 historische bestanden voor
Brussel, Parijs, Dublin en Lissabon, met 28 expliciet ongekoppelde identiteiten.
De 820 dekkingsresultaten kwamen overeen met de live build. Eén live
bronbestand per beurs kwam ook byte voor byte overeen. Amsterdam gebruikt
reeds zijn bestaande GitHub-archief. De regressie controleert dat gewijzigde
bronbytes de eerder gegenereerde publicatie intact laten.

De [GitHub-regressie 46899313836](https://github.com/maartendubois1975/Koersplein/actions/runs/46899313836)
voor implementatiecommit `623c39c` is geslaagd.

De bestaande dagworkflow legt de 705 bronbestanden in één fast-forward commit
vast na de reguliere dagarchivering, zodra de offline replay geslaagd is. De
bestaande GitHub-regressie herhaalt die replay voor de exacte publicatiecommit.
Zolang de archiefcommit ontbreekt, gebruikt de testbuild zijn bestaande route.
Controleer de archiefcommit en exacte livegang afzonderlijk. Dit blok levert geen
nieuwe beoordeling van bronrechten voor Milaan of Oslo.

### Aansluiting van de kandidaathistorie tot 1 december

De [historiecontrole](../research/admission/2026-12-02/candidate-history-bridge.json)
beoordeelt alle 604 kandidaatidentiteiten. Voor 594 waren de oorspronkelijke
archiefbytes en een nieuwe Euronext-reeks beschikbaar. De replay valideert
de bronhashes, valuta en noteringsidentiteit en vergelijkt de laatste
overlappende OHLCV-dag, inclusief volume. Ze controleert de latere sessies
tegen de beurskalender en het eerder bevestigde dagbestand van 27 november.

| Beurs | Venster gedekt | Venster met open sessies | Afwijking op de overlap | Geen bestaande archiefreeks |
| --- | ---: | ---: | ---: | ---: |
| Milaan | 193 | 161 | 2 | 4 |
| Oslo | 197 | 39 | 2 | 6 |

Bij de 590 overgangen met een aansluitende overlap bevat de replay 13.930
volledige nieuwe OHLCV-waarnemingen, waarvan 534 ook overeenkomen met het
dagarchief. 150 sessies zijn als geen handel bevestigd. Van de 1.920
ontbrekende bevestigingen zijn er 1.910 uitsluitend referentierijen zonder
volume. Daarnaast blijven UCG en SOM op 27 november in deze replay apart
onbevestigd, volgens het gebruikte dagbestand per notering. Bij CGF, UBA,
NOD en SCATC is de overgang geblokkeerd wegens koers- of volumeverschillen.

GAIN en CREG hebben ieder een recente primaire instrumentpagina die een
referentiekoers en nul contracten voor de weergegeven sessie toont. Dat
bewijst geen historische schorsing of periode zonder handel. Hun 396
onbevestigde dagen blijven open. [GAIN](https://www.borsaitaliana.it/borsa/azioni/scheda/IT0005672461-EXGM.html?lang=it) ·
[CREG](https://www.borsaitaliana.it/borsa/azioni/scheda/IT0005408593-EXGM.html?lang=it)

Herhaal de beoordeling met `node scripts/history/review-candidate-refresh.mjs
2026-12-01 OFFICIËLE_BRONMAP ARCHIEFBRONMAP`. Gebruik voor de bronmappen de
uitvoer van `fetch-candidate-refresh.mjs` en de map `raw` van de bestaande
`audit-candidate-retained-history.mjs`. De exacte bronbytes moeten overeenkomen
met het oorspronkelijke archief. De uitgevoerde tweede lokale replay geeft
dezelfde inhoud. GitHub bewaart status, data en hashes. De bronprijzen
blijven buiten de checkout. Er is geen kandidaatkoers gearchiveerd voor
publicatie en de technische dekking verleent geen bronrechten.

### Open inhoudelijk werk en eerste hervattingsstap

Volg voor de vijf operationele beurzen de geplande archiefcommit en exacte
Render-livegang. Het eerstvolgende onafhankelijke blok onderzoekt de vier
overlapconflicten en de ontbrekende sessiestatussen uit de kandidaatcontrole,
beginnend bij de 396 referentiesessies van GAIN en CREG en de bewaarde
voorgangergrenzen. Bij de operationele beurzen loopt het blok voor blijvende
historische opslag en publicatie via het bestaande GitHub-archief. De huidige testbuild haalt
nog veel historische grafieken uit het bestaande openbare eigenaararchief
op. Deze build duurde ruim vijftien minuten. Eén gecontroleerde read-only
bronaanvraag slaagde met HTTP 200 in 7,1 seconden. Dit bewijst bereikbaarheid,
maar geen exacte oorzaak voor alle bouwtijd. Het is wel een bestaande
externe afhankelijkheid in de publicatiestap.

Breid de bestaande retained-history-review en canonieke archiefroute uit
voor de overige vijfbeurzenhistorie. Bewaar oorspronkelijke bronhashes,
identiteiten, valuta, voorgangergrenzen en uitgesloten referentierijen.
Behoud alle bestaande geldige koersdagen en bevroren voorspellingen.
Laat de bestaande publisher pas per notering volledig uit GitHub publiceren
als de vereiste brondekking en inhoudelijke controles slagen. Verwijder geen
bestaande historie om een build sneller te maken. Hergebruik dezelfde
archief- en grafieksoftware voor de verdere Milanese en Oslo-historie.
Publiceer kandidaatgeschiedenis pas met bewezen toelating en bronrechten.

Onderzoek daarnaast het officiële Cadeler-volume van
30 november na de op 1 december gepubliceerde annulering. Het bericht is
exact aan de oorspronkelijke transactie gekoppeld en één keer verwerkt.
De opnieuw opgevraagde officiële historische rij behield echter hetzelfde
volume. De meerdaagse replay houdt die oudere candle daarom onbevestigd.
Prijsvelden zijn gelijk gebleven. [Gerichte correctieproef](../research/admission/2026-12-02/cadeler-correction.json).
Als hiervoor geen nieuwe primaire bron beschikbaar is, pak direct het
volgende onafhankelijke historische of rechtenvraagstuk op.

De twintig oudere Orange Media-hiaten, historische voorgangeridentiteiten
en kosteloze openbare publicatierechten blijven open. Bewijs voor de
huidige noteringsidentiteit bewijst geen volledige voorgangerhistorie.
De tien eerder ontbrekende huidige historische koppelingen zijn hersteld.
Gebruik dat bestaande onderzoek. De drie sessies van 27 en 30 november
en 1 december leverden 931 tijdelijke Milanese en 701 Oslo-grafiekpunten.
[Dagcontrole](../research/admission/2026-12-02/session-capture-replay.json),
[Milaan](../research/admission/2026-12-02/milan-window.json),
[Oslo](../research/admission/2026-12-02/oslo-window.json).

De RFPT-transacties bevestigen de officiële daghoogste van Credem en de
daglaagste van Nordic Semiconductor op 1 december. De officiële waarden
blijven intact. De orderboekvelden en aanvullende bronbevestiging zijn
apart bewaard. Het exacte BOHUS-annuleringsbericht is verwerkt. Overige
tegenstrijdige transactieberichten blokkeren uitsluitend de betrokken notering.

Milaan en Oslo blijven kandidaten totdat alle toelatingsvoorwaarden,
inclusief volledige historie en passende kosteloze gebruiks- en
publicatierechten, bewezen zijn. Maak onderscheid tussen interne
verwerking, vertraagde marktdata en openbare historische herpublicatie.
Na hun operationele aansluiting volgen de overige Europese beurzen,
Amerikaanse beurzen, volledige historie en daarna modelontwikkeling.

### Duurzaam hervatten

De centrale automatische opdracht is bijgewerkt voor de nieuwe dagreviews
en het kandidaatregressieartifact en houdt hetzelfde uurschema. De twee laatste
op 2 december om 13:12 en 14:08 Nederlandse tijd afgeronde uitvoeringen
leverden alleen status en geen nieuw bouwresultaat op. Een promptwijziging bewijst geen
herstelde onderzoekuitvoering. De dagelijkse dataverwerking loopt daarom
via de bestaande GitHub Actions-infrastructuur. Blijf inhoudelijk bouwen
en onderzoek doen met de beschikbare uitvoering en koppelingen.

Deze overdracht vervangt de opeengestapelde oude uitvoeropdrachten voor
vervallen branches en eerdere voorspellingsblokken. De volledige
[voorgeschiedenis](https://github.com/maartendubois1975/Koersplein/blob/7e91bf1e6e1ba085b8d5716fe8a3c4ac2e068c29/docs/AMSTERDAM_EXECUTION_STATE.md)
blijft in GitHub bewaard. Voeg alleen actuele resultaten en de volgende
concrete onafhankelijke stap toe. Bewaar substantiële bronbewijzen bij hun
bestaande dossier en bescherm de branch met fast-forward of verwachte head.
