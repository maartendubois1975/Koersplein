# Koersplein ontwikkeloverdracht

## Actueel checkpoint — 21 december 2026, intern gebruik en oude Europese historie

De eigenaar heeft verkoop laten vervallen. Uitsluitend intern gebruik. De vaste cloudopdracht is aangepast zonder planningswijziging. Geen verkoop- of overdrachtsonderzoek. Bewijs voor toepasselijke toegang en interne bewaring blijft nodig. De bestaande archiefcontrole vraagt geen verkooprecht. Geen bedrijfsfilter, uitrol, aanpassingen aan dagketen, registers of voorspellingen.

Basis 266314bc, regressie 50728277380 geslaagd. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. De sessie van 21 december is nog niet gesloten.

node scripts/research/internal-europe-history.mjs leest de bestaande openbare Koersplein-index en de twee kleinste exact gekoppelde reeksen per beschikbare markt met GET. Bewijs in research/admission/2026-12-21/internal-europe-history.json. Alle 31 huidige catalogi, 7032 regels, 6359 exacte indexkoppelingen, 572 identiteitsvragen en 101 afwezig. Athene, Warschau en IJsland hebben geen exacte koppeling bij deze toets. De oudere telling 6984 van 7104 gebruikte andere catalogi en liet symboolkoppelingen toe. Dit verschil bewijst geen gegevensverlies.

Van 56 steekproeven uit 28 markten zijn 42 leesbaar. 12 reeksen met 2128 dagregels voldoen aan structuur, eenheid en positief volume. 19 volumevragen, 4 valutavragen, 7 problemen met dagregels en 14 leesfouten. Geen bewijs voor officiële openings- of slotdefinities. Geen extrapolatie naar hele beurzen.

De vijf bestaande registers bevatten 1461 geverifieerde paren over 17 en 18 december. De brede replay koppelt 1417 daarvan aan actuele lijsten. Van die 1417 ontbreken bij 1408 sluitende valuta-overeenkomsten met de oudere catalogus en bij 9 een exacte oude lijn. Geen samenvoeging, 0 nieuwe paren en 0 nieuwe operationele markten. Hervat met gedateerde eenheidsbewijzen voor de vijf markten en batchgewijze controle van de oude opslagsleutels van Warschau, Athene en IJsland. Gebruik nooit enkel het symbool om historische reeksen toe te wijzen. Geef beschikbare officiële dagbestanden voor de 26 overige markten voorrang.

Geslaagd voor npm test, history:test, 139 onderzoekstests, beide Praagse Python-suites, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 21 december 2026, Zagreb en Ljubljana inclusief XZAP en XLJM

Basis 52e3e3b5, regressie 50718901785 geslaagd. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen uitrol of wijzigingen aan planning, dagketen, registers of voorspellingen.

node scripts/research/adriatic-replay.mjs /tmp/se72 /tmp/ac81 /tmp/xt101 /tmp/xt101/lj controleerde 657 bestaande besloten CSV-bestanden tegen de URL en SHA-256 uit de drie manifesten van 14 december. De mappen zijn tijdelijke invoer. Gebruik bij herhaling uitsluitend geautoriseerde kopieën. Resultaat zonder prijzen in research/admission/2026-12-21/adriatic-replay.json. regional-wide rapporteert dezelfde uitsplitsing per handelslijn voor XZAG en XLJU. Alleen de door regionalList ondersteunde gewone aandelen en handelsmodellen. Geen bedrijfsfilter.

| MIC | Bestanden tot 11 december | Vanaf 2026 | Unieke lijnen | Paren te bewijzen | Nulvolume te controleren | Nieuw opgeslagen |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| XZAG | 89 | 10 augustus | 71 | 2951 | 3127 | 0 |
| XLJU | 90 | 10 augustus | 17 | 1002 | 528 | 0 |
| XZAP | 238 | 2 januari | 4 | 62 | 652 | 0 |
| XLJM | 240 | 5 januari | 38 | 181 | 2595 | 0 |

Binnen de gemeten periode ontbreken geen dagbestanden volgens de XZAG- en XLJU-kalenders. Drie XZAG-dagregels vallen buiten de huidige catalogus. Gebruik bij herstel de gedateerde beurslijst. XZAP en XLJM hebben in deze controle geen onafhankelijke catalogus of kalender. Verschillen tussen opeenvolgende bestanden bewijzen geen toelating of beëindiging. Geen bevestigde handelsloosheid. Geen nieuwe archiefdekking of operationele activering.

Voor 17 en 18 december ontbreken hier toegestane bestanden. 21 december nog niet afgesloten. XZAG en XLJU missen bewijs voor automatisch ophalen en duurzame zakelijke bewaring. Ook de groeimarkten hebben geen vrijgegeven opslagroute. Hervat met een kosteloze bron met aantoonbare zakelijke bewaring en officiële openings- en slotdefinitie. Verwerk eerst nieuwe sessies en herhaal deze historische proef alleen bij gewijzigd bewijs of code.

Geslaagd voor npm test, history:test, 138 onderzoekstests, beide Praagse Python-suites, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 21 december 2026, Warschau en Zürich

Basis ea4d8d16, regressie 50705440793 geslaagd. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen uitrol, wijzigingen aan dagketen, planning, registers of voorspellingen. Voor 21 december is nog geen afgesloten sessie beschikbaar.

De besloten controle in market-wide-sessions.mjs houdt dubbele ISIN’s in de GPW- en SIX-catalogi per betrokken notering apart. Elke ongekoppelde bronregel telt eenmaal mee onder evidence.gaps wegens ongeldige ISIN, onbekende ISIN, dubbel bronaanbod of onzekere catalogusidentiteit. Voor SIX worden dezelfde maandbytes binnen één uitvoering eenmaal gedecodeerd. Per sessie blijven bronbewijs, kalender en catalogus verplicht. Lever voor 17 en 18 december ieder een eigen sessiebewijs met dezelfde bestandshash bij een gedeeld maandbestand. Ontbrekende vereiste kolommen blokkeren de invoer. Afwijkend of leeg SIX-segment gaat naar SEGMENT_REVIEW.

Synthetische proef met 394 XWAR- en 445 XSWX-regels. Eén extra dubbele GPW-regel laat 393 andere regels controleerbaar. Bij SIX zijn twee sessies, een gewijzigde buffer en een segmentconflict getest. Beide markten blijven gedeeltelijk aangesloten. Geen bewijs voor automatische toegang en zakelijke bewaring, geen nieuwe officiële paren of gedekte noteringen. Werkelijke hiaten op 17 en 18 december blijven onbekend. Xetra Daily Statistics valt als betaald product af. Hervat met dezelfde uitsplitsing voor de Adriatische dagbestanden XZAG en XLJU en benut aantoonbaar toegestane officiële bestanden zodra beschikbaar.

Geslaagd voor npm test, history:test, 137 onderzoekstests, beide Praagse Python-suites, audit:codebase, archiefverificatie en exportcontrole Parijs. Geen official.json.gz voor de eerdere kandidaatfout in de werkruimte.

## Actueel checkpoint — 21 december 2026, Xetra en Frankfurt

Basis 0596a3ac, regressie 50692552844 geslaagd. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen nieuwe official.json.gz voor Milaan en Oslo. Harde controles blijven staan. Geen uitrol of wijzigingen aan planning, dagketen of voorspellingen.

scripts/research/t7-wide.mjs leest beide officiële T7-bestanden zonder bedrijfs- of hoofdnoteringsfilter. Bron en SHA-256 van de uitgepakte bestanden staan in research/admission/2026-12-21/t7-wide.json. Alleen type CS verwerkt. XETR 1745 regels waarvan 3 met identiteitsvraag, XFRA 14609 waarvan 2 met identiteitsvraag. De 1743 gedeelde ISIN’s blijven gescheiden. changes op XFRA van 15 naar 21 december gaf op instrument-ID 25 nieuwe, 6 gewijzigde, 14578 gelijke en 31 afwezige regels. Afwezigheid bevestigt geen beëindiging.

checkPrints koppelt uitsluitend eenduidige XETR EUR-regels aan de bestaande transactiecontrole. Synthetisch getest. De referentiebestanden bevatten geen officiële openings- en slotparen. Voor beide markten 0 nieuwe paren, geen nieuwe dekking en ontbrekende sessies niet meetbaar. 21 december nog niet afgesloten. Hervat met officiële dagbestanden voor 17 en 18 december voor beide markten zodra velddefinities, automatische toegang en duurzame zakelijke opslag vaststaan. Vergelijk volgende T7-lijsten met 21 december en houd andere instrumenttypen apart.

Geslaagd voor npm test, history:test, 137 onderzoekstests, test_prague_daily.py, test_prague_universe.py, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 21 december 2026, zeven Euronext-markten vóór bedrijfsselectie

Basis 7ae15103, regressie 50679473069 geslaagd. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen nieuwe official.json.gz voor de kandidaatfout. Geen uitrol of wijziging aan dagelijkse verwerking, voorspellingen of registers.

De gedeelde controle scripts/research/euronext-wide.mjs leest de besloten detailrapporten en de bijbehorende .summary.json via validateDetail en pendingTapes. De uitkomst staat in research/admission/2026-12-21/euronext-wide.json. Gebruikte bestanden Seven-20261217.json, Four-20261218.json, Two-20261218.json en Oslo-20261218.json. De bestaande ZIP-bestanden zijn verwijderd in eerdere rondes. Geen nieuwe download of aanname dat een transactieprijs de officiële opening of sluiting is.

Op 17 en 18 december per dag 1721 catalogusregels, 1469 exacte MIC/ISIN-koppelingen met de rapporten. Buiten selectie zonder overeenkomst op ISIN en daarvan gescheiden een andere MIC bij dezelfde ISIN, respectievelijk Amsterdam 0/0, Brussel 0/0, Dublin 8/12, Lissabon 14/0, Milaan 47/1, Oslo 55/1 en Parijs 114/0. Ook 34 rapportregels per dag zonder exacte cataloguskoppeling. Deze verschillen bewijzen geen ontbrekende koersen.

Bij een volgende toegestane interne EQUITIES-controle vóór verwijdering van de tijdelijke bestanden de detailrapporten als argumenten meegeven en per beurs MIC@JJJJ-MM-DD=/besloten/segment.zip toevoegen. Alleen bij gelijke ZIP- en CSV-hashes volgt beursbrede herverwerking. De waargenomen valuta is alleen een consistentiecontrole. Geen toelating, modelgebruik, koersopslag of externe verspreiding. Test-euronext-wide controleert synthetisch zeven ZIP-bestanden en weigert verwisseling. Geen nieuwe afgesloten sessie, geen nieuwe opgeslagen paren of archiefdatums en geen extra operationele markt. Hervat met de eerstvolgende toegestane beursbrede vergelijking en een afzonderlijke bron voor officiële dagwaarden.

Geslaagd voor npm test, history:test, 136 onderzoekstests, test_prague_daily.py, test_prague_universe.py, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, uitbreiding Praag in de beursbrede invoer

Basis 2b963110, regressie 50669057861 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen officiële foutcapture official.json.gz voor de kandidaatfout. Geen wijziging aan de dagelijkse keten, archieven, voorspellingen of uitrol.

https://ftp.pse.cz/Info.bas/Eng/Description_PL.pdf SHA256 e4a314d9585ffe4ec96eabf89b0044415d5d12ab2b238285750577593b3a7b40 noemt kolom drie BIC, type A met lengte 8. Geen bewijs dat een Xetra-ticker dit veld mag vervangen. De nieuwe prijsloze controle onderscheidt ontbrekende rij, ontbrekende BIC, afwijkende BIC en gelijke niet-lege BIC. Alle bestaande harde controles blijven gelden.

Voeg --xpra-details=/besloten/Prague-20261220free.json toe aan market-wide-sessions.mjs met een of twee toegestane XPRA-pakketten zoals hieronder beschreven. De hash moet passen bij prague-universe.json. Deze momentopname van 20 december is geen historische of toekomstige toelating. De 30 bestaande regels blijven in de hoofdtelling, de 33 extra regels staan apart onder sessions[].evidence.extension.segments. Geen opname in modellen of registers. Alleen de extra regels die in minstens één tabel voorkomen gaan af van unbound.

Nieuwe integratieproef in geheugen op beide gratis PL-bestanden. Alle eerdere hashes en segmentuitkomsten gelijk. Per dag 318 overige instrumenten. Free Market op 17 en 18 december elk 27 BIC_MISSING en 5 overeenkomsten. Extra Start-regel respectievelijk nulvolume en overeenkomst. Geen nieuwe handelsdag of nieuw opgeslagen paar. Geen extra operationele markt. Geen volledige archiefvrijgave in de 127 productcombinaties voor 31 markten in business-rights voor 18 december. Dit laat bestaande goedgekeurde dagroutes ongemoeid.

Hervat bij de volgende afgesloten sessie met de nieuwe PL-invoer en actuele segmentbewijzen. Laat de 27 conflicten op de herstellijst tot onafhankelijk bewijs beschikbaar is. Ga verder met andere Europese dagproducten zonder deze twee dagen opnieuw op te halen.

Geslaagd voor npm test, history:test, 135 onderzoekstests, test_prague_daily.py, test_prague_universe.py, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, Praag 63 aandelenregels

Basis c4470248, regressie 50668044413 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen originele official.json.gz voor de kandidaatfout. Dagketen, registers, uitrol en voorspellingen ongemoeid.

scripts/research/prague_universe.py koppelt de 13 officiële PSE-tabellen via /en/detail/ISIN aan de twee gratis PL-bestanden met bestaande bronhashes. Uitsluitend in geheugen gecontroleerd. Zie research/admission/2026-12-20/prague-universe.json voor bronnen, hashes en tellingen. Op 17 én 18 december zijn alle 351 extra ISINs herleid tot één tabel. Daarvan staan er 142 op schuldpapierlijsten, 39 op fondslijsten, 137 bij gestructureerde producten en 33 bij aandelen. De huidige aandelenlijsten tellen Prime 12, Standard 8, Start 11 en Free 32. Dit is geen bewijs van de historische samenstelling.

De extra 33 officiële detailpagina's https://www.pse.cz/en/detail/{isin} leverden elk de bijbehorende ISIN, Shares, CZK, segment en Xetra-symbool. Alle ISIN-controlecijfers geldig. Besloten technische gegevens zonder koersen in Prague-20261220free.json bij het bestaande overzicht. Voor offline controle met toegestane bestanden gebruikt het script de map met {groep}/{segment}.html en pl261217.zip en pl261218.zip als eerste argument en die metadata als tweede argument. Geen bedrijfsfilter of toelating.

Free Market geeft op beide dagen 5 overeenkomsten en 27 conflicten. Bij alle 27 ontbreekt het derde veld in beide tabellen, terwijl de vijf numerieke vergelijkingsvelden overeenkomen. Daarvan hebben 14 respectievelijk 16 nulvolume. Geen omzetting naar handelsloosheid. De extra Start-regel geeft nulvolume op 17 en een overeenkomst op 18 december. Totaal met de vorige 30 aandelenregels nu 25 en 31 overeenkomsten. Geen nieuwe opgeslagen paren, archiefdatums of operationele markten. Zakelijke opslag en modelgebruik voor PL blijven onbewezen.

Hervat met de officiële definitie van het ontbrekende derde veld en onafhankelijke identificatie van de handelslijn voor Free Market. Houd de harde controle intact. Onderzoek bij blokkade een andere toegestane Europese dagbron. Geen herhaling van de twee PL-dagen zonder nieuwe informatie.

Geslaagd voor npm test, history:test, 135 onderzoekstests, test_prague_daily.py, test_prague_universe.py, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, Praag over de volledige PL-bestanden

Basis 671a7285, regressie 50667134565 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen nieuwe official.json.gz voor de kandidaatfout. Geen wijziging aan dagketen, uitrol, archief, registers of voorspellingen.

De nieuwe XPRA-invoer in market-wide-sessions.mjs leest afzonderlijke gratis PL-dagbestanden. Controle uitsluitend in geheugen. Gebruik bij toegestane aanlevering XPRA@2026-12-18=/besloten/pl261218.zip en een bijbestand met extra extensie .json met market XPRA, session, exacte source, sha256 en inventory (hash van data/euronext-prague.json). Geen betaald bestand. Vanaf 19.15 uur Europe/Prague kan de bron beschikbaar zijn. Ook het bestaande latere gesloten sessievenster moet geldig zijn. Bij bekende dagen moeten de onafhankelijke hashes en de 30 eerdere uitkomsten overeenkomen met research/admission/2026-12-19/prague-window.json. Een bijbestand op zichzelf bewijst geen herkomst.

Echte gratis results.ak/pl261217.zip en pl261218.zip in geheugen vergeleken. Beide hashes en alle eerdere uitkomsten gelijk. Op 17 december 20 overeenkomsten en 10 nulvolumes, op 18 december 25 en 5. Extra dekking van de controle buiten de catalogus per dag 351 ISINs in zowel AK als BO. Op 17 december 26 overeenkomsten, 159 nulvolumes en 166 conflicten. Op 18 december 27 overeenkomsten, 158 nulvolumes en 166 conflicten. Deze extra regels hebben geen bewezen aandelensegment of handelseenheid. Nulvolume blijft onbevestigd. Beide tabellen komen van dezelfde uitgever.

Geen nieuwe opgeslagen paren, archiefdatums of operationele markten. Zakelijke opslag en modelgebruik voor PL zijn niet vrijgegeven. Hervat met officiële PSE-instrumentlijst inclusief Free Market en segmentcodes om de extra regels per MIC, ISIN, symbool en valuta te koppelen zonder bedrijfsfilter. Controleer daarna alleen nieuwe of ontbrekende sessies. Geen herhaling van deze volledige bronproef zonder nieuwe informatie.

Geslaagd voor npm test, history:test, 135 onderzoekstests, test_prague_daily.py, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, Malta en de twee Atheense segmenten

Basis fc9de86b, regressie 50666215577 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen nieuwe official.json.gz voor de kandidaatfout. Geen aanpassing aan dagelijkse verwerking, uitrol, registers of voorspellingen.

node scripts/research/mediterranean-reference.mjs /besloten/FIRDS-20261212.json vergelijkt de twee laatste gesloten dagen met de op SHA256 vastgelegde besloten referentie. Prijsloze uitkomst research/admission/2026-12-20/mediterranean-reference.json. Malta 26 van 33 en XATH 110 van 146 overeenkomsten op MIC en ISIN. Zeven Maltese en 29 Atheense regels zonder referentie. Zeven Atheense ISINs alleen op een andere MIC in deze deelverzameling (zes ENAX, één XBRU). Geen verplaatsing of uitsluiting. Nominale valuta bewijst geen handelseenheid. Het bestand van 12 december bewijst geen actuele volledige lijst op 17 en 18 december.

Optionele argumenten XMAL@2026-12-18=/besloten/jaar.xls en XATH@2026-12-18=/besloten/dag.txt volgen de eerdere invoer. ENAX@2026-12-18=/besloten/growth.txt gebruikt de eigen handelskalender en vaste veldbreedtes, met .json achter de bestandsnaam voor market ENAX, session, sha256 en source uit preparation.json sources.ENAX gevolgd door /0/20261218/txt. Alleen bij toegestane aanlevering met onafhankelijk bronbewijs. Synthetische proef 14 regels per dag, geen actuele omvang afgeleid. Geen overname van XATH-rechten.

Geen dagbestand aangeleverd voor deze drie routes op 17 of 18 december. Geen nieuwe officiële koersparen of opslagdatums op enige markt, geen extra operationele beurs. Voor Malta en XATH ontbreken automatedAccess en businessRetention. ENAX heeft geen afzonderlijke dagtoestemming in het productregister. Hervat met actuele officiële segmentlijsten en handelsvaluta per lijn en controleer bij toegestane bestanden alleen nieuwe of ontbrekende sessies.

Geslaagd voor npm test, history:test, 134 onderzoekstests, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, Malta en gereguleerd Athene

Basis 93562a97, regressie 50654265473 geslaagd. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen originele official.json.gz voor de kandidaatfout. Bestaande controles, dagelijkse keten, voorspellingen en uitrol ongemoeid.

De beursbrede offline invoer gebruikt de bestaande catalogi zonder bedrijfsfilter. Zondag zonder nieuwe sessie. De herhaling zonder extra bestanden is bytegelijk aan market-wide-sessions.json. Voor 17 en 18 december ontbreken lokaal 66 waarnemingen voor Malta en 292 voor Athene. Geen nieuwe officiële archiefparen, opslagdatums, operationele beurzen of complete archiefroutes.

Gebruik uitsluitend bij aantoonbaar toegestane aanlevering node scripts/research/market-wide-sessions.mjs XMAL@2026-12-18=/besloten/jaar.xls XATH@2026-12-18=/besloten/dag.txt met bijbestand per invoer (extra extensie .json, market, product MIC:day, session, source volgens productregister, sha256 van originele bytes en inventory van catalogus). Onafhankelijke herkomst en rechten blijven vereist. XATH betreft alleen de gereguleerde dagindeling, geen ENAX. Controle op ISIN, ticker, handelsdatum, volume, transacties en bereik. XMAL controleert 2026 en marktcode 510. Het jaarbestand mist ISIN en valuta. Alle 33 catalogusregels blijven zichtbaar inclusief één USD-regel. Geen handelsloosheid afgeleid.

Voor de volledige synthetische proef met Python xlwt, xlrd en olefile voer python3 scripts/research/synthetic-malta.py > /tmp/synthetic-malta.xls uit en daarna SYNTHETIC_MALTA=/tmp/synthetic-malta.xls node scripts/research/test-mediterranean-wide.mjs. Twee dagen met elk 146 en 33 regels. Zonder variabele alleen negatieve XLS-controle en Griekse proef. Beide producten missen automatedAccess en businessRetention. Hervat met onafhankelijk bewijs voor Maltese handelslijnen en het afzonderlijke ENAX-dagproduct inclusief segmentcatalogus. Geen prijsopslag vóór sluitend bronbewijs en goedgekeurde archiefroute.

Geslaagd voor npm test, history:test, 133 onderzoekstests, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, Madrid en Sofia

Basis 70e0b064, regressie 50641865156 geslaagd. Dagrun 50363710245 mislukt na vijf archieven. Geen originele official.json.gz voor de fout bij de kandidaten. Harde controles intact. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Zondag zonder nieuwe handelssessie. Geen uitrol of aanpassing aan dagketen, registers en voorspellingen.

Beursbrede offline controle van de bestaande catalogi zonder bedrijfsselectie. XMAD 121 en XBUL 158 regels. Op 17 en 18 december ontbreken lokaal respectievelijk 242 en 316 waarnemingen. Geen nieuwe opgeslagen paren of archiefdatums op enige markt. Geen nieuwe operationele markt of volledige bron-archiefroute. De herhaling zonder extra invoer is bytegelijk aan market-wide-sessions.json.

Voor toegestane besloten bestanden ondersteunt node scripts/research/market-wide-sessions.mjs XMAD@2026-12-18=/besloten/madrid.json XBUL@2026-12-18=/besloten/sofia.json een object met base64 van de originele bytes per sleutel. Bijbestand met extra extensie .json vereist market, product (MIC:day), session, source (producttemplate met {date} ingevuld), inventory en sha256 zoals Zagreb, plus files met per sleutel de onafhankelijke url, sha256 en bij POST de exacte parameters in post. Voor Madrid is de sleutel de ISIN. Voor Sofia zijn dat session.html, session.json, profile-SYMBOOL en chart-SYMBOOL. Zie test-southern-wide voor synthetische voorbeelden en negatieve controles. De controle levert geen authenticiteitsbewijs of opslagrecht.

Beide producten missen automatedAccess en businessRetention. Madrid mist de opening en SIBE bewijst niet zelfstandig het segment. Sofia vergelijkt Premium en Standard met de grafiek, maar overeenstemming met de laatste transactie bewijst geen officieel koerspaar. Andere segmenten blijven onbevestigd. Hervat met een afzonderlijke officiële openingsbron voor Madrid en een officiële dagdefinitie voor Sofia. Ga bij ontbreken daarvan door met de Maltese handelsstatistieken en de beursbrede invoer voor Athene.

Geslaagd voor npm test, history:test, 132 onderzoekstests, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, gedeelde Baltische invoer

Basis 43fc2d11, regressie 50628612036 geslaagd. Laatste dagrun 50363710245 mislukt na vijf archieven. Geen nieuwe official.json.gz voor de kandidaatfout. Harde controle gehandhaafd. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Geen nieuwe sessie op zondag. Dagketen, voorspellingen en uitrol ongemoeid.

Tallinn 30, Riga 15 en Vilnius 25 catalogusregels vóór bedrijfsselectie. Voor 17 en 18 december ontbreken alle zes lokale dagbestanden (140 notering-dagen). Zonder extra invoer is de herhaling bytegelijk aan research/admission/2026-12-20/market-wide-sessions.json. Geen nieuwe officiële paren of opslagdatums op enige beurs. Geen extra operationele markt, kalender of volledig geteste archiefroute.

Gebruik alleen bij toegestane besloten aanlevering node scripts/research/market-wide-sessions.mjs BALT@2026-12-18=/besloten/batch.json. Eén pakket per datum bevat list en pages (array) als base64 van originele UTF-8-bestanden. Daarnaast vereist batch.json.json session, sha256 van het pakket, inventories met catalogushashes per MIC, list met url en sha256 en pages in dezelfde volgorde met mic, isin, url en sha256. Bewijs moet onafhankelijk zijn vastgelegd. Het pakket bewijst zelf geen authenticiteit. De standaarduitvoer bevat alleen totalen en bronverwijzingen. Houd --details besloten.

Test-baltic-wide verwerkt twee synthetische dagen. Twee gedeelde ISINs vereisen scheiding per MIC. Verwisselde stad ondanks geldige hash, ontbrekende pagina, volumefout, nulvolume en ontbrekende officiële slotdefinitie blijven afzonderlijk zichtbaar. Geen handelsloosheid afgeleid. Voor alle drie ontbreekt bewijs automatedAccess en businessRetention. Geen opslag, publicatie of modelgebruik. Zoek vervolgens een officiële Baltische slotdefinitie en een afzonderlijk toegestaan dagproduct met segment en eenheid. Ga bij ontbreken daarvan door met de volgende gedeelde bron.

Geslaagd voor npm test, history:test, 131 onderzoekstests, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, Warschau en Zürich vóór bedrijfsselectie

Basis db77b74e, regressie 50616854193 geslaagd. Dagrun 50363710245 mislukt na vijf archieven. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Zondag zonder nieuwe sessie. Geen nieuwe operationele markten, archiefparen, kalenders of live verzameling. Geen wijziging aan dagketen of voorspellingen.

Gebruik node scripts/research/market-wide-sessions.mjs XWAR@2026-12-18=/besloten/dag.xls XSWX@2026-12-18=/besloten/maand.csv uitsluitend bij toegestane aanlevering met onafhankelijke bronbewijzen en dezelfde .json-velden als Zagreb hieronder. GPW gebruikt de dag in dd-mm-yyyy, SIX een maandbestand met jaar en yyyymm. De controle leest via Python 3 en voor GPW xlrd. Geen bedrijfsfilter. Dezelfde ISIN op meerdere regels blijft apart. Het bestand bewijst op zichzelf geen symbool en handelslijn. De uitvoer bevat geen koersen. Voor beide producten ontbreken automatedAccess en businessRetention. Geen modelgebruik of publicatie.

Synthetische test-central-wide met tijdelijke GPW-fixture via SYNTHETIC_GPW (xlwt) en SIX CSV verwerkt 394 en 445 catalogusregels. 748 vragen handelslijnbewijs, 91 vragen valutacontrole wegens CHF-velden. Geen bewijs van echte handelsdagen. Losse proef op bestaande Milaan- en Oslo-fixtures na ISIN-sortering bevestigt de oorspronkelijke cataloguspositie bij ontbrekende quote en harde afwijzing bij dezelfde ISIN met verkeerde MIC. Geen originele foutcapture official.json.gz beschikbaar. Geen nieuwe SESSION_UNVERIFIED-route.

Hervat met toegestane officiële handelslijnbestanden met symbool en segment voor GPW en SIX. Koppel bij ontbrekend bewijs een volgende beursbrede dagbron. Houd de zakelijke opslag gesloten tot onafhankelijke rechten en archiefroute vaststaan.

Geslaagd voor npm test, history:test, 130 onderzoekstests, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, dagbestanden Zagreb en Ljubljana, Noordse sessies en archiefverschillen

Beursbreed officiële dagparen vóór bedrijfsselectie. Basis e65fb245, regressie 50587300823 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt. Geen originele official.json.gz in de werkruimte voor de fout in Milaan of Oslo. Harde fout gehandhaafd. Zondag zonder nieuwe afgesloten sessie. De herhaling zonder extra bronbestanden komt exact overeen met market-wide-sessions.json. Geen nieuw opgeslagen paar op enige markt, geen nieuwe operationele of technisch complete markt, kalender of live aansluiting. Planning, dagketen, TEST en voorspellingen ongemoeid.

node scripts/research/market-wide-sessions.mjs XZAG@2026-12-18=/besloten/dag.csv accepteert ook XLJU en afzonderlijke bestanden per gesloten dag. Vereist naast ieder CSV een bestand met extra extensie .json met market, product (MIC:day), source (exacte product-URL met datum), session, sha256 (oorspronkelijke bytes), inventory (SHA256 van de beurscatalogus). Alleen toegestane invoer. Bron en hash moeten onafhankelijk zijn vastgelegd. Een zelf aangemaakt bijbestand bewijst geen authenticiteit. Controleer de officiële definities, herkomst en rechten vóór opslag. Geen schrijfroute actief. Nulvolume is geen bewijs van handelsloosheid.

De vier Noordse invoeropties melden nu alleen een bronhash voor dagen die daadwerkelijk zijn aangeleverd. Test-regional-wide verwerkt in één synthetische proef 73 XZAG, 17 XLJU en 1114 Noordse regels. 1203 vereisen verder bronbewijs en één identiteit blijft apart. Voor XZAG, XLJU, XSTO, XCSE en XHEL ontbreken automatedAccess, businessRetention en een goedgekeurde forward-route. Voor XICE ontbreekt het specifieke dagproduct. XBSE TradingCalendar gaf HTTP 500 met blokkademelding. Gebruik een andere officiële kalenderbron bij nieuw bewijs.

node scripts/research/archive-line-gaps.mjs vergelijkt de vijf goedgekeurde archieven met de brede lijsten. Voor 17 en 18 december zijn 1417 van 1461 bestaande paren exact gekoppeld. Afzonderlijke besloten lijst Archive-gaps-20261220j44.json via --details. Dublin 22 segmentverschillen, Parijs 16 ontbrekende ISIN-koppelingen en zes symboolverschillen. Geen herverdeling. Hervat met onafhankelijke bronbewijzen voor officiële dagbestanden en gecontroleerde besloten opslag. Ga bij ontbrekende rechten door met andere Europese bestandsroutes.

Geslaagd voor npm test, history:test, 129 onderzoekstests en exportcontrole Parijs. Codeaudit 0 fouten en 1 waarschuwing. Na ENOSPC tijdelijke werkkopieën gecomprimeerd en archiefverificatie opnieuw uitgevoerd en geslaagd.

## Actueel checkpoint — 20 december 2026, beursbrede koersinvoer vóór bedrijfsselectie

Nieuwste opdracht gaat voor. Eerst officiële dagparen voor alle aandelenlijnen in Europa, bedrijfsactiviteit en hoofdnotering pas na volledige Europese koersdekking. Geen individueel bedrijfsonderzoek. Houd technische noteringsidentiteit, rechten, besloten voorselectie en goedgekeurde registers gescheiden. Basis 64254260, regressie 50585847765 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt. Zondag zonder nieuwe gesloten sessie. Dagketen, planning, TEST en voorspellingen ongemoeid.

node scripts/research/market-wide-sessions.mjs gebruikt de beschikbare beurscatalogi en voor vier Noordse markten de vastgelegde orderboeken. 7462 regels in 31 markten, geen claim van volledige of actuele beurslijsten. 14746 noteringsdagen voor 17 en 18 december. XBSE mist een bevestigd venster. Besloten Wide-20261220i55.json via --details, digest gecontroleerd. Zonder invoer betekent NO_LOCAL_SHEET uitsluitend dat geen dagbestand aan deze controle is aangeboden. Praag gebruikt de bestaande prijsloze BO/AK-vergelijking, 45 overeenkomsten en 15 nulvolumes zonder bevestigde handel. Vijf goedgekeurde registers samen 1461 bestaande bevestigde paren. Daarvan koppelen 1417 exact aan de brede lijsten. Dublin 22 afwijkende segmentcodes, Parijs 16 zonder overeenkomstige ISIN en 6 afwijkende symbolen. Geen historie verplaatst of overschreven.

Optionele argumenten XSTO=bestand XCSE=bestand XHEL=bestand XICE=bestand wijzen naar besloten JSON-arrays uit toegestane bronnen. Zie test-market-wide-sessions.mjs voor velden. De aparte technische controle omvat 1114 lijnen inclusief 408 First North (SSME, DSME, FSME, FNIS). Volledige synthetische proef voor één sessie gaf 1113 paren die nog bronbewijs vereisen en één identiteit apart. De oude BOUND-controle blijft intact. Geen automatische erkenning van koersen, bronrechten of handelsloze dagen. Geen nieuwe live adapter, kalender, complete of operationele markt of opgeslagen paar.

Hervat bij de officiële dagbestanden en de koppeling van bronbewijs per product aan de besloten invoer. Controleer specifiek het onderscheid tussen de gedateerde officiële slotwaarde en laatste transactie. Geen opslag zonder toestemming voor geautomatiseerd ophalen en duurzame interne opslag en een gecontroleerde archiefroute. Houd resterende MIC- en symboolconflicten apart.

Geslaagd voor npm test, history:test, 127 onderzoekstests, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, alleen gewijzigde controles en zes extra AIM-kandidaten

Basis 28aa81a0, regressie 50584958408 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt. Zondag, geen nieuwe gesloten sessie. Dagketen, planning, TEST en voorspellingen ongemoeid. Geen nieuwe kalender, dagadapter, toegelaten notering, technisch complete of operationele markt of archiefpaar.

XLON 40 nog open regels onderzocht. 22 nieuwe activiteitsindicaties (19 AIM en 3 Main Market), 29 besloten bestanden geverifieerd. AMCO, CASP, EML, EUA, MPE en QBT door naar dagbrononderzoek (76 naar 82). AEG meldt OTCQB. Bij 15 hoofdnotering nog controleren, waarvan één per aandelenklasse. Geen nieuwe paren voor deze bedrijven. Alle twaalf nieuwe kandidaatdagen 17 en 18 december zonder passende bronrechten en met later vastgelegd bewijs.

Offline selectiecontrole voor XLON en XSWX. Voer node scripts/research/selection-followup.mjs <volledige vorige SHA> <vorige Activities> <vorige Lines> <vorige Repairs> <nieuwe Activities> <nieuwe Lines> uit na vernieuwing van de actuele selectie-, sessie- en herstelrapporten. Gebruik --details uitsluitend besloten. Volledige hercontrole van de invoer tegen de rapporten blijft verplicht. De werklijst scheidt gewijzigde beslissingen, nieuwe sessies, gewijzigde productvoorwaarden en herstelpunten. Geen automatische toelating of download. Uitblijven van een notering is geen bewijs van delisting. Zelfde invoer gaf nul nieuwe taken voor 1995 regels. Tegen de vorige versie bleven 1973 regels gelijk, waaronder 605 met bewijs. Alle 30 herstelpunten nog open, nul nieuwe of gewijzigde.

Besloten Activities, Lines, Primary, Selection-coverage, Delta, Lse-batch, Activity-queue en Followup met suffix 20261220h34. Vorige selectie 20g81, Repairs 20d89 ongewijzigd. Hervat bij nieuwe toegestane officiële dagbestanden. Anders eerst 85 NEXT_BATCH. Van 211 open activiteitsregels zijn 126 apart gehouden. Daarnaast 36 handelslijnen en drie mogelijke beleggingsvehikels. Praag en Zwitserland elk zeven activiteitscontroles.

Geslaagd voor npm test, history:test, 126 onderzoekstests, selectiecontrole met besloten invoer, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, 266 Londense activiteitsbeoordelingen

Basis c9f3d552, regressie 50583700961 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt. Geen nieuwe gesloten sessie of bewezen nieuwe opslagroute. Geen extra kalender, dagadapter, toegelaten notering, technisch complete of operationele markt of nieuw archiefpaar. Planning, dagketen, TEST en voorspellingen ongemoeid.

XLON 374 van 499 kandidaten onderzocht via bedrijfswebsites en gekoppeld aan de bestaande gedateerde LSE-selectie. 183 Main Market en 83 AIM met nieuwe activiteitsindicatie. Eerste selectie op bedrijfsnaam, domein, trefwoord en beurssector. Geen bewijs van actuele omzet of toelating. Hoofdnotering open bij 234 plus zeven per aandelenklasse. POW en SAV hebben andere handelsplaatsen. Bij 23 AIM-noteringen ondersteunen Rule 26 en de bestaande lijncontroles de stap naar dagbrononderzoek (53 naar 76). Alle 266 nul nieuwe paren.

Besloten Activities, Lines, Primary, Selection-coverage, Delta, Lse-batch en Activity-queue met suffix 20261220g81. Delta vanaf 20f72. node scripts/research/verify-issuer-batch.mjs <besloten-map> toetst Delta.json en de 291 bronbestanden (symbool en optioneel symbool met p, ieder met .url) aan de huidige delta en vastgelegde hashes. Alleen voor beschikbare rechtmatig bewaarde invoer. Geen broninhoud in Git. Vernieuw bij de volgende batch ook lse-batch.json.

Nog 233 REVIEW_ACTIVITY (111 AIM en 122 Main Market). Hervat met 125 NEXT_BATCH, waaronder 80M, AEG en ACRM. Daarna 39 zonder capture, 66 met onvoldoende bron- of activiteitsbewijs, drie conflicten WSP, TMO en PULS. Daarnaast 36 handelslijnen en drie mogelijke beleggingsvehikels. Praag en Zwitserland elk zeven activiteitscontroles. Gebruik de 76 AIM-kandidaten bij nieuwe toegestane officiële dagbronnen.

Geslaagd voor npm test, history:test, 125 onderzoekstests, selectiecontrole met besloten invoer en exportcontrole Parijs. Codeaudit 0 fouten en 1 waarschuwing. Archiefverificatie na ENOSPC herhaald en geslaagd na gzip van eigen tijdelijke webbestanden. Hercontrole van 291 uitgepakte bronnen geslaagd. Gebruik voor de CLI ongecomprimeerde invoer.

## Actueel checkpoint — 20 december 2026, Londense batchcontrole en 33 Main Market-activiteiten

Basis 49e915f8, regressie 50582049414 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt. Geen nieuwe gesloten sessie of nieuwe toegestane opslagroute. Geen extra kalender, adapter, toegelaten notering, operationele of technisch complete markt of nieuw archiefpaar. Planning, dagketen, TEST en voorspellingen ongemoeid.

Van 40 onderzochte Main Market-regels 33 activiteiten met bedrijfsbron en hash toegevoegd. AJB, AVON, BA., BARC, BYG, BATS en BNZL blijven buiten deze bewijsbatch. Bij 28 hoofdnotering controleren, bij ANTO, BOOT en BP. per klasse, bij AAL en BME eerst handelslijn. Alle 33 nul nieuwe paren. Besloten Activities, Lines, Primary, Selection-coverage, Delta en Lse-batch met suffix 20261220f72. Delta vanaf 20e68.

Voer node scripts/research/lse-batch.mjs Activities.json Lines.json Issuer.xlsx Instrument.xlsx uit met de bij de huidige selectie horende besloten bestanden. Gebruik --details uitsluitend buiten Git. De twee LSE-lijsten van 30 november en de gedateerde handelsstatistiek ondersteunen selectie, nooit koersbewijs of automatische toelating. Na iedere wijziging van de selectie ook lse-batch.json vernieuwen. Van 1530 regels vallen 992 buiten VERIFY_ACTIVITY_AND_PRIMARY (geen toelatingsclaim). Nog 538, waarvan 36 handelslijncontroles en drie mogelijke beleggingsvehikels. Hervat rechtstreeks met REVIEW_ACTIVITY (194 AIM en 305 Main Market), groepeer naar sector, begin Main Market bij AFP, ALTN en AMIF. Bewaar primaire noteringscontrole apart. Praag en Zwitserland elk nog zeven activiteitscontroles.

Geslaagd voor npm test, history:test, 124 onderzoekstests, selectiecontrole met besloten invoer, audit:codebase, archiefverificatie en exportcontrole Parijs.

## Actueel checkpoint — 20 december 2026, AIM en voortgang per segment

Basis dbe9113e, regressie 50580565942 geslaagd. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt, blokkade Milaan en Oslo blijft staan. Zondag zonder nieuwe gesloten sessie. Geen wijziging in dagketen, planning, TEST of voorspellingen. Geen extra toegelaten notering, kalender, adapter, complete of operationele markt of archiefpaar.

XLON AIM 21 nieuwe activiteitsbeoordelingen met bronhash. NTBR, NWF, ORCA, ORCH, OBD en PEEL na AIM-verklaring en LSE-controles naar dagbrononderzoek (47 naar 53). PEB wacht op handelslijncontrole en veertien op hoofdnotering. Alle 21 zonder nieuwe koersparen. Nog 213 AIM-regels in VERIFY_ACTIVITY_AND_PRIMARY. Hervat bij Pantheon Resources (homepage niet opgehaald), Panther Securities (vastgoedstatus toetsen) en Petro Matad.

Selection-coverage splitst 2025 onderzochte noteringen in Londen, Zwitserland en Praag naar segment en eerstvolgende controle. Zes AIM-regels met open lijncontrole blijven buiten de 53. Geen toelatingsbesluit. Besloten Activities, Lines, Primary, Selection-coverage en Delta hebben suffix 20261220e68. Delta vanaf 20d89. Controleer bij volgende sessie de toegestane bronbestanden en de bestaande herstellijst afzonderlijk.

Geslaagd voor npm test, history:test, 123 onderzoekstests, selectiecontrole met besloten invoer, archiefverificatie en exportcontrole Parijs. Codeaudit 0 fouten en 1 waarschuwing.

## Actueel checkpoint — 20 december 2026, AIM tot NIOX en zes markten op de herstellijst

Basis 897d6125, regressie 50573612983 READY. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen originele besloten official.json.gz van 18 december voor Milaan of Oslo aangetroffen. Harde blokkade behouden. europe-pair-check voor 31 markten identiek aan 19 december. Geen nieuwe sessie of bewezen nieuwe opslagroute. Geen extra kalender, dagadapter, toegelaten notering, technisch complete of operationele markt of nieuw archiefpaar. Planning, dagketen, TEST en voorspellingen ongemoeid.

XLON 21 nieuwe AIM-beoordelingen. MHA, MTC, NFG, NEXS en NICL door verklaring en LSE-controles naar brononderzoek. Nu 47 kandidaten. MIDW en NTVO hebben een open handelslijncontrole. WINE vermeldt OTCQX, MFAI is een beleggingsportefeuille. Twaalf hoofdnoteringen nog open waaronder SAAS en SALT. Nog 234 AIM en 358 overige Londense regels voor activiteit en hoofdnotering. Ga door met Norman Broadbent, Northamber en Northcoders. Praag en Zwitserland elk zeven open activiteiten.

node scripts/research/session-repairs.mjs controleert de dagbestanden en historie voor de vijf operationele registers plus het gedateerde Praagse venster. Hersteluitvoer met --details uitsluitend buiten Git. Controleer segment-MIC met het gedateerde register, niet via een vergelijking met de bovenliggende beurscode. Voor 17 en 18 december samen 1858 noteringsdagen. 1461 bestaande bevestigde paren, 318 zonder handel, vier niet genoteerd, 15 ontbrekende in Parijs. XPRA 45 niet toegelaten overeenkomsten en 15 nulvolumes zonder handelsbevestiging. Wacht met detailherstel tot na de brede aansluiting. Ververs bij nieuwe dagen het afzonderlijke Praagse venster alleen met toegestane bestanden.

Besloten Activities, Lines, Primary, Delta, Selection-coverage en Repairs met suffix 20261220d89. Delta vergelijkt 20c55 met 20d89. Alle nieuwe beoordelingen hebben nul archiefparen. Test-selection-coverage ook uitgevoerd met de besloten invoer voor 2025 noteringen.

Geslaagd voor npm test, history:test, 123 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 20 december 2026, dagbereik Praag en AIM tot Metals One

Basis 6046131c, Actions 50562740748 READY, TEST uitsluitend gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen oorspronkelijke besloten official.json.gz van 18 december voor XMIL/XOSL gevonden. Geen verzwakking of herverzegeling. europe-pair-check voor 31 markten identiek aan 19 december. Geen nieuw afgesloten sessie, kalender, dagadapter, technisch complete markt, toelating, operationele markt of nieuw archiefpaar.

XPRA gedeeltelijk. scripts/research/prague_daily.py vergelijkt nu ook BO kolom 7/8 met AK 16/17 volgens Description_PL.pdf secties 1 en 4. Bij positieve omzet in stuks moeten opening en slot binnen hetzelfde positieve dagbereik vallen. Afwijkingen blijven CONFLICT. Synthetische grensproeven en nieuwe controle in geheugen van gratis results.ak/pl261217.zip en pl261218.zip met dezelfde SHA256 als prague-window.json. Prijsloze replay bytegelijk. 20 en 25 overeenkomsten en 10 en 5 nulvolume. Geen archivering zonder bedrijfs- en rechtenbewijs. Zeven open activiteiten.

XLON 19 AIM-activiteiten. LIKE, MFX, MTL door de november- en jaarcontrole, nu 42 kandidaten voor brononderzoek. KRPZ ontbreekt in de maandtabel ondanks jaarmatch. KP2 vermeldt JSE en MET1 OTCQB MTOPF. LTHM per klasse verifiëren. Twaalf hoofdnoteringen nog open in deze batch. LDG en MRK HTTP 403, MET 503, MPAL onvoldoende identiteit. Nog 255 AIM en 358 andere Londense regels voor activiteit en hoofdnotering. XSWX zeven open activiteiten. Hervat bij MHA, Microlise en MicroSalt en vervolg de andere Europese segmenten.

Besloten Activities, Lines, Primary, Delta, Selection-coverage en Company-check met suffix 20261220c55 buiten Git. Delta vergelijkt 20b77 met 20c55. Test-selection-coverage met de twee besloten invoerbestanden controleerde 2025 regels en de koppeling aan de samenvatting. Dagverwerking, voorspellingen en TEST ongemoeid.

Geslaagd voor npm test, history:test, 122 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 20 december 2026, dekking per notering en bedrijfsselectie

Basis cf737dad, Actions 50551430153 READY. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen originele besloten official.json.gz van 18 december voor XMIL/XOSL. Behoud harde stop en gebruik uitsluitend oorspronkelijke bronnen bij replay. Geen wijziging aan dagketen, voorspellingen of TEST. europe-pair-check identiek aan 19 december voor alle 31 markten. Geen nieuw afgesloten sessie of nieuw toegestane opslag. Geen nieuwe kalender, dagadapter, technisch complete of operationele markt, toelating of archiefpaar.

XLON AIM 18 nieuwe activiteiten. SPEC, IQE, IRON, ITM, IXI, JOG, KDR en KEFI naar broncontrole na verklaring en LSE-maand- en jaarcontrole. Nu 39 kandidaten. ING, IGP, ITX, JSE, JET2, JNEO, JDG en KEYS wachten op hoofdnotering. JHD per aandelenklasse. JLP noemt ook JSE AltX. IOF 406, JIM 503, KZG 403, ITIM onvoldoende bewijs. Hervat bij Kooth. Nog 274 AIM en 358 andere Londense regels voor activiteit en hoofdnotering. XSWX zeven open activiteiten.

XPRA 23 van 30 met activiteitsbron. ENRGA, TOMA, FILL en PINK wachten op hoofdnotering. M2C blijft apart voor toetsing van de uitgevende entiteit. KARIN HTTP 403. Binnen de 23 op 17/18 december respectievelijk 14/19 overeenkomsten en 9/4 nulvolume. Alle bewijzen later verkregen. Geen koersopslag. Zoek andere bedrijfsbronnen voor de zeven resterende regels, waaronder Doosan Skoda Power en Kofola.

Nieuw scripts/research/selection-coverage.mjs met Activities en Lines als argumenten. --details uitsluitend besloten. De selectie van 20 december koppelt 1530 XLON, 465 XSWX en 30 XPRA aan de twee sessies. Bronbewijs is geen toelating. Ook privé getest met test-selection-coverage.mjs en beide bestanden, inclusief omgewisselde en ontbrekende invoer. Bewaar Activities, Lines, Primary, Delta, Prague, Company-check en Selection-coverage met suffix 20261220b77 buiten Git. Delta vergelijkt 20a met 20b77. Gebruik bij volgende actualisering de bestaande registerbasis, werk de gekoppelde rapporten en dekking samen bij.

Geslaagd voor npm test, history:test, 122 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 20 december 2026, Londense en Praagse bedrijfsselectie

Basis 9173cfbd, Actions 50539022028 READY. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven, geen nieuwe afgesloten sessie. Geen oorspronkelijke besloten official.json.gz van 18 december voor XMIL/XOSL gevonden. Behoud harde controles, geen herverzegeling of wijziging aan dagketen.

XLON 16 AIM-regels van 15 ondernemingen toegevoegd aan het activiteitenonderzoek. HSP, HUW, IGR en IMM door de verklaring en LSE-controles naar broncontrole. GGP, GWMO, GMET en HEX vermelden andere handelsplaatsen. HVT en HVTA apart per aandelenklasse. GROC, HDD, HAYD, HERC, HUD en IPX nog hoofdnotering controleren. HSM HTTP 403 en HALO onvoldoende bewijs. Nog 292 AIM en 358 overige Londense regels voor activiteit en hoofdnotering. XSWX zeven open activiteiten. Hervat bij Ingenta, Inspecs en Intercede.

Nieuwe rapporten onder research/admission/2026-12-20. Gebruik Segment-issuers-20261218.json en dezelfde drie hashgebonden LSE-bronnen. Schrijf issuer-activities, lse-line-history, primary-lines en selection-sessions achtereenvolgens in het nieuwe rapportpad. selection-delta vergelijkt 19m met 20a. Besloten Activities, Lines, Primary, Delta, Prague en Company-check met suffix 20261220a buiten Git. Tijdcontrole XLON en XSWX telt bewijs vooraf, op dezelfde dag zonder tijd en later afzonderlijk. Voor Londen 17 december alle 31 later, 18 december drie dezelfde dag en 28 later. Geen automatische bronvrijgave.

XPRA ERBAG, GEV, TMR, VIG, PEN (Photon Energy) en BEZVA hebben een activiteitsbron. Oude en nieuwe batch blijven gescheiden per datum. 18 van 30 met activiteit, 12 open. Op 17/18 december 13/16 overeenkomsten en 5/2 nulvolume bij deze 18. Bewijs ligt later, geen historische toelating. Houd meervoudige noteringen apart. Hervat met andere officiële bronnen voor Doosan Skoda Power en Kofola. Geen kalender, dagadapter, toelating of operationele markt toegevoegd. Alle beurzen en bedrijven nul nieuwe archiefparen. Geen bewezen nieuwe zakelijke opslagroute.

Geslaagd voor npm test, history:test, 121 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, activiteiten in Praag, Londen en Zwitserland

Basis 229a2218, Actions 50515058989 READY. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 mislukt na vijf archieven. Geen nieuwe afgesloten sessie of originele besloten official.json.gz van 18 december gevonden voor XMIL/XOSL. Geen herverzegeling, wijziging aan dagketen of voorspellingen.

XPRA gedeeltelijk. node scripts/research/prague-activities.mjs --details verbindt de 30 eerder gecontroleerde instrumenten met gedateerde bedrijfsbronnen en sessies. COLT, CEZ, KOMB, MONET, EFORU, FTSHP, SABFG, EMAN, FIXED, HWIO, MMCTE en PRAB hebben een activiteitenbron. Op 17/18 december respectievelijk 9/11 overeenkomsten en 3/1 nulvolume binnen deze twaalf. Bewijs van 19 december telt niet terug. Nog 18 activiteiten te controleren. Hoofdnotering en opslag niet vrijgegeven. Hervat bij Doosan Skoda Power en Kofola via andere officiële publicaties, eerdere websites 403 of onvoldoende informatie.

XLON AIM 11 extra activiteiten. FUM, GATC, GCM en GELN door de november- en jaarcontrole naar de broncontrole, nu 27 GBX-kandidaten. GLR, GMR, GENI, GNIP, GETB en GTC wachten op bevestiging hoofdnotering. FMET noemt ook OTCQB FULMF en FSE J2M. Nog 308 AIM en 358 andere Londense regels voor activiteit en hoofdnotering. Hervat na Getech en houd FRP (403) en Gana apart. XSWX Infracore vastgoedactiviteit, hoofdnotering open. Nog zeven activiteitstoetsen. Gebruik voor Bell Food Group en Aryzta officiële groepsrapporten wegens geblokkeerde of onvolledige webpagina’s.

Herhaal de bestaande LSE-opdrachten met de hashgebonden novemberbestanden. selection-delta vergelijkt k met m. Besloten Activities, Lines, Primary, Delta, Prague en Company-check met suffix 20261219m buiten Git. Per bedrijf nul nieuwe archiefparen. Geen extra kalender, dagadapter, toelating of operationele markt. Bestaande historie ongewijzigd. Zakelijke opslag voor deze kandidaten nog niet aangetoond.

Geslaagd voor npm test, history:test, 121 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, officiële Praagse instrumenten en vier AIM-bedrijven

Basis c362044a, regressie 50506486617 READY. Dagrun 50363710245 mislukt na vijf archieven. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Geen nieuw afgesloten sessie. Geen besloten official.json.gz van 18 december gevonden voor XMIL/XOSL. Harde blokkade en verzegelde gegevens blijven intact.

XPRA gedeeltelijk. Issuers.dta gaf HTTP 401. De openbare detailpagina per ISIN bevestigt voor 30/30 aandelen de handelsvaluta CZK, het marktsegment en de Xetra-ticker. Acht beurslabels verschillen van de ticker. Houd beide apart. scripts/research/prague_instruments.py ISIN leest de officiële pagina op stdin zonder prijzen uit te voeren. De bronhash en URL per ISIN staan in prague-instruments.json. node scripts/research/prague-instruments.mjs --details koppelt aan de controles van 17/18 december. Resultaat buiten Git in Prague-20261219k.json. De 45 overeenkomsten blijven ongearchiveerd. Voor 23 regels zijn hoofdnotering en activiteit nog open, zes meervoudige noteringen en één mogelijk beleggingsvehikel apart. Controleer eerst de operationele uitgevende instellingen in Prime en Standard. Geen automatische vrijgave op basis van ticker, valuta of de huidige instrumentpagina voor eerdere sessies.

XLON AIM. Nieuwe activiteits- en noteringsverklaringen voor FNX Fonix, FORG Forgent, FRAN Franchise Brands en FIPP Frontier IP. Alle vier naar CHECK_DAILY_SOURCE na de LSE-controles voor november en de jaarvergelijking. Verklaringen waargenomen op 19 december gelden niet met terugwerkende kracht. 23 van 1530 Londense lijnen in broncontrole, allemaal GBX. XSWX 0 van 465. Bewaar Activities, Lines, Primary en Delta met suffix 20261219k buiten Git. De rapporten van 18 december volgen de bestaande registerbasis. selection-delta vergelijkt h met k. Herhaal de bestaande LSE-opdrachten met de hashgebonden novemberbestanden.

Geen extra operationele markt, kalender, dagadapter, toelating of nieuw koerspaar op enige beurs. Bestaande 18819 paren ongewijzigd. Hervat AIM bij FRP Advisory en volgende open regels, daarna de acht Zwitserse controles. Geen toestemming voor automatische zakelijke opslag afleiden uit openbare noteringsgegevens.

Nog 319 AIM- en 358 andere Londense regels voor activiteit en hoofdnotering. Geslaagd voor npm test, history:test, 120 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, Praag BO en AK

Basis f3dc2aa4, regressie 50505364713 READY, dagrun 50363710245 mislukt na vijf archieven. TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED. Geen nieuwe dag, dagketen en archief ongewijzigd.

XPRA gedeeltelijk aangesloten. https://ftp.pse.cz/readmeen.htm (SHA256 1bad756350280ecc3d2d3f728a4c0e2ba46f5d37abc3a51a1e835cd1e9e9284b) noemt anonieme toegang en vrije verspreiding van gratis data. https://www.pse.cz/en/download-files verwijst naar PL.zip. Alleen gratis results.ak/plYYMMDD.zip voor interne bestandscontrole in geheugen. Geen vrijgave zakelijke duurzame opslag, modelgebruik, publicatie of overdracht. Geen betaalde producten. https://ftp.pse.cz/Info.bas/Eng/Description_PL.pdf (SHA256 e4a314d9585ffe4ec96eabf89b0044415d5d12ab2b238285750577593b3a7b40) definieert BO kolommen 5/6 en AK 18/5 als opening/slot. Zelfde uitgever, geen onafhankelijke tweede bron. Beschikbaarheid vanaf 19.15 lokaal vervangt nooit de kalendergrens 23.00.

Voer per dag python3 scripts/research/prague_daily.py YYYY-MM-DD uit met het toegestane zipbestand op stdin. Geef de twee prijsloze JSON-resultaten chronologisch aan node scripts/research/prague-window.mjs voor de laatste twee definitieve sessies. Bewijs per ISIN en bronhash in research/admission/2026-12-19/prague-window.json. Op 17/18 december Prime 11/12, Standard 5/6, Start 4/7 overeenkomsten. Nulvolume 10/5 apart, geen bevestiging zonder handel. Alle 30 kandidaten +0 archiefparen. Hervat met handelsvaluta uit officiële instrumentgegevens, ticker en hoofdnotering voor 23, zes meervoudige noteringen en één voertuig apart. Verifieer zakelijke opslag en bestaande append-only route vóór opname. Overige markten +0, vervolg AIM Fonix en Forgent.

XMIL/XOSL hersorteerde bronregels wijzen in replay naar de oorspronkelijke cataloguspositie. Verkeerde MIC bij dezelfde ISIN blijft harde fout. Originele besloten capture van 18 december blijft nodig. Geen wijziging aan verzegelde gegevens.

Geslaagd voor npm test, history:test, 119 onderzoekstests inclusief Python, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, Europese controle van officiële dagparen

Basis 7cab28f3, Actions 50503939100 READY. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 stopte na vijf archieven. Geen nieuwe afgesloten dag. Geen wijzigingen aan dagketen, rechten, voorspellingen of publicatie.

selection-sessions gebruikt voor Londen en Luxemburg uitsluitend het gecontroleerde decembervenster voor onderzoek. 28 volledige kalenders, twee begrensde, Boekarest nog geblokkeerd (BVB HTTP 500). Geen nieuwe toestemming voor automatische verzameling met zakelijke opslag bij 127 broncombinaties.

node scripts/research/europe-pair-check.mjs controleert 31 markten, 248 broncontroles over twee sessies en 1798 noteringsdagen tegen de bestaande dagbestanden en historie. Alleen samenvatting in research/admission/2026-12-19. Bewaar --details buiten Git. 17 en 18 december respectievelijk XAMS 75/76, XBRU 98/97, XDUB 14/14, XLIS 26/27, XPAR 521/513. Parijs mist 7/8 waarnemingen. Bestaand 18819 paren bij 823 van 899 noteringen. Geen nieuwe paren of toelatingen. Besloten Coverage-20261219i.csv onderscheidt ook 604 kandidaten.

Hervat AIM bij Fonix en Forgent, vervolg acht Swiss-controles en valideer de volledige 2026-kalenders. Voor XMIL en XOSL uitsluitend prijsloze diagnose met originele besloten official.json.gz van 18 december, trade.zip en passende catalogus zodra beschikbaar. Geen herverzegeling of omzetting naar SESSION_UNVERIFIED zonder bewezen veilige herstelroute.

Geslaagd voor npm test, history:test, 118 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, selectie gekoppeld aan kalender en bronrechten

Basis bb493003, Actions 50502930756 READY. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 stopte na vijf archieven. Geen originele besloten official.json.gz van 18 december voor Milaan of Oslo gevonden. Herhaal de prijsloze controle offline met originele capture, trade.zip en catalogus zodra beschikbaar. Geen versoepeling naar SESSION_UNVERIFIED of herverzegeling.

Twaalf AIM-activiteiten toegevoegd. EVPL, FDBK, FTC, FDR en TUNE voldoen aan de verklaring en maand- en jaarcontrole. FTC overstap vanaf 16 november 2015. FPO vermeldt AIM zonder duidelijke exclusiviteit, FLO heeft twee jaarmatches. Hoofdnotering open voor EGT, ADF, FEVR, BANK en FKE. EUA leverde HTTP 202 zonder voldoende bewijs, FNTL 403. Nog 323 activiteit en hoofdnotering en 57 hoofdnotering vóór controle handelsregels. Hervat bij Fonix en Forgent. SIX acht activiteiten en 82 hoofdnoteringen open.

De vier besloten bestanden Activities, Lines, Primary en Coverage-delta met suffix -20261219h.json kloppen met hun rapporthashes. Zelfde drie werkboeken en opdrachten als hieronder, vorige selectie g op bb493003. Draai node scripts/research/selection-sessions.mjs met Activities en Lines. De controle herhaalt primaryLines, vergelijkt de hashes en hergebruikt listing-units, europe-session-window en business-rights. De 19 kandidaten van 1530 Londense regels noteren in GBX (100 per GBP). De kalender london-cash bevat alleen 2027. Zoek voor 2026 een volledige officiële LSE-kalender inclusief verkorte dagen. Geen datums afleiden van andere beurzen. SIX heeft 465 regels en geen vrijgegeven bronkandidaten. Voor 17 en 18 december mist XSWX:day bewijs voor automatische toegang en zakelijke bewaring. Geen koersverzoek of activatie via dit onderzoek.

pending-tapes met Seven van 17 en Oslo, Four en Two van 18 december geeft zeven lege wachtrijen. Geen nieuwe officiële dagparen per bedrijf of beurs, geen nieuwe eerste of laatste dag. Coverage-20261218h.csv blijft geldig met 823 bedrijven en 18.819 paren. Geen nieuwe toelating, kalender, adapter of operationele markt.

Geslaagd: npm test, history:test, 117 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, AIM en besloten selectiecontrole

Basis f6a1f073, Actions 50490824712 READY. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 stopte na vijf archieven. Geen nieuwe besloten official.json.gz voor 18 december voor Milaan of Oslo. Pas bij beschikbaarheid originele capture, trade.zip en catalogus offline met de bestaande prijsloze diagnostiek controleren. Geen afzwakking naar SESSION_UNVERIFIED of herverzegeling.

AIM veertien extra activiteiten. EAH en EME door maand- en jaarcontrole, nu veertien kandidaten voor onderzoek naar officiële dagbronnen. DUKE als belegger apart ondanks exclusieve AIM-verklaring. ECR vermeldt toelating zonder exclusiviteit. DIS ontbreekt in het maandbestand, DIS en EBQ hebben dubbele jaarmatches. Hoofdnotering nog toetsen voor DPP, DSW, EYE, EARN, EAAS, ELCO, EMR, ENSI en ENW. Resterend 335 activiteit en hoofdnotering, 51 hoofdnotering vóór handelscontrole. DOTL (503) en ECOB (onvoldoende tekst) apart. Hervat bij Eurasia Mining en European Green Transition.

SIX nog acht activiteiten en 82 hoofdnoteringen. Alternatieve profielpagina’s van Zurich (toegangsblokkade), Infracore, Leonteq, ARYZTA, AEVIS (geen bruikbare inhoud) en Bell (503 of geweigerd) leverden geen bewijs. Zoek officiële jaarverslagen in plaats van herhaalde paginacontroles.

Zelfde drie Londense werkboeken en opdrachten als hieronder. Besloten Activities, Lines, Primary en Coverage-delta met suffix -20261219g.json gecontroleerd tegen vier rapporthashes. Voor reproductie van deze ronde draait scripts/research/selection-delta.mjs met achtereenvolgens Activities-20261219f.json, Activities-20261219g.json, Primary-20261219g.json, issuer-activities.json uit research/admission/2026-12-18 op f6a1f073 en het huidige primary-lines.json van 19 december. Gebruik --details uitsluitend besloten. Vergelijkt nieuw bewijs binnen dezelfde selectie op noteringssleutel, weigert verwijderde of gewijzigde bewijsstukken en ongekoppelde nieuwe regels. Geen archiefmeting.

Geen toegestane officiële dagparen aangetoond voor deze selectie. pending-tapes met Seven van 17 en Oslo, Four en Two van 18 december geeft zeven lege wachtrijen. Per beurs en bedrijf +0 zonder nieuwe eerste of laatste dag. Coverage-20261218h.csv blijft geldig met 823 bedrijven en 18.819 paren. Geen nieuwe toelating, adapter, kalender of operationele markt.

Geslaagd: npm test, history:test, 116 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, AIM en SIX

Basis 71834cd7, Actions 50479640570 READY, TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Laatste dagrun 50363710245 stopte na vijf archieven. Geen nieuwe besloten official.json.gz voor Milaan en Oslo op 18 december gevonden. De bestaande prijsloze diagnostiek pas met originele capture, trade.zip en catalogus offline toepassen. Geen wijziging van SESSION_UNVERIFIED of archiefregels.

Dertien extra AIM-activiteiten. CSSG, CRPR, DXRX en DIAL hebben passende maand- en jaarregels en een exclusieve AIM-verklaring. Samen met AGY, ARC, BRCK, CDGP, CLON, CML, EDX en VAST twaalf kandidaten voor onderzoek naar dagbronnen. CRU ontbreekt in het maandbestand, CRCL heeft twee jaarmatches. COM bevestigt toelating op 21 juni 2016, exclusiviteit blijft open. CNC, CGNR, CNS, TIN, CREO en DBOX vereisen controle van de hoofdnotering. De bewijscontrole weigert nu dubbele waarnemingen en verwisselde activiteitsgegevens, ontbrekende tweede handelsplaatsen en gewijzigde toelatingsdatums. AIM nog 350 activiteit en hoofdnotering, 40 hoofdnotering vóór toets van handelsregels, twee exclusiviteitsvragen. Hervat bij Distil en Dotlines. DSG verwijst door naar Ikiru People, controleer identiteit afzonderlijk. Voor COPC ontbreekt voldoende activiteitsbewijs.

SIX Valartis en Banque Cantonale de Genève naar controle hoofdnotering, NEBAG als belegger apart. Nog acht activiteiten en 82 hoofdnoteringen. Zoek andere officiële bedrijfsprofielen voor Zurich Insurance en Infracore.

Dezelfde gehashte Londense werkboeken en opdrachten als hieronder. Besloten Activities, Lines en Primary met suffix -20261219f.json gecontroleerd tegen de drie rapporthashes. Coverage-delta-20261219f.csv bevat alle zestien beoordelingen. Geen toegestane officiële dagparen aangetoond voor deze selectie. pending-tapes met Seven van 17 en Oslo, Four en Two van 18 december geeft zeven lege wachtrijen. Per beurs en bedrijf +0, geen nieuwe eerste of laatste dag. Coverage-20261218h.csv blijft geldig met 823 bedrijven en 18.819 paren. Geen nieuwe toelating, adapter, kalender of operationele markt.

Geslaagd: npm test, history:test, 115 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, overstap naar AIM en SIX

Basis e4f49a3a, Actions 50468735209 READY, TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Laatste dagrun 50363710245 gestopt na vijf archieven. Geen nieuwe besloten official.json.gz voor XMIL of XOSL van 18 december. Voor herstel blijven de oorspronkelijke capture, trade.zip en catalogus nodig. Gebruik bij beschikbaarheid de bestaande prijsloze diagnostiek offline. Geen versoepeling of herverzegeling.

Negen AIM-activiteiten toegevoegd. CLON en CML bevestigen AIM als enige handelsplaats en hebben een passende maand- en jaarregel. Samen met AGY, ARC, BRCK, CDGP, EDX en VAST nu acht kandidaten voor officiële dagbronnen. CML stapte op 3 september 2021 over van de hoofdmarkt. confirmedAim controleert de ondergrens tegen de verklaring, identiteit en observatiedatum. Zonder ingangsdatum geldt alleen de waarnemingsdag. Dit bewijst geen historische continuïteit. Hoofdnotering open voor CKT, CTG, CRTA, CPH2, CTL, CHRT en CFX. AIM resteert 363 activiteit en hoofdnotering, 33 hoofdnotering en CHAR apart. Hervat met Comptoir Group en Concurrent Technologies.

Vijf SIX-activiteiten toegevoegd. Kudelski, Huber+Suhner, Metall Zug en Fundamenta Real Estate naar hoofdnotering, Julius Bär per aandelenklasse. SIX nog 11 activiteit en hoofdnotering, 80 hoofdnotering inclusief klassecontrole. Controleer vervolgens Valartis en Banque Cantonale de Genève. Andere profielbronnen nodig voor Infracore, AEVIS, Cham en Churchill China (onvoldoende inhoud) en Novavest (403).

Dezelfde drie gehashte Londense werkboeken en opdrachten als hieronder. Besloten Activities, Lines en Primary met suffix -20261219e.json gecontroleerd tegen drie rapporthashes. Coverage-delta-20261219e.csv bevat veertien regels. Geen toegestane officiële dagparen aangetoond voor deze bedrijven. pending-tapes met Seven van 17 en Oslo, Four en Two van 18 december geeft zeven lege wachtrijen. Per bedrijf en beurs +0 zonder nieuwe eerste of laatste dag. Coverage-20261218h.csv blijft geldig met 823 bedrijven en 18.819 paren. Geen nieuwe toelating, adapter, kalender of operationele markt.

Geslaagd: npm test, history:test, 115 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, AIM en SIX

Basis 1af28d34, Actions 50446785832 geslaagd met READY. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Geen nieuwere dagrun dan 50363710245. De twee GitHub-kandidaatrapporten zijn elk 380 bytes volgens de metadata. Geen besloten 2026-12-18/{XMIL,XOSL}/official.json.gz gevonden voor replay. Bij beschikbare toegestane capture samen met originele trade.zip en catalogus offline controleren. De bestaande prijsloze diagnose blijft actief op de ontwikkeltak. Geen omzetting naar SESSION_UNVERIFIED of herverzegeling zonder bewijs en append-only herstelroute.

Elf extra activiteiten bevestigd. Chapel Down verklaart AIM als enige handelsplaats en heeft maand- en jaarbevestiging. CDGP is naast AGY, ARC, BRCK, EDX en VAST kandidaat voor brononderzoek. Chariot bevestigt handel op AIM zonder exclusiviteit. Nieuwe CHECK_EXCLUSIVITY houdt CHAR apart. De onderzoekscontrole toetst de verklaring opnieuw aan de exacte identiteit en blokkeert ook verouderde beslissingen. AIM nog 372 activiteit en hoofdnotering, 26 hoofdnotering plus CHAR. Hervat met Checkit en Christie Group.

SIX nog 16 activiteit en hoofdnotering, 75 hoofdnotering waarvan 13 per klasse. Nieuw per klasse Lindt, TX Group en Novartis. Verder Barry Callebaut, PSP Swiss Property, EFG International, MCH Group, DocMorris en Montana Aerospace. Hervat bij Kudelski en Infracore. Andere profielbron nodig voor Bell (503), Zurich, Leonteq en ARYZTA (onvoldoende tekst).

Dezelfde drie gehashte Londense werkboeken en opdrachten als hieronder. Besloten Activities, Lines en Primary met suffix -20261219d.json gecontroleerd tegen de drie rapporthashes. Coverage-delta-20261219d.csv bevat alle elf nieuwe regels zonder koerswaarden. Geen aangetoond toegestane officiële dagbron voor die regels. pending-tapes met Seven van 17 en Oslo, Four en Two van 18 december geeft zeven lege wachtrijen. Per bedrijf en beurs +0, geen nieuwe eerste of laatste dag. Coverage-20261218h.csv blijft geldig met 823 bedrijven en 18.819 paren. Geen nieuwe toelating, adapter, kalender of operationele markt.

Geslaagd: npm test, history:test, 115 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, kandidaatdiagnostiek en hoofdnoteringen

Basis 5fbe63e4, Actions 50435584839 READY, TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 stopte na vijf archieven. Download kandidaatrapporten via GitHub geweigerd (403). Geen bevestigde capture van de fout of geïdentificeerde notering. Gebruik bij beschikbaarheid uitsluitend de toegestane besloten replay met bijbehorende catalogus en tijd na ophalen. De nulgebaseerde catalogIndex en vaste codes onderscheiden ontbrekende quote, identiteit, valuta, URL, hashvorm en ongeldige/toekomstige tijd zonder bronwaarden. Beide historische integratietests slagen inclusief acht negatieve gevallen per markt. Geen omzetting naar SESSION_UNVERIFIED. Een hashvorm bewijst geen authenticiteit, ruwe quote kan ontbreken en afwijkende herverzegeling van forwardArchive blijft verboden. Eerst bytes en projectie bewijzen en een bestaande append-only route aantonen. Geen workflowwijziging.

Draai node scripts/research/primary-lines.mjs met besloten Activities-20261219b.json en Lines-20261219b.json. Met --details komt dit overeen met Primary-20261219c.json (hash gecontroleerd). Onderzoeksselectie van 1530 Londense en 465 Zwitserse regels. Controle per klasse voor 3 respectievelijk 10 hoofdnoteringen. Van tien AIM-kandidaten blijven AGY, ARC, BRCK, EDX en VAST over voor onderzoek naar toegestane officiële dagbronnen. AYM, BCE, CORO en SOU hebben herhaalde jaarmatches, SNDA een andere ISIN bij dezelfde ticker. Apart houden zonder opvolging te veronderstellen. Hervat de brede activiteitstoets bij CDGP en CHAR en de 25 resterende SIX-regels.

pending-tapes met Seven van 17 en Oslo, Four en Two van 18 december geeft nul open sessies voor alle zeven markten op 17 en 18 december. Per bedrijf en beurs +0, Coverage-20261218h.csv blijft geldig met 823 bedrijven en 18.819 officiële paren. Geen nieuwe toelating, kalender, adapter of operationele markt.

Geslaagd in Cloud: npm test, history:test, 115 onderzoekstests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, 1 bestaande XOSL-waarschuwing).

## Actueel checkpoint — 19 december 2026, Londense aandelenklassen en AIM

Basis be8fca94, Actions 50422798425 geslaagd en READY. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 stopte bij kandidaatidentiteiten Milaan en Oslo na vijf archieven. pending-tapes.mjs met Seven van 17 en Oslo, Four en Two van 18 geeft zeven lege wachtrijen. Geen nieuwe gesloten sessie. Per markt en bedrijf +0, Coverage-20261218h.csv blijft geldig (823 bedrijven, 18.819 officiële paren). Geen nieuwe kalender, adapter, technische of operationele markt of toelating.

De officiële LSE Instrument Name geeft bij 54 van 1.530 regels aanwijzingen voor preferente, converteerbare of stemrechtloze aandelen. Controleer de precieze rechten onafhankelijk. Zes AIM-regels apart (BMT, CCPA, CCPC, HVTB, JHDA, LTHP). BMT en BMTO delen een onderneming, alleen BMTO gaat door naar controle hoofdnotering. De uitkomst bij een ontbrekende of ambigue beursregel blijft geblokkeerd.

AIM +8 activiteitsregels voor zeven ondernemingen (BMIN, BMT/BMTO, BBSN, BRCK, CLBS, CAM, CER). KDNC als investeerder apart. BMIN noemt Botswana Stock Exchange zonder bevestigde tweede ticker. Geen automatische overdracht van rechten, identiteit of koersen. BRCK verklaart onder Rule 26 uitsluitend AIM en heeft een maand- en jaarmatch. Van elf verklaringen blijven tien kandidaten na controle van de handelsregel. AXV blijft apart. Voor daginvoer ontbreekt nog aangetoond toegestane officiële koersdekking.

Zelfde drie gehashte LSE-invoerbestanden en opdrachten als eerder. Bewijs in research/admission/2026-12-19, samenvattingen bij de selectie van 18 december. Besloten Activities-20261219b.json en Lines-20261219b.json gecontroleerd tegen de hashes. Eerdere a-uitvoer hoort bij be8fca94.

Hervat bij CDGP en CHAR. Nog 374 AIM-regels voor activiteit en hoofdnotering en 26 voor hoofdnotering alleen. Alternatieve bronnen nodig voor BOW, BPM, BTG, BUCE, BUR, CMCL, CLX, CMET, CASP, CTAI, CAV, CLBX, CCP en CAML (403 of 503). BUC en CEPS vereisen nader bewijs van operationele activiteiten. Houd de 14 recente Londense regels en SIX 22 Mid & Small Cap en drie Blue Chip als deelgroepen bij. Volgende dagrun tegen Closed-20261218.json controleren.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase.

## Actueel checkpoint — 19 december 2026, AIM en secundaire handelsplaatsen

Basis 30938603, Actions 50407522413 geslaagd en READY. TEST alleen gelezen (d23c1abf HISTORY_TEST_PASSED). Dagrun 50363710245 stopte bij de kandidaatidentiteiten voor Milaan en Oslo na vijf archieven. pending-tapes.mjs met Seven van 17 en Oslo, Four en Two van 18 toont zeven lege wachtrijen. Geen nieuwe gesloten sessie. Per bedrijf en beurs +0, 823 bedrijven met 18.819 officiële paren. Coverage-20261218h.csv blijft geldig. Geen nieuwe kalender, adapter, technische of operationele markt of toelating.

AIM +13 activiteiten (ARC AAU ATC AURR AVCT AVG BGO BCE BZT BIG BVXP BIRD BOR). Bronnen en HTML-hashes in research/admission/2026-12-19. De controle bindt de peildatum aan het bronbestand, de notering en de eenheid. ARC en BCE verklaren onder Rule 26 geen andere handelsplaats en hebben een maand- en jaarmatch. Negen kandidaten na handelsregelcontrole, AXV blijft apart. BZT noemt Aquis als secundaire markt onder BZT.GB en gaat naar CHECK_SECONDARY_VENUE, zonder overdracht van koersen of identiteit. Geen bewijs voor opslag van officiële dagkoersen toegevoegd.

Zelfde gehashte LSE-invoer en opdrachten als eerder. Samenvattingen bij de selectie van 18 december. Besloten Activities-20261219a.json en Lines-20261219a.json gecontroleerd tegen de hashes. De bedrijfsuitvoer was bij herhaling bytegelijk. De k-uitvoer hoort bij 30938603.

Hervat bij BMIN, BOW en BPM. AIM 388 regels voor activiteit en hoofdnotering, 21 voor hoofdnotering alleen. Gebruik andere officiële bronnen voor ARBB, AREC, AST, BOOM, ATOM, AUTG, BLOE en BOKU (403), toets bij BEM en BLU de bedrijfsactiviteit nader. Behoud de resterende 14 recente Londense controles en SIX 22 Mid & Small Cap en drie Blue Chip als deelgroepen. Gebruik Closed-20261218.json bij de volgende dagrun.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase.

## Actueel checkpoint — 19 december 2026, AIM en SIX (broncontrole 18 december UTC)

Basis 077d2323, Actions 50388253918 geslaagd en READY. TEST alleen gelezen, d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 stopte bij kandidaatidentiteiten XMIL en XOSL na vijf archieven. pending-tapes.mjs met Seven van 17 en Oslo, Four en Two van 18 geeft zeven lege wachtrijen. Geen nieuwe gesloten sessie. Per beurs en bedrijf +0, Coverage-20261218h.csv blijft geldig (823 bedrijven, 18.819 officiële paren). Geen nieuwe kalender, adapter, toelating, complete of operationele markt.

AIM +7 activiteitsbewijzen voor ABDP, AGY, AEO, AOM, ANP, APTA en ATM. Agronomics apart op grond van het gepubliceerde investeringsbeleid. https://www.allergytherapeutics.com/investors/aim-rule-26/ bevestigt uitsluitend AIM. AGY GB00B02LCQ05 in GBX heeft één jaarmatch en een unieke maandmatch. Van acht verklaringen blijven zeven kandidaten voor dagbrononderzoek, AXV blijft apart. Nog geen bewijs voor officiële dagwaarden en archivering. SIX Geberit via de wereldwijde productsite bevestigd, hoofdnotering open. Schweizerische Nationalbank apart wegens wettelijk monetair mandaat. PUBLIC_MANDATE en INVESTMENT laten een bestaande blokkade op de beursregel intact.

Zelfde drie gehashte LSE-bronbestanden en opdrachten als eerder. Handmatige bronbeoordelingen met URL en hash in issuer-pages.json en aim-declarations.json. Besloten Activities-20261218k.json en Lines-20261218k.json naast de eerdere rapporten. Beide hashes gecontroleerd. De eerdere i- en j-uitvoer hoort bij 077d2323.

Hervat bij de overige AIM-bedrijven vanaf ARBB (401 regels voor activiteit en hoofdnotering in heel AIM), 14 recente Londense regels over alle segmenten en SIX (22 Mid & Small Cap en drie Blue Chip). Gebruik andere bronnen voor 80M, ABDX, ACSO, AET, ALU, AMCO, ASY, ANG, ANGS (403), Metall Zug (404), Zurich (geen leesbare inhoud) en Lindt (webwinkel zonder groepsbewijs). Controleer nieuwe sessies via de bestaande kalender.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase.

## Actueel checkpoint — 18 december 2026, naamswijzigingen en handelsregels

Basis 404985ac, Actions 50367597413 geslaagd en READY. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 na vijf archieven geblokkeerd op kandidaatidentiteit Milaan en Oslo. pending-tapes.mjs met Seven van 17 en Oslo, Four en Two van 18 toont zeven lege wachtrijen. Geen nieuwe gesloten sessie of opslag. De 727 paren van de dagrun zijn al meegeteld. Per beurs en bedrijf +0, 18.819 bevestigde paren bij 823 bedrijven. Closed-20261218.json opnieuw op hash gecontroleerd. Coverage-20261218h.csv blijft geldig. Geen nieuwe kalender, adapter, technische of operationele markt of toelating.

Londen +3 activiteiten (AXV, SRVL, AEP). Meantime Resources omschrijft zich als investing company en staat apart. Companies House 14052251 bevestigt de overgang van AXIES VENTURES LTD naar PLC op 9 oktober. De AIM Rule 26-verklaring bevat hetzelfde nummer en uitsluitend AIM. uk-name-changes.json koppelt deze handmatige controle aan de vaste bronbewijzen. MOH en NEWS hebben geen sluitend bewijs voor afwijkende rechtsvorm of naam. Niet samenvoegen. De tweede controle in lse-line-history.mjs houdt AXV apart wegens een ambigue handelsregel. Van zeven kandidaten na de verklaringen blijven zes met een eenduidige maandmatch voor dagbrononderzoek. Geen toelating via ticker.

SIX +8 activiteiten (Swisscom, UBS, Kühne + Nagel, Sandoz, Amrize, SFS, Highlight Event & Entertainment en Swiss Prime Site). Controleer hoofdnotering en bij holdings de feitelijke bedrijfsvoering voor toelating. Zie issuer-pages.json voor bron, peildatum en hash. Zelfde drie LSE-invoerbestanden als eerder. Besloten Activities-20261218i.json en Lines-20261218j.json zijn de definitieve uitvoer. Lines-20261218i.json is achterhaald. Alle hashes van de definitieve uitvoer gecontroleerd.

Hervat 23 Mid & Small Cap, vier Blue Chip en 14 recente Londense activiteitscontroles. Gebruik alternatieve officiële bronnen voor 1947, AKN, LRES, AGI, AMC, Kudelski, DocMorris, Julius Bär en Geberit (403). TEK4 vereist bewijs van de groepsrelatie. Mantle vraagt beoordeling van het investeringskarakter. Zurich gaf geen leesbare activiteit. Laat individuele conflicten apart tijdens de brede aansluiting.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase.

## Actueel checkpoint — 18 december 2026 na dagrun, zeven markten

Fast-forward naar 13d8e0a1. Vorige regressie 50347351223 geslaagd, publicatiebewijs toen BLOCKED wegens verouderde sessies. TEST alleen gelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50363710245 archiveerde vijf markten en faalde daarna bij kandidaatcontrole. XMIL 360 en XOSL 244 blijven geblokkeerd met CANDIDATE_QUOTE_IDENTITY_MISMATCH. Geen officiële paren voor deze kandidaten. Geen nieuwe toelating, kalender, adapter of complete markt. Geen wijziging aan dagketen, planning, voorspellingen of uitrol.

727 nieuwe paren uit de bestaande dagrun, 0 extra schrijfacties. 823 bedrijven met 18.819 bevestigde paren t/m 18 december. Vanaf 13 november XAMS 1.996 (+76), XBRU 2.519 (+97), XPAR 13.333 (+513). Vanaf 17 november XDUB 339 (+14), XLIS 632 (+27). Op 18 december 162 zonder handel, twee niet genoteerd, acht ontbrekend en geen onbevestigd volume bij de geverifieerde paren. Parijs ALBOU FCMC MLGL MLHA2 MLIME ALLEX MLSJA opnieuw ontbrekend. ALPG opnieuw open na NO_TRADES op 17 december en een eerder gat op 11 december. Herstel uitsluitend met passend officieel dagbewijs, behoud twee oudere prijsconflicten. De nieuwe continuïteitscontrole toetst historische grenzen, aantallen en eerdere herstelregels en onderscheidt eerste, herhaalde en terugkerende problemen.

Voor DUB en LIS dezelfde interne EQUITIES/CURRENT_TRADING_DAY-controle als hieronder. ZIP's verwijderd. seven-tapes.mjs MAP 2026-12-18 XDUB XLIS met en zonder --details als Two-20261218.json en .summary.json. 11 en 25 vergelijkbare transactieparen stemmen overeen met officiële waarden, drie en twee vragen controle, twee en zeven zonder geschikte transactie. Geen prijzen daaruit overgenomen. tape-transitions.mjs per MIC met 2026-12-18T19:02Z, Seven-20261217.json en Two-20261218.json. pending-tapes.mjs met Seven van 17 en Four, Oslo en Two van 18 geeft zeven lege wachtrijen.

Besloten onder /workspace/Koersplein-overzicht-361b. listing-reconciliation.mjs 2026-12-18T19:02Z FIRDS-20261212.json Four-20261218.json Oslo-20261218.json Two-20261218.json en post-refresh-review.mjs 2026-12-17 2026-12-18 Closed-20261217.json Listing-20261218.json. --details als Listing-20261218.json en Closed-20261218.json, beide hashes gecontroleerd tegen research/admission/2026-12-18. Coverage-20261218h.csv bevat 1.503 regels zonder prijzen. Gebruik Closed-20261218.json als volgende basis. Hervat de 26 Zwitserse en 18 recente Londense activiteitscontroles en gebruik voor kandidaatidentiteiten alleen onafhankelijk bewijs. Geen herhaling van deze transactiebestanden.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase.

## Actueel checkpoint — 18 december 2026, Oslo en Zwitserse selectie

Basis 41534aae, Actions 50321609353 geslaagd en READY. TEST alleen uitgelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50129581251 stopte op XMIL-identiteit na vijf markten. Geen nieuwe kalender, dagadapter, toelating, technisch complete of operationele markt. Geen aanpassing aan planning, dagketen, voorspellingen of uitrol.

Euronext https://marketdata.euronext.com/data-reporting-service/trades-file/download/EQUITIES/CURRENT_TRADING_DAY/OSL voor dezelfde interne controle onder artikel 1 als op 17 december. seven-tapes.mjs MAP 2026-12-18 XOSL met en zonder --details. ZIP verwijderd. Oslo-20261218.json en .summary.json besloten naast Seven-20261217.json. 244 regels, 220 met transacties zonder officiële referentie, 12 te controleren en 12 zonder geschikte transactie. Geen bewijs van handelsloosheid of officiële dagprijzen. Per beurs en bedrijf +0 officiële paren. Coverage-20261218d.csv blijft geldig, 823 bedrijven en 18.092 bevestigde paren t/m 17 december.

node scripts/research/tape-transitions.mjs XOSL 2026-12-18T17:04Z Seven-20261217.json Oslo-20261218.json vergelijkt twee gesloten sessies per MIC en ISIN. Geen koppeling tussen handelsplaatsen. Zeven noteringen missen beide dagen een geschikte transactie, drie vragen beide dagen controle. Zie oslo-current.json en oslo-transitions.json onder research/admission/2026-12-18. --details uitsluitend besloten in Transitions-20261218g.json. Hash gecontroleerd.

SIX Mid & Small Cap +7 activiteiten (Warteck, Tradition, Bellevue, SF Urban Properties, Arbonia, Meier Tobler en Plazza). Castle Private Equity en Xlife Sciences apart als investeringsmaatschappijen. Controleer bij vastgoed ook eigen bedrijfsvoering. 56 hoofdnoteringen open, 26 regels voor activiteit en hoofdnotering, 67 voor notering en 29 voor uitgever, drie investeringsregels. Zelfde LSE-invoer en opdrachten als eerder. Hashes van Activities-20261218g.json en Lines-20261218g.json gecontroleerd. Londen ongewijzigd. Hervat bij de resterende 26 Zwitserse en 18 recente Londense activiteitscontroles, met alternatieve bronnen voor Novavest (403), Leonteq, AEVIS en Cham (onvoldoende inhoud).

Na kalendervrijgave 17:15 UTC dezelfde EQUITIES-route voor AMS BRU MIL PAR. ZIP’s verwijderd. Four-20261218.json en .summary.json via seven-tapes.mjs MAP 2026-12-18 XAMS XBRU XMIL XPAR. Als hierboven met Four in plaats van Oslo en 17:16Z per MIC de vergelijking herhalen. Besloten MIC-Transitions-20261218g.json. Aantallen bruikbare transactieregels per notering / hercontrole / geen geschikte transactie: XAMS 71/5/4, XBRU 91/6/8, XMIL 266/38/56, XPAR 479/33/152. Geen officiële koersparen afgeleid. pending-tapes.mjs met Six en Oslo van 16, Seven van 17, Oslo en Four van 18 geeft zeven lege wachtrijen. Eerstvolgende stap na 18:15 UTC alleen XDUB en XLIS toevoegen, daarna dagrun uitlezen en per bedrijf reconciliëren.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase (nul fouten, bestaande waarschuwing XOSL).

## Actueel checkpoint — 18 december 2026, bankactiviteiten en resterende selectie per segment

Basis a2caad0b, Actions 50301085357 geslaagd en READY. TEST alleen uitgelezen op d23c1abf HISTORY_TEST_PASSED. Dagrun 50129581251 strandde op XMIL-identiteit na vijf markten. pending-tapes.mjs met Six-20261216, Oslo-20261216 en Seven-20261217 vindt zeven lege wachtrijen voor 16 en 17 december. Sessie 18 december nog open. Per bedrijf en beurs +0 paren, geen nieuwe kalender, adapter, toegelaten onderneming, technisch complete of operationele markt. Besloten Coverage-20261218d.csv blijft geldig (823 bedrijven, 18.092 paren t/m 17 december).

Twaalf bankactiviteiten geverifieerd op de eigen websites. Zie issuer-pages.json voor URL, datum en HTML-hash. Voor Glarus de rechtstreekse HTTPS-pagina gebruikt. Activiteitsbewijs met dezelfde URL en hash voor verschillende LEI’s wordt geweigerd. Dezelfde onderneming mag afzonderlijk gecontroleerde aandelenklassen hebben. Geen automatische bevestiging van hoofdnotering of koersrechten. Bronbestanden LSE en opdrachten gelijk aan eerder. Besloten Activities-20261218f.json en Lines-20261218f.json naast de e-bestanden, beide hashes gecontroleerd. De Londense regels bleven gelijk.

Alle taken tellen per groep op tot het aantal regels voor Londen (1.530) en SIX (465). Bij SIX betekent groep “null” dat een segment ontbreekt (219 regels). Van 181 Mid & Small Cap-regels wachten 49 van 48 ondernemingen op hoofdnotering, 35 op activiteit en hoofdnotering, 67 op noteringscontrole en 29 op uitgevercontrole. Eén investering staat apart. Bij recente Londense noteringen wachten 18 op activiteit en hoofdnotering. Voor zes AIM-kandidaten ontbreekt een bewezen dagbron.

Hervat na sluiting met de nieuwe sessie en de toegestane officiële dagbestanden. Verwerk daarnaast voor SIX de resterende vastgoed- en industriële ondernemingen en onderscheid eigen bedrijfsvoering van beleggingsvehikels. Gebruik andere officiële bronnen voor Genève (400), PSP, nebag, Wise, Coiled en Abenojar (403) en Halo (geen leesbare activiteit). Bevestig de hoofdnoteringen onafhankelijk.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase.

## Actueel checkpoint — 18 december 2026, aandelenklassen en bedrijfsactiviteiten

Basis d86b3573, Actions 50281780867 geslaagd en READY. TEST alleen uitgelezen, d23c1abf HISTORY_TEST_PASSED. Dagrun 50129581251 gestopt op XMIL-identiteit na vijf markten. pending-tapes.mjs met Six-20261216, Oslo-20261216 en Seven-20261217 toont geen open transactiebestanden voor 16–17 december. Sessie 18 december nog open. Geen nieuwe kalender, adapter, toelating, volledige of operationele markt. Per bedrijf en beurs +0 paren. Besloten Coverage-20261218d.csv blijft geldig (1.503 regels, 823 met samen 18.092 bevestigde paren t/m 17 december).

Zelfde drie LSE-bronhashes en opdrachten als hieronder. Activities-20261218e.json en Lines-20261218e.json besloten naast de d-bestanden (d hoort bij d86b3573). Beide nieuwe detailhashes kloppen met research/admission/2026-12-18. Per segment onderscheidt issuer-activities.mjs noteringen en unieke LEI’s met activiteitsbewijs. Geen overdracht tussen ISIN’s. Swatch telt eenmaal als onderneming en tweemaal als notering. De tests dekken ook ontbrekend bewijs voor één klasse en dubbel bewijs.

Mid & Small Cap Shares +18 activiteitsregels voor 17 ondernemingen, nu 37 regels voor 36 ondernemingen met open hoofdnotering. BB Biotech en AIM Gunsynd apart wegens investeringsbeleid. Gunsynd gebruikt de unieke register-LEI bij ontbrekende bron-LEI. Handmatig beoordeelde bronnen en hashes in issuer-pages.json. Geen toestemming voor koersopslag afgeleid. Voor zes AIM-kandidaten blijft een officiële dagbron nodig.

Hervat de 47 Zwitserse Mid & Small Cap-regels en 18 recente Londense regels voor activiteit en hoofdnotering. Dit zijn deelgroepen, daarnaast blijven identiteitscontroles open. Begin bij de kantonale banken en de overige AIM-bedrijven. Gebruik alternatieve officiële rapporten voor onder meer TX Group, Kudelski, EFG, HUBER+SUHNER, MCH, Montana Aerospace en Rift Helium (403), Bell Food en Chill Brands (503), SFS (404) en ARYZTA (onvoldoende inhoud). Controleer na sluiting eerst de nieuwe sessie.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase.

## Actueel checkpoint — 18 december 2026, Zwitserse en Londense bedrijfsactiviteiten

Basis c09ea9b1, Actions 50262031703 geslaagd en READY. TEST alleen gelezen, d23c1abf HISTORY_TEST_PASSED. Dagrun 50129581251 gestopt bij XMIL-identiteit na vijf markten. pending-tapes.mjs met Six-20261216, Oslo-20261216 en Seven-20261217 geeft zeven lege wachtrijen voor 16–17 december. Vandaag nog geen gesloten sessie. Geen nieuwe adapter, kalender, markt, toelating of opslag. Per bedrijf en beurs +0. Besloten Coverage-20261218d.csv uit Closed-20261217.json bevat eerste en laatste dag en aantallen, lege velden bij ontbrekend bewijs. 823 bedrijven met 18.092 bevestigde paren. Archiefgrenzen gelijk aan 17 december.

Zelfde drie gehashte LSE-bestanden en opdrachten als hieronder. Onder /workspace/Koersplein-overzicht-361b zijn Activities-20261218d.json en Lines-20261218d.json gecontroleerd tegen de nieuwe rapporthashes. Voor de c-bestanden geldt commit c09ea9b1. issuer-pages.json bevat bron, datum en HTML-hash per handmatig gecontroleerde activiteit. De controle vereist één register-LEI, overeenkomst met een aanwezige beurs-LEI en de peildatum van dit bewijs.

Acht Mid & Small Cap-activiteiten bevestigd (ams-OSRAM, Oerlikon, CPH, Stadler Rail, Bucher Industries, Elma Electronic, Cicor en Clariant). Hoofdnoteringen open. Mendell Helium produceert helium in Kansas. https://mendellhelium.com/investors noemt uitsluitend AIM maar draagt de titel Aquis Rule 4.14, dus apart houden. Reabold noemt zich investing company en valt af. Hervat bij 66 resterende Zwitserse Mid & Small Cap-regels en 19 recente Londense regels voor activiteit en hoofdnotering. Gebruik voor B&M, Lindt, Barry Callebaut en Novartis een andere officiële bron na HTTP 403. AEP-domein te koop, niet gebruiken. Zes AIM-kandidaten blijven zonder bewezen officiële dagbron.

Geslaagd: npm test, history:test, alle researchtests, archiefverificatie, Parijse exportcontrole en audit:codebase (0 fouten, bestaande waarschuwing XOSL).

## Actueel checkpoint — 18 december 2026, Londense noteringshistorie en Vast Resources

Basis f1eb5aa4, Actions 50244735933 geslaagd en READY. TEST alleen gelezen (d23c1abf). Dagrun 50129581251 strandde op XMIL-identiteit na opslag voor vijf markten. Bestaande dekking 823 bedrijven, 18.092 paren t/m 17 december. Geen openstaande Euronext-transactiebestanden voor de zeven markten op 16–17 december. Sessie 18 december nog open. Per markt en bedrijf nul nieuwe paren, geen nieuwe toelating of dagkoppeling.

Vier extra bedrijfsprofielen via issuer-activities.mjs. https://vastplc.com/aim-rule-26/ bevestigt AIM als enige notering. Hoofdnotering Arbuthnot Banking Group, Videndum en The Smarter Web Company nog toetsen, bij de laatste ook bedrijfsactiviteiten versus bitcoinbezit. Besloten bestanden in /workspace/Koersplein-overzicht-361b zijn Activities-20261218c.json en Lines-20261218.json. Beide hashes gecontroleerd tegen research/admission/2026-12-18.

Bron https://www.londonstockexchange.com/en/reports/secondary-markets via latest.json. Daily Orderbook Trading.xlsx van 17 december (SHA256 567a7ddb566d5b72f1d0953271785204a6b89bfa201f9e1324303755ebb5445f) bevat alleen aggregaten. Trading statistics November 2026.xlsx (141cc89d1d8e51d2a55ec34fc8025b0ce29e16cdbab7b5d1a3e5cb481b0ca84c) als equities.xlsx met openpyxl en node scripts/research/lse-line-history.mjs Activities-20261218c.json equities.xlsx verwerken. Alleen referentievelden, bronbestanden verwijderd. Geen bewijs voor officiële dagparen of duurzame koersopslag.

1.423 maandregels en 1.725 jaarregels. Van 1.530 noteringen kwamen 1.345 overeen, 152 ontbraken in november (handel onbekend), 22 vragen identiteitscontrole en 11 waren ambigu. Bij 36 regels komt dezelfde ticker bij een andere ISIN voor, 63 hebben meerdere jaarmatches. Controleer een officiële dagbron voor AYM, CORO, EDX, SOU, SNDA en VAST. Koppel nooit op ticker alleen, vooral bij AYM, CORO, SOU en SNDA. Hervat daarnaast de 21 recente Londense en 74 Zwitserse Mid & Small Cap-controles.

Geslaagd: npm test, npm run history:test, alle research/test-*.mjs, archiefverificatie en Parijse exportcontrole. Audit 0 fouten, 1 bestaande waarschuwing XOSL.

## Actueel checkpoint — 18 december 2026, AIM-verklaringen en Zwitserse activiteiten

Basis 9fb74b32 (50229103171 geslaagd en READY). TEST d23c1abf alleen
gelezen. Dagrun 50129581251 strandde op Milaan na vijf archieven.
pending-tapes.mjs met de drie eerdere rapporten gaf zeven lege
wachtrijen voor 16 en 17 december. Geen nieuwe gesloten sessie.
Per bedrijf en beurs 0 nieuwe paren. Archiefgrenzen gelijk aan
checkpoint 17 december na sluiting. Geen nieuwe kalender, dagadapter,
toelating, complete of operationele markt. Dagverwerking, planning,
voorspellingen, uitrol en archief bleven ongewijzigd.

Zelfde issuer-activities.mjs-opdracht en gehashte LSE-invoer als hieronder.
--details besloten als Activities-20261218b.json, hash gecontroleerd tegen
research/admission/2026-12-18/issuer-activities.json. Voor de eerdere
Activities-20261218.json hoort het bewijs uit 9fb74b32. De bedrijfswebsites
zijn handmatig beoordeeld, bezoekdatum, URL en HTML-hash in issuer-pages.json.
De controle vergelijkt de geselecteerde AIM-verklaringen met een aparte
lijst op ISIN, LEI, eenheid, markt, symbool, URL, hash en strekking.
Geen automatische herbevestiging van de inhoud na een websitewijziging.

Londen 8 extra activiteiten. Johnson Matthey, Baltic Classifieds, Helical
en Meridian Mining vragen hoofdnoteringsbewijs. Coro Energy, Sound Energy,
Sunda Energy en EDX Medical sluiten aan op de AIM-lijst van 30 november.
EDX vermeldt een aanvraag, de LSE-lijst ondersteunt de feitelijke toelating.
Samen met Anglesey Mining 5 GBX-regels voor dagbroncontrole. Controleer
de actuele identiteit en officiële opening en sluiting inclusief bewijs
voor toegestane interne opslag vóór toelating. De verklaringen geven
geen koersrechten. Binnen de 47 recente regels blijven 25 voor beide
controles en 9 voor hoofdnotering, 8 apart en 5 voor dagbroncontrole.

Zürich 11 extra bedrijfsprofielen voor Mid & Small Cap (Basilea, BioVersys,
Molecular Partners, Idorsia, Kuros, Temenos, PolyPeptide, Newron, Sulzer,
medmix en Implenia). Voor deze 11 blijft de hoofdnotering open. Vervolg
met de 74 andere Mid & Small Cap-regels en de 25 recente Londense regels.
Een projectbeschrijving bewijst geen productie of omzet.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

## Actueel checkpoint — 18 december 2026, bedrijfsactiviteiten en FCA-categorieën

Basis 06c31150 (50214162555 geslaagd en READY). TEST d23c1abf alleen
gelezen. Dagrun 50129581251 stopte op Milaan na vijf archieven.
pending-tapes.mjs over 16 en 17 december gaf zeven lege wachtrijen.
Per beurs en bedrijf 0 nieuwe paren, archiefgrenzen gelijk aan het
checkpoint 17 december na sluiting. Geen nieuwe kalender, adapter,
toelating of complete markt. Geen verandering in planning, dagketen,
archief, uitrol, grootboek of voorspelmachine.

node scripts/research/issuer-activities.mjs Segment-issuers-20261218.json Issuer.xlsx Instrument.xlsx
met dezelfde twee officiële rapporten en bestandscontroles als bij
lse-segments.mjs. --details besloten als Activities-20261218.json naast
de invoer. Hash gecontroleerd tegen research/admission/2026-12-18/issuer-activities.json.
issuer-pages.json bevat bezoekdatum, URL en SHA256 van de bedrijfsbronnen.
Handmatige duiding van de bedrijfsbeschrijving, geen bewijs van omzet
of productie. Websitehashes betreffen de HTML op de controledag.

Londen, 915 eerder doorgestuurde regels. 60 fondsen, 12 shells,
13 secundaire noteringen, 24 afwijkende rechten, 11 schuldinstrumenten
en 1 categoriecontrole apart. Resterend 788 voor beide controles, 5
voor hoofdnotering en 1 voor dagbron. Van de 47 met startdatum 2026
blijven 33 voor beide controles. First Tin heeft projectactiviteit,
maar mist in deze lijst een FCA-categorie voor de Main Market.
Compass, Reckitt, IHG, IntelliAM en Redcentric hebben activiteitssignalen.
Anglesey Mining (AYM, GB00BVMZHW05, GBX) bevestigt de exclusieve
AIM-notering in de Rule 26-verklaring. Controleer actualiteit, ISIN en
een officiële dagbron met bewijs voor besloten opslag. De bestaande
Yahoo-preflight bewijst geen officiële koersdefinitie of bewaarbevoegdheid.

Zürich, beide Sparks-kandidaten bekeken. Orell Füssli drukt bankbiljetten,
hoofdnotering controleren. Alpine Select noemt zich beleggingsmaatschappij,
apart gehouden. 94 andere kandidaten voor beide controles. Vervolg met de
33 recente Londense regels en 85 Mid & Small Cap-regels via bedrijfsbronnen.
Geen rechten op publicatie of gebruik van koersen afgeleid.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

## Actueel checkpoint — 18 december 2026, uitgevende instellingen Londen en Zürich

Basis 37d6a182 (50198519499 geslaagd en READY). TEST d23c1abf alleen
gelezen. Dagrun 50129581251 faalde op Milaan na opslag vijf markten.
pending-tapes.mjs met de drie eerdere rapporten gaf voor alle zeven
markten geen open controles op 16 en 17 december. Geen nieuwe afgesloten
sessie. Per markt en bedrijf 0 nieuwe koersparen, archiefgrenzen gelijk
aan checkpoint 17 december na sluiting. Geen nieuwe technische of
operationele markt, adapter, kalender of toelating. Geen wijziging in
dagketen, archief, planning, uitrol of voorspellingen.

node scripts/research/segment-issuers.mjs London-20261218.json Segments-20261218.json MAP16 MAP17 GOLD
met --details geeft report en result. Result besloten naast de invoer
als Segment-issuers-20261218.json. Hash gecontroleerd tegen
research/admission/2026-12-18/segment-issuers.json.
MAP16 uit de eerdere ANNA-controle. MAP17 volgens GLEIF/ANNA
https://mapping.gleif.org/api/v2/isin-lei/77693340-8155-4bb1-9f1c-7bc46d68aa49/download
GOLD volgens GLEIF Golden Copy 18 december 00 UTC, 3532420 regels
https://goldencopy.gleif.org/storage/golden-copy-files/2026/12/18/1314560/20261218-0000-gleif-goldencopy-lei2-golden-copy.csv.zip
Hash en bestandsnaam gecontroleerd in isin-map.py en gleif-entities.py.
Tijdelijke nieuwe ZIP's verwijderd. Gebruik uitsluitend voor identificatie
onder eerdere GLEIF-voorwaarden. Geen rechten op koersen afgeleid.

Londen 1530 regels. 1181 unieke rechtspersonen voldoen aan registercontrole.
Van 40 extra ISIN's voldoen 29 (30 regels, 25 uitgevers), 20 regels door
naar activiteit en hoofdnotering. Totaal 915 daarvoor, 342 notering
controleren, 273 uitgever controleren. TIME en TRB wel gekoppeld op 16,
niet op 17 december. Behoud beide voor controle van officiële wijzigingen.
Zürich 465 regels. 382 unieke rechtspersonen voldoen. Van 20 extra
combinaties 16 registermatches, alle 16 nog notering controleren.
Totaal 96 door naar activiteit en hoofdnotering, 310 notering en 59
uitgever controleren. De tellingen gelden per beurs en kunnen overlappen.
Hervat met officiële bedrijfsprofielen en hoofdnoteringsbewijs voor de
47 doorgestuurde Londense regels met startdatum 2026 en de 2 Sparks-regels.
Controleer expliciet de 16 Zwitserse koppelingen op gewijzigde effecten.
Geen automatische afleiding van bedrijfsactiviteit uit registerstatus.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

## Actueel checkpoint — 18 december 2026, officiële segmentlijsten Londen en Zürich

Basis a2839712 (50179628431 geslaagd en READY). Dagrun 50129581251
geblokkeerd op Milaan na opslag vijf markten. TEST d23c1abf alleen gelezen.
pending-tapes.mjs over 16 en 17 december met de drie eerdere rapporten
geeft voor alle zeven markten geen open sessies. Nieuwe opslag per bedrijf
en beurs 0. Archief ongewijzigd, zie grenzen in checkpoint na sluiting
17 december. Geen nieuwe adapter, kalender, toelating of operationele markt.
Geen verandering aan planning, dagelijkse keten, voorspellingen of uitrol.

### London Stock Exchange
https://www.londonstockexchange.com/reports verwijst naar latest.json onder
https://docs.londonstockexchange.com/reports/issuers/ en /reports/instruments/.
Beide gepubliceerd op 1 december voor 30 november 2026.
https://docs.londonstockexchange.com/reports/issuers/Issuer%20list.xlsx
https://docs.londonstockexchange.com/reports/instruments/Instrument%20list.xlsx
Hashes en werkbladcontrole in scripts/research/lse-reports.py (openpyxl).
node scripts/research/lse-segments.mjs Units-20261217.json Issuer.xlsx Instrument.xlsx
met --details alleen besloten als London-20261218.json naast Units.
1497 regels Companies en 1530 SHRS-regels voor 1509 ISIN's. AIM 602,
Main Market 894, SFS 31 en alleen tot handel toegelaten 3. De match
vereist dezelfde naam, oprichtingsland en markt voor de uitgeverslijst.
1466 eerdere regels op ISIN, symbool en eenheid gekoppeld. 29 afwezig
in Shares, 3 gewijzigde regels. Geen automatische beëindiging.
41 regels met 40 nieuwe ISIN's tegenover oktober, waaronder VXI met
ontbrekend oprichtingsland. 420 AIM en 477 Main Market door naar
controle van activiteit en hoofdnotering (866 LEI's), 633 apart.
Vervolg met actuele LEI-koppeling voor de 40 en officiële issuerprofielen
voor de 35 doorgezette regels met startdatum in 2026. Een startdatum
in deze tabel bewijst geen eerste beursgang.

### SIX Swiss Exchange
node scripts/research/six-segments.mjs Units-20261217.json MAP
met --details alleen besloten als Segments-20261218.json naast Units.
MAP bevat de elf ongewijzigde SIX-bestanden uit central-europe.json
van 14 december (six01.gz t/m six08.gz en f1 t/m f3). Hash na decompressie.
49190 regels Registered/Bearer Share januari–november, inclusief aparte
handelslijnen. 445 catalogusregels plus 20 extra ISIN/valuta-combinaties.
21 combinaties met meer dan één regel op dezelfde dag en 5 met veranderde
kenmerken apart. 96 door naar actuele hoofdnotering en bedrijfsactiviteit
(85 Mid & Small Cap, 9 Blue Chip, 2 Sparks), 369 apart. Controleer
de nieuwe novemberreferenties voor EEII, Infomaniak en WISeQey op
effectwissels en actuele notering. Namen uit de bron zijn geen LEI-bewijs.

Beide detailhashes gecontroleerd tegen research/admission/2026-12-18.
Alleen referentiecontrole, geen rechten voor opslag van koersen,
modelgebruik, verspreiding of overdracht afgeleid. Geen ruwe rijen in Git.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export. openpyxl gebruikte de standaardstijl.

## Actueel checkpoint — 18 december 2026 lokale tijd, noteringseenheden

Basis 0ac873fd, Actions 50156483907 geslaagd en READY. TEST d23c1abf
alleen gelezen. Dagrun 50129581251 strandde op de identiteit in Milaan.
pending-tapes.mjs met de drie eerdere rapporten geeft voor alle zeven
markten nul open sessies op 16 en 17 december. Geen dubbele verwerking.

node scripts/research/listing-units.mjs Entities-20261216.json Tasks-20261216.json Xetra-20261217.json
met --details als besloten Units-20261217.json naast de invoer.
2148 regels, hash gecontroleerd tegen research/admission/2026-12-17/listing-units.json.
De LSE-lijst van 5 oktober en de SIX-catalogus van 29 september
zijn gedateerde referenties. Geen nieuwe actuele beurslijst bevestigd.
Londen 1498 regels waarvan 1436 GBX (100 per GBP), 5 GBP, 36 USD,
17 EUR en 4 JPY. 928 door naar segment- en hoofdnoteringscontrole,
570 afzonderlijk nakijken. Geen koers omgerekend.
Zürich 445 regels, 124 door naar die controle, 321 apart, waaronder
232 numerieke symbolen. Redenen kunnen overlappen. Voor 204 CHF-regels
45451 bestaande SIX-controles gekoppeld op ISIN, markt en valuta uit
central-europe.json van 14 december (5 januari t/m 30 november 2026).
201 met uitgeverslabel, 192 met LEI uit de onderzochte groep. Begin
met de 113 met historische referentie die door kunnen naar controle
van de actuele SIX-segmentlijst. Houd de numerieke codes buiten tickerinvoer.
Voor Londen gebruik een LSE-lijst met expliciete Main Market/AIM-verdeling.
Xetra 205 eerdere kandidaten gekoppeld aan dossiers, 200 hoofdnotering
open, 4 activiteit open. SAP heeft bewijs van beide, verifieer de
actuele notering en bruikbare officiële dagbron vóór toelating.
Geen nieuwe toelating, kalender, adapter, complete of operationele markt.
Per notering en beurs 0 nieuwe paren. De grenzen en aantallen hieronder
blijven gelijk. Dagketen, archief, uitrol en voorspellingen ongewijzigd.

Cloud geslaagd — npm test, audit:codebase (één waarschuwing Oslo), history:test,
alle researchtests, archiefreplay en Parijs-export.

## Actueel checkpoint — 17 december 2026 na sluiting

Basis 1330f9ce (regressie 49979828121 READY), fast-forward naar b8a15620.
Dagrun 50129581251 archiveerde vijf markten en faalde op XMIL
CANDIDATE_QUOTE_IDENTITY_MISMATCH. TEST alleen gelezen d23c1abf.
Geen uitrol, wijziging van verwerking, kalender, voorspellingen of register.

### Selectie
node scripts/research/entity-venues.mjs Tasks-20261216.json
met --details als Xetra-20261217.json in de besloten map naast Tasks.
T7 op 5 december opgehaald voor 7 december en Frankfurt per 1 november.
854 Xetra-regels voor handelsplaatscontrole, 844 matches op ISIN en symbool,
9 ontbrekend, IS7 apart op symbool. Van de 844 sluiten 205 ook aan op
uitgever, valuta en Frankfurtse IPO-regio (139 Prime, 25 General, 22 Basic,
19 Scale). Controleer actuele hoofdnotering en activiteit via de uitgevende
ondernemingen. Andere 639 vereisen afzonderlijke hoofdnoteringscontrole.
577 andere beursregels met hetzelfde effect apart gehouden, inclusief 51
van 928 Londen en 201 van 291 Zürich. Hervat met de officiële LSE- en
SIX-segmentlijsten. Geen nieuwe toelating, dagadapter of complete markt.

### Archief
Alleen nieuwe sessie 17 december. Zelfde Euronext EQUITIES-route en intern
controledoel als 16 december, nu inclusief OSL. ZIP's verwijderd. Geen
transactieprijzen overgenomen. Beide dagen volledig gecontroleerd via
pending-tapes.mjs met six-current en oslo-current van 16 en seven-current
van 17 december. Bewijs onder research/admission/2026-12-17.
Gebruik scripts/research/seven-tapes.mjs MAP 2026-12-17 met en zonder
--details (Seven-20261217.json en bijbehorende .summary.json).
listing-reconciliation.mjs 2026-12-17T20:56Z FIRDS-20261212.json Seven-20261217.json
en post-refresh-review.mjs 2026-12-16 2026-12-17 Closed-20261216.json Listing-20261217.json
met --details alleen besloten als Listing-20261217.json en Closed-20261217.json.
De eerdere closed-session-review vereist een lijst van vóór de dagrun.
Nieuwe vergelijking na de dagrun controleert 1503 regels en schrijft geen koersen.

Dagrun +734, eigen opslag +0 per markt. Totaal 18092 bevestigde paren
bij 823 bedrijven tot 17 december. Sinds 13 november XAMS 1920 (+75),
XBRU 2422 (+98), XPAR 12820 (+521). Sinds 17 november XLIS 605 (+26),
XDUB 325 (+14). 156 zonder handel, 2 niet genoteerd, Parijs 7 ontbrekend
(ALBOU FCMC MLGL MLHA2 MLIME ALLEX MLSJA). Controleer officiële veilingen
ODET ALESA MMB afzonderlijk, behoud archief. Twee oudere prijsconflicten
uitgesloten. XMIL 360 geblokkeerd, XOSL 230 kandidaten, 5 te controleren,
9 zonder handel. Beide +0. Hervat alleen nieuwe of ontbrekende sessies.

Koppel issuerSegment-regels op ISIN aan frankfurt/candidate-companies.json.
201 van 205 VERIFIED_OPERATING, 4 REVIEW_PENDING (VAD SVE IPOK MA10).
SAP VERIFIED_PRIMARY, DBK MIC controleren, overige 203 RESEARCH_CANDIDATE.
Herbruik bestaand bewijs en controleer voor SAP eerst actuele geldigheid
en officiële dagbron. Geen automatische overdracht van gebruiksrechten.

Na fast-forward en herstel lege tussenuitvoer alle Cloud-regressies geslaagd
(npm test, audit:codebase met bestaande Oslo-waarschuwing, history:test,
alle researchtests, archiefreplay, Parijs-export). Drie detailhashes bevestigd.

## Actueel checkpoint — 17 december 2026 lokale tijd, register en handelsplaats

Basis b60022a4, Actions 49906060124 geslaagd en READY. Dagrun
49875565465 mislukt op Milaan. TEST d23c1abf alleen gelezen.
Geen open transactiesessies voor de zeven markten op 15 en 16 december.
Geen wijzigingen aan dagketen, register, archief, planning of uitrol.

node scripts/research/europe-entity-review.mjs Europe-map-20261216.json data.zip FULL DELTA
met de twee FIRDS-bestanden van 12 december en elf wijzigingsbestanden
van 13–16 december uit eerdere checkpoints. GLEIF Golden Copy 16 december
16 UTC via https://goldencopy.gleif.org/storage/golden-copy-files/2026/12/16/1314020/20261216-1600-gleif-goldencopy-lei2-golden-copy.csv.zip
SHA256 en 3530253 regels gecontroleerd, tijdelijke ZIP verwijderd.
GLEIF https://www.gleif.org/en/meta/lei-data-terms-of-use CC0 voor
Access Service. Geen extra rechten afgeleid voor andere bronnen.
--details alleen besloten als Entities-20261216.json.
node scripts/research/entity-worklist.mjs Entities-20261216.json Europe-map-20261216.json Closed-20261216.json
met --details als Tasks-20261216.json naast de eerdere bestanden.
Beide hashes gecontroleerd tegen de samenvattingen in research/admission/2026-12-16.

3445 werkregels, 2855 ISIN's, 2767 rechtspersonen, 75 met meerdere effecten.
2448 voldoen aan de registercontrole. 270 registratie of datum controleren,
41 aanvullend bewijs nodig, 8 categorie controleren. Geen bewijs van
bedrijfsactiviteit of hoofdnotering. FIRDS 151 regels met aanvraag van
uitgever, 52 zonder, 3239 zonder lokale match, 3 einddatums controleren
(RES, NORSE en TIME). Geen automatische verwijdering of toelating.
26 bestaande noteringen met 416 reeds bevestigde paren behouden, waaronder
EBUS, MLAAH en ALKLH met afzonderlijke registercontrole.
Geen nieuwe officiële paren per bedrijf of markt, archiefgrenzen ongewijzigd.
Geen nieuwe kalender, dagadapter, technische of operationele markt.
Vervolg met segment- en primaire noteringscontrole voor Londen, Xetra en
Zürich via officiële referentielijsten. Controleer 44 valutagevallen
afzonderlijk zonder de nominale valuta als handelsvaluta over te nemen.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

Vervolg onder hetzelfde slot na onderbreking. Opnieuw fetch en controles
op 17 december 04:54 UTC. Geen nieuwe Euronext-sessies. Volledige
regressies herhaald. De 44 valutagevallen zijn nu vergeleken via
node scripts/research/entity-currency.mjs NORDIC ARCHIEF met de zes
STO/CPH-pagina's uit /tmp/n3f en de vastgelegde bronhashes van
14 december. ARCHIEF bevat ook Listing-20261216.json van de controle
van 16 december. --details alleen besloten als Currency-20261216.json.
Stockholm 11 en Kopenhagen 4 overeenkomsten met de beurslijst.
VSURE Stockholm EUR volgens Nasdaq tegenover SEK in de werklijst.
Controleer de segmentvaluta voordat gegevens aan deze notering worden
gekoppeld. Geen automatische conversie of aanpassing. Oslo 6 overeenkomsten
met waargenomen transactievaluta. Geen bruikbare waarneming voor 1
Oslo en 1 Milaan. Deze bronnen dekken 3 Athene, 3 Praag, 2 Boekarest,
11 Warschau en 1 Madrid niet. Geen nieuwe rechten afgeleid.
De overige 2533 handelsplaatscontroles apart voortzetten.

## Actueel checkpoint — 16 december 2026, Europese ISIN-LEI-controle

Basis d788e7e1, Actions 49882487103 geslaagd en READY, dagrun 49875565465
mislukt op Milaan. TEST d23c1abf alleen gelezen. Alle zeven Euronext-
transactiecontroles voor 15 en 16 december al aanwezig. Dagketen,
planning, voorspellingen, register, archief en uitrol ongemoeid.

node scripts/research/europe-issuer-map.mjs FIRDS-20261212.json MAP
met MAP/previous.zip voor 15 december en MAP/mapping.zip voor 16 december.
Bron GLEIF/ANNA https://www.gleif.org/en/lei-data/lei-mapping/download-isin-to-lei-relationship-files
https://mapping.gleif.org/api/v2/isin-lei/8024a90c-35de-4bbd-8e6e-a1854d79ca9b/download
https://mapping.gleif.org/api/v2/isin-lei/4fc2532e-61de-4b18-ac09-0ae634cb4434/download
SHA256 en CSV-namen in isin-map.py. Kosteloze identificatiecontrole.
https://www.gleif.org/en/meta/lei-data-terms-of-use noemt CC0 voor de
Access Service. Controleer apart ANNA-rechten voor eventuele verspreiding
en overdracht. Geen gebruiksrechten voor koersen afgeleid.

7585 werkregels over 41 markten inclusief extra segmenten. 2852 unieke
ISIN's bevestigd, 2855 nieuwe unieke koppelingen, geen toelating. 7
afwijkingen apart in XLIS, XAMS, XPAR, XOSL, XCSE, XRIS, XSAT. Vergelijk
FIRDS, beide koppelingen en corporate actions voordat identiteit wijzigt.
905 regels zonder koppeling, 72 ISIN-controles open. Per markt in
europe-issuer-map.json. --details uitsluitend besloten, Europe-map-20261216.json.
Geen historische terugprojectie van deze koppelingen.

node scripts/research/issuer-event-review.mjs ARCHIEF MAP
met ARCHIEF naast de eerdere Issuer-changes-20261216.json en MAP /tmp/k01f.
Vier actieve entiteiten via https://api.gleif.org/api/v1/lei-records/LEI
als MAP/LEI. Geen bewijs van hoofdnotering of operationele activiteit.
--details als besloten Issuer-review-20261216.json. Beide hashes gecontroleerd.
Warschau 353 bevestigde regels, 15 nieuwe, 7 elders bekend, 19 zonder
koppeling. MAP/izo.pdf https://izoblok.pl/wp-content/uploads/2020/05/Raport-ESPI_27_2026.pdf
RB 27 van 8 december noemt termijn 17 december voor intrekking. ESMA
einddatum 16 december. Laat laatste handelsdag open. MAP/captor
https://captortherapeutics.com/investor-relations/shares-and-related-information/shares
bevestigt PLCPTRT00014 met CAPTORTX tegenover CTX in register.
Controleer korte naam en handelscode afzonderlijk. Zagreb 73 en Helsinki
144 zonder koppeling in deze bestanden. Croatia Airlines en Dovre Group
blijven open voor gedateerde beursberichten. Geen nieuwe koersparen per
bedrijf of markt, bestaande grenzen ongewijzigd. Geen nieuwe kalender,
dagadapter, technisch complete of operationele markt. Vervolg breed met
bedrijfsstatus voor de 2855 extra koppelingen en ontbrekende bronbewijzen.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

## Actueel checkpoint — 16 december 2026, bevestiging RES en LEI-controle

Basis b3eaa758, Actions 49880400476 geslaagd en READY. Dagrun 49875565465
mislukt, TEST d23c1abf alleen gelezen. Zeven markten geen nieuwe openstaande
transactiecontrole voor 15 en 16 december. Geen wijzigingen in dagketen,
register, uitrol, archief, voorspellingen of planning.

Borsa Italiana https://www.borsaitaliana.it/borsa/azioni/scheda/IT0005543613.html?lang=en
bevestigt ISIN, ticker RES, MTAA en Euronext STAR Milan. Start 14 december
uit ESMA, niet afgeleid uit de actuele pagina. GLEIF koppelt de ISIN aan
dezelfde LEI als het register. Geen nieuwe toestemming voor koersopslag.
Handelsvaluta en oorzaak van de mislukte dagrun blijven afzonderlijk open.

Replay met node scripts/research/issuer-changes.mjs MAP ARCHIEF ZIPS.
ARCHIEF bevat FIRDS-20261212.json en Venue-changes-20261216.json, ZIPS
de elf gecontroleerde DLTINS-bestanden uit het vorige checkpoint. MAP
bevat per LEI https://api.gleif.org/api/v1/lei-records/LEI/isins als LEI
en uitvoer python3 scripts/research/borsa-listing.py IT0005543613 als
metadata met alleen referentievelden en paginahash. Gebruik opnamen van
16 december in /tmp/k20b. Live hashes kunnen veranderen. --details alleen
besloten. Issuer-changes-20261216.json gecontroleerd tegen detailsSha256
in research/admission/2026-12-16/issuer-changes.json.

3127 unieke LEI's, 21 wijzigingsregels met IssrReq=true, 12 regels voor
9 exacte noteringen. ALBOU, ALLEX, AKVA en NORSE geen bevestigde opvolger
in deze delta's. GLEIF bevestigt alle vijf onderzochte ISIN-koppelingen,
geen bewijs voor actieve handel. Twee Zweedse effecten met andere ISIN
blijven buiten de bestaande historie. Controleer vervolgens de officiële
berichten voor Zagreb (Croatia Airlines), Warschau (IZOBLOK en Captor)
en Helsinki (Dovre), inclusief eventuele opvolgers en ingangsdata.
Per onderzochte beurs nul nieuwe officiële paren, archiefgrenzen ongewijzigd.
Geen nieuwe toelating, kalender, dagadapter of complete markt.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

## Actueel checkpoint — 16 december 2026, RES en beurssegmenten

Basis 7a4a8195, Actions 49877654071 geslaagd en READY. Dagrun
49875565465 mislukt in kandidaatcontrole Milaan. TEST d23c1abf alleen
gelezen. Geen openstaande transactiedagen voor 15 en 16 december.

Controle van 1503 noteringen op zeven markten met elf ESMA FIRDS DLTINS
bestanden van 13 t/m 16 december, na de volledige opname van 12 december.
Index https://registers.esma.europa.eu/solr/esma_registers_firds_files/select
met q=file_name%3ADLTINS_202612*, sort=publication_date%20desc, rows=25 en wt=json.
Bestanden https://firds.esma.europa.eu/firds/ plus bestandsnaam uit
research/admission/2026-12-16/firds-deltas.json. MD5 volgens ESMA en SHA256.
Publicatiedag op bestandsniveau. Geen aanname over eerdere beschikbaarheid.

node scripts/research/venue-changes.mjs MAP Listing-20261216.json
met ZIP's en MIL.zip uit de vertraagde Euronext-aandelenbestanden
CURRENT_TRADING_DAY/MIL. Interne proef, artikel 1. ZIP verwijderd.
ZIP-hash gewijzigd, uitgepakte CSV identiek aan six-current.json.
Herhaling vereist dezelfde CSV. Samenvatting venue-changes.json bij herhaling afgezien van ZIP-hash
gelijk. --details alleen besloten, Venue-changes-20261216.json naast invoer.

RES IT0005543613, EXGM beëindiging 11 december en MTAA start 14 december,
zelfde LEI, ook gecontroleerd tegen het Milanese register. Vergelijking op dezelfde CSV met alleen deze MIC aangepast in
geheugen gaf 256 naar 257 voorlopige transactieparen. Alle 359 overige
classificaties gelijk. Geen officiële dagprijs of bewezen oorzaak van
de dagrunfout. Het GitHub-artifact was niet toegankelijk (HTTP 403).
Vervolg met onafhankelijke bron voor ticker, segment, handelsvaluta en
ingangsdatum en de oorspronkelijke fout per notering zodra beschikbaar.
Geen mutatie van dagketen, register, archief, rechten of planning.

Afzonderlijke controles op einddatums bij ALBOU en ALLEX (Parijs,
dagstatus NO_TRADES), AKVA en NORSE (Oslo, CANDIDATE_REVIEW).
Controleer beursberichten voor eventuele opvolgers, geen automatische
beëindiging. Alle zeven markten nul nieuwe officiële paren, archiefgrenzen
ongewijzigd volgens vorige checkpoint. Geen nieuwe toelating, kalender,
dagadapter, technisch complete of operationele markt.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

## Actueel checkpoint — 16 december 2026, dagrun en historische controle

Dagrun 49875565465 afgewacht. Eindstatus mislukt bij kandidaatcontrole
Milaan, onafhankelijke resultaten bewaard in f2862819 en 0f6e65db.
Fast-forward vanaf 271afc9d. TEST d23c1abf alleen gelezen, geen uitrol.
Vorige regressie 49873289094 geslaagd met verouderde publicatiesessies.

Nieuwe controle per notering via node scripts/research/verify-session-history.mjs 2026-12-16
en node scripts/research/closed-session-review.mjs 2026-12-16 Listing-20261216.json.
Gebruik de besloten invoer van vorig checkpoint met de vastgelegde hash.
Resultaat tweemaal gelijk aan research/admission/2026-12-16/closed-session-review.json.
--details uitsluitend besloten, Closed-20261216.json naast de invoer.
Bronnen data/daily-sessions, data/history en research/admission/daily.
Geen aanvullende koersopslag, nieuwe rechten, overdracht of publicatie.

729 nieuwe paren door de bestaande dagrun. De 729 noteringen komen exact
overeen met git diff --name-only 271afc9d 0f6e65db -- data/history/.
Per dag gedateerde noteringsidentiteit en controle van opening, slot en volume.
899 bedrijven, 822 met historie. 17358 van 17360 dagparen bevestigd tot
en met 16 december. Nieuwe paren en bevestigd totaal per markt
- Amsterdam +75, 1845 vanaf 13 november
- Brussel +95, 2324 vanaf 13 november
- Parijs +521, 12299 vanaf 13 november
- Dublin +14, 311 vanaf 17 november
- Lissabon +24, 579 vanaf 17 november

Parijs 13 november OLG en ALPRG afwijkende dag- en archiefwaarden.
Bron en eventuele correctie vergelijken vóór herstel. Niets overschreven.
16 december FCMC, MLGL, MLHA2, MLIME en MLSJA onbevestigd, afzonderlijk
bronbewijs nodig. Over vijf markten 163 zonder handel en twee niet genoteerd.
Oslo 228 kandidaattransactiedossiers, 10 zonder handel, 6 onzeker.
Milaan partij van 360 geblokkeerd op CANDIDATE_QUOTE_IDENTITY_MISMATCH.
Beide nul nieuwe toegelaten paren, geen toegelaten periode in deze controle.
Geen nieuwe toelatingen, kalenders, dagadapters of operationele markten.
Vervolg met onafhankelijke noteringscontrole Milaan op basis van beschikbare
bronmetadata en verdere bedrijfscontrole NGM en Spotlight. Dagketen ongemoeid.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

## Actueel checkpoint — 16 december 2026, zeven beurzen per notering

Basis bbc9a367, Actions 49853712630 geslaagd. Dagrun 49619547872
mislukt, TEST d23c1abf alleen gelezen. Geen wijziging aan dagketen,
planning, uitrol, archief, toelating of voorspelmachine.

Zes nieuwe gesloten sessies. Euronext
https://marketdata.euronext.com/data-reporting-service/trades-file/download/EQUITIES/CURRENT_TRADING_DAY/
met AMS, BRU, DUB, LIS, MIL en PAR als segment. Alleen interne controle
volgens art. 1. Tijdelijke ZIP's verwijderd. Geen afgeleide toestemming
voor duurzame koersopslag, modelgebruik, commerciële diensten of verspreiding.
node scripts/research/seven-tapes.mjs MAP 2026-12-16 XAMS XBRU XDUB XLIS XMIL XPAR
met en zonder --details. Dezelfde totalen. Parijs herhaald met identieke
CSV-hash na correctie van vier opvolgende noteringen via listingIdentity
op handelsdatum. Drie extra voorlopige paren en één extra controle.
Gebruik voor pending-tapes.mjs de twee bestanden six-current.json en
oslo-current.json van zowel 15 als 16 december in research/admission.

Besloten bestanden naast Sweden-20261216.json. Gebruik Six-20261216.json
en Oslo-20261216.json als SIX en OSLO en kopieer de twee samenvattingen
van 16 december als SIX.summary.json en OSLO.summary.json in de werkmap.
node scripts/research/listing-reconciliation.mjs 2026-12-16T18:25Z FIRDS-20261212.json SIX OSLO
met --details alleen besloten. Vergelijk met listing-reconciliation.json
op deze commit. Bij nieuwe dagbestanden opnieuw vergelijken en verschillen
bewaren. Listing-20261216.json bevat 1503 regels zonder prijzen met bron,
CSV-hash, status en vervolgstap. 1385 exacte FIRDS-referentiematches.
842 wachten op officiële daggegevens, 57 transactiecontroles, 604
kandidaten buiten het toegelaten register. Valuta uit geldige transacties
apart van registervaluta. Ontbrekende transactie bewijst geen handelsloze dag.

Per markt 16 december nul nieuwe officiële paren. Voorlopige paren en
bestaande gecontroleerde historie tot en met 15 december
- Amsterdam 72, 1770 vanaf 13 november
- Brussel 92, 2229 vanaf 13 november
- Parijs 471, 11780 vanaf 13 november
- Dublin 12, 297 vanaf 17 november
- Lissabon 24, 555 vanaf 17 november
- Milaan 256 en Oslo 222, geen toegelaten archiefperiode in deze vergelijking.

Spotlight 46 resterende aanvragen, minimaal 10 seconden tussen aanvragen.
45 nieuwe profielmatches, nu 66 van 68. XSAT01001623 en eerder XSAT01000351
HTTP 503. NGM 75 bedrijfslinks en vier open naamcontroles ongewijzigd.
Replay swedish-profiles.mjs zoals vorig checkpoint met MAP /tmp/k2009.
Besloten Sweden-profiles-final-20261216.json, samenvatting swedish-profiles-final.json.
Geen nieuwe toelatingen, kalenders, dagadapters, technisch complete of
operationele markten. Beide Zweedse markten nul nieuwe officiële paren.
Vervolg na de dagrun met hercontrole van de officiële sessies tegen de
besloten rapporten en afzonderlijke bedrijfs- en valutabronnen voor NGM
en Spotlight. Geen nieuwe transactiedownload nodig voor deze vergelijking.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export. Zweedse tests na laatste profiel herhaald.

## Actueel checkpoint — 16 december 2026, Oslo en Zweedse profielen

Basis 6991eca6, Actions 49827509443 geslaagd. Dagrun 49619547872
mislukt, TEST d23c1abf alleen gelezen. Geen uitrol of dagketenwijziging.

Oslo 16 december als enige nieuw bij start. OSL.zip tijdelijk van
https://marketdata.euronext.com/data-reporting-service/trades-file/download/EQUITIES/CURRENT_TRADING_DAY/OSL
via node scripts/research/seven-tapes.mjs MAP 2026-12-16 XOSL
en met --details. Beide tellingen identiek, ZIP verwijderd.
244 afzonderlijke beoordelingen zonder prijzen in besloten Oslo-20261216.json.
222 voorlopige transactieparen zonder officiële referentie, 9 nader te
controleren, 13 zonder geschikte transactie. Geen bewijs van handelsloosheid.
Art. 1 uitsluitend interne controle. Geen officiële paren toegevoegd.
Gebruik pending-tapes.mjs met de drie bestanden van 15 december plus
research/admission/2026-12-16/oslo-current.json voor de volgende zes markten.

node scripts/research/swedish-profiles.mjs Sweden-20261216.json MAP
met MAP/ngm1 t/m ngm7 van https://www.ngm.se/en/our-companies-eng?page=1
t/m 7 en MAP/about/ID volgens vorig checkpoint. Opnamen in /tmp/k212.
--details alleen besloten, Sweden-profiles-20261216.json naast selectie.
NGM 75 unieke naamkoppelingen naar bedrijfswebsites, 4 naamcontroles open.
Spotlight 17 nieuwe profielmatches, nu 21 van 68. Profiel 5 blijft apart
na 503 (leeg bestand), vervolg 23 t/m 68 met minimaal 10 seconden pauze.
Bronverwijzingen bewijzen geen primaire notering, activiteit of valuta.
Voor alle 147 kandidaten nul nieuwe paren. Per markt archiefgrenzen
ongewijzigd, nul nieuwe toelatingen, kalenders, dagadapters, technisch
complete of operationele markten. Vervolg ook met NGM-bedrijfsactiviteiten.

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay en Parijs-export.

## Actueel checkpoint — 16 december 2026, Zweedse uitgevende instellingen

Basis 4bb55b65, Actions 49822049880 geslaagd. Dagrun 49619547872 mislukt.
TEST d23c1abf alleen uitgelezen. Dagketen, planning en uitrol ongemoeid.
Zeven Euronext-markten zonder nieuwe openstaande transactiesessies.
Voor elke onderzochte markt nul nieuwe officiële paren, geen wijziging
in eerste of laatste archiefdag. Geen nieuwe kalender, dagadapter,
technisch complete of operationele markt en geen nieuwe toelating.

Besloten replay vanuit de vorige Sweden-20261216.json en beide FIRDS-zips.
Gebruik node scripts/research/swedish-issuers.mjs SELECTIE MAP ZIPS.
MAP bevat per ISIN het GLEIF-antwoord van 16 december met originele mtime
van https://api.gleif.org/api/v1/lei-records?filter%5Bisin%5D=ISIN.
Vergelijk met research/admission/2026-12-16/swedish-issuers.json.
De extra handelsplaatsen omvatten ook handel zonder aanvraag van de
uitgever. Een enkele aanvraag bewijst geen hoofdnotering. Nominale
valuta blijft buiten de handelsvaluta. --details uitsluitend besloten.

Gebruik node scripts/research/spotlight-activity.mjs SELECTIE MAP/about 4
met per ID de pagina https://spotlightstockmarket.com/en/companies/irabout?InstrumentId=ID.
Titel, exacte ticker en actieve instrumentlink gekoppeld. Profielcontrole
in selectievolgorde met hash in spotlight-activity.json. Igrene beschrijft
gaswinning in ontwikkeling, Abera Bioscience vaccinontwikkeling,
Absolicon industriële zonnewarmte en AcuCort geneesmiddelenontwikkeling.
Elk van deze vier heeft nul nieuwe paren en geen bewezen archiefperiode
in deze selectie. Dit zijn activiteiten volgens het beursprofiel.
Hoofdnotering, handelsvaluta en actuele bedrijfsvoering afzonderlijk bevestigen.
Bij profiel vijf HTTP 503, 64 resterend. Vervolg met de overige profielen
vanaf nummer zes (minimaal 10 seconden tussen verzoeken) en NGM-bedrijfsbronnen.

XSAT 67 van 68 ISIN/LEI bevestigd, 66 Zweedse registraties gecontroleerd.
XNGM 78 van 79 bevestigd, 77 Zweedse registraties gecontroleerd.
Herstellijst GLEIF tegen FIRDS — SPGR afwijkende LEI, SEHED B geen
eenduidige bevestiging, ANGL en QBRICK registercontrole open.
Vergelijk bij nieuwe gegevens de officiële registratie en eventuele
uitgeverswijzigingen. issuerConflicts telt uitsluitend onderlinge FIRDS-
verschillen. SOSI ook aangevraagd op DHEL, MHEL en XHEL, controleer Helsinki.
Geen van de 147 toegelaten. Besloten regels in Sweden-issuers-20261216.json
naast de selectie, bronantwoorden tijdelijk in /tmp/k579.
Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests,
archiefreplay, Parijs-export en onafhankelijke herberekening van de samenvatting.

## Actueel checkpoint — 16 december 2026, Spotlight en NGM

Basis 9a43f5a9, Actions 49804262735 geslaagd. Dagrun 49619547872 mislukt.
TEST d23c1abf alleen gelezen, geen uitrol of wijzigingen in dagketen en planning.
Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Twee nieuwe beurskalenders plus twee afzonderlijke Spotlight-segmentkalenders
voor 2026/27. Voor NGM Zweden XNGM en NSME, voor Spotlight XSAT, SPDK, SPNO.
URLs en hashes in trading-calendars.json. Lokale onderzoeksgrens 23 uur.
Deze uitbreiding buiten de oorspronkelijke 31 telt niet als dagadapter.

Besloten broncontrole met scripts/research/ngm-directory.py naar MAP/ngm.json
en node scripts/research/swedish-listings.mjs MAP FIRDS_DETAILS FIRDS_ZIP_MAP.
FIRDS-details en de twee archieven volgen het vorige checkpoint. In MAP de
datumindex https://mdapi.ngm.se/delayed/post-trade als dates, Spotlight-pagina's
https://spotlightstockmarket.com/en/companies/irtrade?InstrumentId=ID als ID
(81 geselecteerde instrumenten, minimaal 10 seconden tussen aanvragen),
https://api.gleif.org/api/v1/lei-records/LEI als lei/LEI. Gebruik de opnamen van
16 december voor replay, live bronnen kunnen wijzigen. --details alleen besloten.
Hash van details gecontroleerd tegen research/admission/2026-12-16/swedish-listings.json.

NGM 112 instrumenten, 97 aandelen, 15 rechten uitgesloten. 81 eerdere en
3 extra ticker/ISIN/segmentmatches, 79 daarvan met GLEIF ACTIVE GENERAL
en ISSUED. 8 ondernemingsvormen en 5 preferente aandelen apart.
Spotlight 75 Zweedse matches, 68 met dezelfde GLEIF-controle, 7 afwijkende
begindatums. 5 SPDK en 1 SPNO niet overnemen als XSAT. Juridische status
bewijst geen bedrijfsactiviteit of hoofdnotering. Controleer die en de
handelsvaluta apart, inclusief wijzigingen na 12 december.

Euronext zeven lege pending-lijsten. NGM vermeldt 14 en 15 december in
de index. https://www.ngm.se/borsen/marknadsdata/fordrojd noemt 72 uur en
kosteloos niet-commercieel gebruik. Geen bewijs voor zakelijke opslag.
Geen koersbestand opgehaald. Voor alle onderzochte markten nul nieuwe
paren, eerste en laatste archiefdag ongewijzigd. Geen nieuwe toelating,
technisch complete of operationele markt. Vervolg met officiële valutaspecificaties
en activiteit van de 147 kandidaten en afzonderlijke bron voor Spotlight-dagprijzen.
## Actueel checkpoint — 16 december 2026, ESMA-aandelen en regionale identiteit

Basis 61ab027b, Actions 49782098147 groen. Dagrun 49619547872 mislukt.
TEST d23c1abf alleen gelezen. Geen uitrol, planning of dagketen aangepast.
Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

ESMA FIRDS https://firds.esma.europa.eu/firds/FULINS_E_20261212_01of02.zip
en FULINS_E_20261212_02of02.zip. Beide MD5 gelijk aan de ESMA-bestandslijst
(121777 en 121778), SHA256 in scripts/research/firds-equities.py.
Bewaar tijdelijk buiten Git als 1.zip en 2.zip in dezelfde map.
node scripts/research/firds-selection.mjs MAP reproduceert met de registers
van deze commit research/admission/2026-12-16/firds-selection.json.
--details uitsluitend besloten. Geen rechten afgeleid voor koersopslag,
modelgebruik, herpublicatie, commerciële diensten of overdracht.

187642 regels gewone aandelen na datumfilter. Issuer request, unieke
segmentmatch, ISIN en LEI gecontroleerd. 2927 referentiematches op 6947
regels uit de 31 markten, inclusief 872 van 899 registerregels. Een afwijking
is geen bewijs voor schrapping. Regionaal 256 extra matches waaronder
XSAT 81/121 en XNGM 81/86 via exacte naam en markt, 162 verschillende LEI.
Binnen 13 Duitse activiteitskandidaten XMUN 2 eenduidig en 3 meersegment,
XDUS 6 meersegment en 1 open, XSTU 1 open. Geen hoofdnotering afleiden
uit IssrReq. Nominale valuta is geen bevestiging van handelsvaluta.
Vervolg met officiële lokale ticker, ISIN en handelsvaluta voor de 162
Zweedse kandidaten en controle op operationele activiteit en hoofdnotering.
Controleer wijzigingen na 12 december vóór gebruik voor een volgende sessie.

pending-tapes 14 en 15 december voor alle zeven markten zonder open bestand.
Geen nieuwe afgesloten sessie. Voor alle markten nul nieuwe archiefparen,
geen gewijzigde eerste of laatste archiefdag sinds vorig checkpoint.
Geen nieuwe toelating, kalender, dagadapter, technisch complete of actieve markt.

## Actueel checkpoint — 16 december 2026, Europese bedrijfsselectie en eigen daghistorie

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.
Basis 7fa040ab, Actions 49738881487 geslaagd. Dagrun 49619547872 mislukt.
TEST d23c1abf alleen gelezen. Geen uitrol of wijzigingen aan dagelijkse keten.
Bedrijfsselectie en besloten historie eerst. Voorspellingen wachten.

node scripts/research/europe-follow.mjs levert intern CSV zonder bedragen.
31 markten, 6947 regels inclusief kandidaten, dubbele marktnoteringen en
onopgeloste identiteiten. Alleen REGISTER telt mee. Per bedrijf gekoppeld
op sessie-identiteit, met eerste en laatste paar, volumecontrole, ontbrekende
dagen, geen handel en twee laatste sessies. Periode tot 15 december.
XAMS 80/80 met paren vanaf 13 november (1770), XBRU 105/105 (2229)
en XPAR 591/664 (11780) vanaf dezelfde dag. XDUB 15/16 (297) en
XLIS 31/34 (555) vanaf 17 november. Alle vijf laatst 15 december.
Geen uitspraak over eerdere historie of besloten kandidaatarchieven.
pending-tapes geeft geen nieuwe te verwerken sessies voor de zeven markten.
Geen nieuwe bedrijven, kalender, koersadapter, markt of archiefparen.

Met --regional aparte lijst voor tien extra handelsplaatsen. 431 verwijzingen
waaronder 13 met bewijs voor nader hoofdnoteringsonderzoek en 207 afzonderlijke
Zweedse naamregels zonder bevestigde ISIN. Geen automatische toelating.
Vervolg met officiële hoofdnoteringen voor XMUN, XDUS en XSTU en identiteit
van XSAT en XNGM. Bewaar via goedgekeurde routes nieuwe toegestane
dagparen zodra beschikbaar. Geen externe verspreiding van werklijsten.

## Actueel checkpoint — 16 december 2026, besloten tussentoets

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.
Basis a2561298, Actions 49735564712 groen. Dagrun 49619547872 mislukt.
TEST d23c1abf alleen gelezen. Geen uitrol of wijziging aan dagrun of register.

node scripts/research/frozen-progress.mjs 2026-12-15 controleert twee
verzegelde Amsterdamse selecties tot en met de opgegeven dag (UTC).
Alleen tussentijds vóór de einddatum, eerste sessie na vastlegging
met conservatieve grens 06 UTC. Vergelijk met de oorspronkelijke groep
inclusief de selectie, alleen bij volledige eindwaarneming. Geen correctie
voor dividenden of splitsingen. Geen handelsprestatie of nieuw signaal.
13 en 12 slotwaarnemingen zonder gaten. Twee oude oncontroleerbare
regels uitgesloten. Geen nieuwe voorspellingen of wijzigingen aan grootboek.
Bij nieuwe afgesloten sessie herhalen en een afzonderlijke eindtoets
voorbereiden met controle op kapitaalgebeurtenissen en ontbrekende dagen.

pending-tapes bevestigt voor alle zeven Euronext-markten geen open
bestandscontrole voor 14 en 15 december. Geen nieuwe opslag, toelating
of markt. Vervolg de besloten Europese invoer voor Praag, Boedapest
en Bratislava. Interne en openbare rechten blijven afzonderlijk beoordeeld.

## Actueel checkpoint — 16 december 2026, decembervensters en koersinvoer

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Basis 9804b459, Actions 49729398633 geslaagd. Dagrun 49619547872 mislukt.
TEST d23c1abf HISTORY_TEST_PASSED alleen gelezen, vijf archieven tot 11 december.
Geen uitrol of aanpassing aan dagelijkse verwerking.

node scripts/research/europe-session-window.mjs bepaalt nu voor 30/31
de laatste twee sessies (14 en 15 december). XLON en XLUX +2 tijdelijke
onderzoeksvensters vanaf 14 december met resterende uitzonderingen op
de officiële kalenderpagina's. Zie partial.sourceUrl en decemberSha256.
Beide 24 en 31 december kort, 25 gesloten, Londen ook 28 gesloten.
Volledige 2026-kalenders blijven 28/31. Geen vrijgave voor automatische invoer.

node scripts/research/danube-chart.mjs MIC ISIN LOKAAL_JSON leest offline
een Yahoo Chart 1d-respons binnen beide sessies. XWBO 33/51 kandidaten
met gelijke ISIN en ticker in de aparte inventaris. Test met synthetische
EBS.VI inclusief tijdzone, valuta, volumestatus en ontbrekende sessie.
XBSE 79/89 na voorselectie, bedrijfsactiviteit en hoofdnotering nog open.
BVB TradingAndStatistics/TradingCalendar gaf opnieuw een blokkadepagina.
XBSE stopt vóór het parseren. Geen echte data opgehaald. Yahoo Finance
is een secundaire bron, geen bewijs voor officiële dagprijzen. Rechten
voor automatisch ophalen, zakelijke bewaring, onderzoek, modelgebruik,
weergave en overdracht niet aangetoond. Geen koerswaarden in uitvoer.

Alle vier markten elk nul nieuwe koersparen, geen nieuwe eerste of laatste
archiefdag. Eén offline lezer, geen extra vrijgegeven bronadapter, toelating
of technisch complete markt. Vijf operationele markten. Vervolg met een
onafhankelijke beurskalender voor XBSE bij nieuw bewijs en gedeelde
dagbestanden voor Praag, Boedapest en Bratislava. Geen wijziging in TEST.

## Actueel checkpoint — 16 december 2026, Noordse dagcontrole

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.
Basis e30b94c5, Actions 49723403780 groen, dagrun 49619547872 mislukt.
TEST alleen gelezen, d23c1abf HISTORY_TEST_PASSED, vijf archieven tot 11 december.

node scripts/research/nordic-day-review.mjs MIC LOKALE_JSON controleert
uitsluitend genormaliseerde onderzoeksinvoer. Zie test-nordic-day-review.mjs
voor het rijformaat. Twee gesloten sessies (14 en 15 december), vaste hash
van nordic-books.json, identiteit, prijsbasis, volume en dubbele regels.
Synthetische tests en selectiecontrole XSTO 275, XCSE 76, XHEL 119,
XICE 0 gekoppelde orderboeken. Geen toelatingsbewijs. Geen echte dagbestanden
verwerkt. Per markt nul nieuwe koersparen, geen nieuwe eerste of laatste dag.
Geen nieuwe kalender, bronadapter, complete markt of operationele wijziging.
Automatisering, zakelijk bewaren, modelgebruik, publicatie en overdracht
blijven onbewezen. Vervolg met bronformaat voor officiële dagkoersen voor
de drie gekoppelde markten zodra beschikbaar, voor XICE eerst identiteit.
Bij blokkade direct verder met Wenen en Boekarest.

## Actueel checkpoint — 16 december 2026, Nasdaq en Praag

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Basis caefc913, Actions 49717607520 geslaagd. Dagrun 49619547872
mislukt op Milanese identiteit. TEST d23c1abf HISTORY_TEST_PASSED
alleen gelezen. Geen uitrol of aanpassing van planning of dagketen.
pending-tapes met de drie bewijsbestanden van 15 december bevestigt
zeven lege werklijsten voor 14 en 15 december.

Twee nieuwe lezers van bestandslijsten via dezelfde code, geen koersadapter.
node scripts/research/nasdaq-report-index.mjs GROEP LOKALE_JSON
voor EQUITY en BALTIC_EQUITY. URL, hash en vensters in
research/admission/2026-12-16/*-index.json. Stockholm, Helsinki, Kopenhagen,
Reykjavik delen één lijst. Tallinn, Riga en Vilnius delen de andere.
Beide op 15 december 923 minuutnamen zonder tussenliggende hiaten plus
één datumnaam. Geen bewijs van volledige sessies of handel per beurs.
14 december niet in de lijsten. Geen ontbrekende koersen of handelsloze
dagen hieruit afleiden. Controleer de datumversie eerst op correcties en
overlap voordat minuten worden gebruikt. Geen transactieprijzen opgehaald.

Nasdaq noemt 24 uur op https://www.nasdaq.com/market-regulation/nordic/mifid-ii
en 48 uur op de twee specifieke productpagina's. Niet-commercieel gratis,
zakelijk gebruik mogelijk betaald. Afzonderlijk bewijs voor automatisering,
opslag, onderzoek, modelgebruik, publicatie, verkoop en overdracht ontbreekt.
Praag beperkt gebruik buiten eigen behoefte. Geen hergebruik van de website
voor koersopslag. Vraag naar een afzonderlijk product voor aandelen.
Twee extra concepten in docs/BUSINESS_DATA_REQUESTS.md, niets verstuurd.
127 markt/productvermeldingen, 18 met bronbeoordeling, geen nieuwe rechten.

node scripts/research/prague-segments.mjs hergebruikt het bestaande
segmentbewijs. Prime 7/12, Standard 7/8 en Start 9/10 verder te beoordelen.
Zeven aangehouden vanwege overlap, aandelenklassen of ondernemingsvorm.
Lokale ticker, hoofdnotering en bedrijfsactiviteit blijven open. Voor
14 en 15 december geen bevestigde dagparen voor Praag via deze bron.

Stand ongewijzigd 25/26 kalenders, 14/26 onderzoeksadapters, vijf operationele
markten. Geen nieuwe technisch complete markt, onderneming of archiefreeks.
Voor alle acht onderzochte markten nul nieuwe paren en geen nieuwe eerste
of laatste archiefdag. De alternatieven voor de overige markten blijven open.
Vervolg met een onafhankelijke kosteloze bron voor Boekarest en de
bronkoppeling voor Wenen. Controleer alleen nieuwe of ontbrekende sessies.

## Actueel checkpoint — 16 december 2026, zakelijke gebruiksrechten

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Basis 5d0eb98a, regressie 49707394626 geslaagd, dagrun 49619547872
mislukt bij identiteit Milaan. TEST d23c1abf HISTORY_TEST_PASSED alleen
gelezen. Geen uitrol of wijziging aan bestaande gegevensverwerking.

Op verzoek van de eigenaar aparte controle voor besloten zakelijke opslag,
onderzoek, modellen, verkoop van voorspellingen, koersweergave en overdracht.
Zie docs/BUSINESS_DATA_REVIEW.md en docs/BUSINESS_DATA_REQUESTS.md.
Vier concepten, niets verzonden. node scripts/research/business-rights.mjs
2026-12-15 gaf 119 markt/productvermeldingen voor 31 markten, inclusief
kandidaten en zoekdiensten. Vier bronbeoordelingen, geen verleende rechten
ingevoerd. Euronext vertraagde aandelen afzonderlijk getoetst aan artikelen
1–2 en 5–8. Geen uitbreiding naar Live. De inspectie van een bestaande
versleutelde envelop vereist expliciet onderzoek en opslag en een exacte
productbinding. Geen nieuwe database, decryptie of opslag geactiveerd.
Geen wijziging aan beursdekking, toelatingen of archiefgrenzen.

Vervolg eerst met de kosteloze Euronext-route. Controleer toepasselijkheid
op structurele toegang en interne bewaring, en of de bestaande versleutelde
route de exacte productidentiteit kan vastleggen. Geen verzending zonder
expliciete toestemming. Hervat daarnaast de Noordse bronnen en Praag.

## Actueel checkpoint — 16 december 2026, Warschau en Zürich

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Basis de852bf3, regressie 49690240959 geslaagd. Dagrun 49619547872
mislukt bij identiteit Milaan. TEST d23c1abf HISTORY_TEST_PASSED alleen
gelezen. Geen uitrol of wijziging aan automatische verzameling of planning.
De drie bestaande Euronext-rapporten geven zeven lege lijsten in pending-tapes.
Laatste twee afgesloten sessies 14 en 15 december, geen dubbele verwerking.

Gedeelde onderzoeksadapter central-day voor GPW XLS en SIX maand-CSV.
14/26 uitbreidingsmarkten met adapter (+2), 25/26 met kalender (+0).
Beide markten gedeeltelijk aangesloten. Geen nieuwe technisch complete
of operationele markt, geen toelatingen of opslag. Per markt nul nieuwe
archiefparen. Eerste en laatste dag van de vijf bestaande registers
ongewijzigd zoals hieronder. Voor deze twee routes geen archiefgrenzen.

Controle bij beschikbaar en toegestaan bestand buiten Git via
`node scripts/research/central-day.mjs MIC JJJJ-MM-DD BESTAND`
met Python 3 en xlrd 2.0.1 voor GPW. Alleen diagnostiek zonder koersuitvoer.
Bron- en selectiehash en herstellijst per ISIN in research/admission/2026-12-16.
- XWAR, 402 regels per dag. Van 347 voorgeselecteerde noteringen op
  14 december 339 gecontroleerde kandidaatparen en 8 nulmeldingen,
  op 15 december 337 en 10. Geen conclusies over handelsloze dagen.
- XSWX december HTTP 404. Geen beoordeling van beide recente dagen.
  Technische replay van 30 november met dezelfde bronhash als central-europe
  gaf 140 gecontroleerde kandidaatparen en drie ontbrekende regels op 143.
- Pas na de brede ronde de uitzonderingen vergelijken met officiële
  handelsrapporten. Primaire notering, bedrijfsactiviteit en slotdefinitie
  blijven afzonderlijke voorwaarden. Tijdelijke bronbestanden verwijderd.

https://www.gpw.pl/zastrzezenia-prawne geeft geen positieve grondslag voor
zakelijke verwerking. https://www.six-group.com/en/services/legal/terms-and-conditions/terms-of-use.html
beperkt gebruik tot persoonlijke informatie. De market-data-disclaimer.html
in dezelfde map vereist voorafgaande schriftelijke toestemming voor openbaar
of commercieel gebruik. Geen nieuwe SIX-opvraging zonder toepasselijke
toestemming. Voor beide bronnen blijven geautomatiseerde inzameling, intern
zakelijk onderzoek, duurzame opslag, modelgebruik, weergave, dienstverlening
en overdracht gesloten zonder specifiek bewijs. Geen rechten overgenomen.

Vervolg met een gedateerde Noordse bron en de beurssegmenten van Praag.
Boekarest TradingCalendar gaf HTTP 500 met blokkademelding. Zoek een
afzonderlijke officiële publicatie. De 26 bronbeoordelingen zijn nog niet af.

## Actueel checkpoint — 16 december 2026, Malta, Sofia en Bratislava

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Basis bf8fb92a, regressie 49670542371 geslaagd. Dagrun 49619547872
mislukt op Milanese identiteit. TEST d23c1abf HISTORY_TEST_PASSED
alleen gelezen. Geen uitrol, automatische verzameling of planning gewijzigd.
pending-tapes met de drie bestanden van 15 december meldt zeven lege
werklijsten. Geen nieuwe afgesloten Euronext-sessies.

Gedeeltelijk aangesloten XBUL 2026, 14 sluitingsdagen inclusief 31 december
(alleen afwikkeling). Bron en SHA256 in trading-calendars.json, ontwerp
2027 uitgesloten. Sofia en Bratislava toetsen onderzoeksregels aan de
kalenders. Alle 721 ABUL-, 760 GBUL- en 19 XBRA-waarnemingen uit het bewijs
van 14 december vallen op geldige dagen. Dit bevestigt geen officiële slotkoers.
25/26 uitbreidingsmarkten met kalender (+1), 23/26 voor 2026 (+1).
28/31 vensters voor 14 en 15 december. Boekarest blokkeert de kalender,
Londen en Luxemburg hebben geen volledig 2026.

XMAL gedeeltelijk aangesloten via de twaalfde onderzoeksadapter (+1).
Bronnen en SHA256 in research/admission/2026-12-16/malta.json.
Herhaal met Python olefile 0.47 en xlrd 2.0.1 buiten de dagketen via
`node scripts/research/malta-statistics.mjs PAD_NAAR_LOKALE_XLS`.
Decoder uitsluitend via de JS-wrapper gebruiken. De interne gegevensstroom
bevat koersen. Alleen de geaggregeerde uitvoer bewaren. Op 16 december
tweemaal identieke uitvoer. Voor marktcode 510 geven 31 EUR-symbolen
na uitsluiting van preferent aandeel en USD over 237 waargenomen dagen
2535 kandidaatparen en 4812 ontbrekende observaties. Op 14 december 15
paren en 16 ontbrekend, op 15 december 7 en 24. Afwezigheid bevestigt
geen handelsloze dag. Het werkblad mist ISIN en valuta per regel.
Geen bedrijfstoelating op basis van ticker of voorlopige selectie.

Rechten zoals hieronder voor Malta. Handmatige bestandsanalyse geeft geen
vrijgave voor periodieke automatische verzameling, duurzame zakelijke
opslag, modelgebruik, commerciële dienstverlening, publicatie of overdracht.
Geen ruwe koersen in Git. Nul nieuwe paren per markt, geen nieuwe eerste
of laatste archiefdag. Bestaande vijf dagarchieven en grenzen hieronder
ongewijzigd. Geen nieuwe technisch complete of operationele markt.

Vervolg met een officiële alternatieve kalender voor Boekarest, en
herbruikbare daginvoer voor Warschau en Zürich uit central-europe.py.
Voor Malta is gedateerde onafhankelijke identificatie per ISIN en valuta
nodig. De overige alternatieve bronnen zijn nog niet volledig herbeoordeeld.

## Actueel checkpoint — 16 december 2026, Cyprus, Malta en Luxemburg

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Basis c76b242c, Actions 49646911483 geslaagd, dagrun 49619547872
mislukt bij Milanese identiteit. TEST d23c1abf HISTORY_TEST_PASSED
alleen gelezen. Geen uitrol of verandering van de dagelijkse keten.

XCYS 2026/27, XMAL 2026 en XLUX 2027 gedeeltelijk aangesloten.
URL en SHA256 per jaar in data/trading-calendars.json. Malta 15 identieke
sluitingsdagen in EUR, GBP en USD inclusief 24 en 31 december ondanks
afwikkeling. Luxemburg noemt voor 2026 alleen resterende dagen, voor 2027
verkorte handel op 24 en 31 december. Lokale onderzoeksgrens 23 uur.
24/26 met kalender (+3), 22/26 voor 2026 (+2), 11 dagadapters (+0).
Vijf operationele markten, geen extra technisch complete markt, toelating
of nieuwe opslag. Nul nieuwe koersparen per markt.

node scripts/research/europe-session-window.mjs controleert alle 31 markten
zonder koersen te tonen of te schrijven. 27 vensters voor 14 en 15 december.
Eerste en laatste dag met geldige paren binnen data/daily-sessions,
met aantallen op 14 en 15 december
- XAMS 13 november tot 15 december 2026, 77 en 76.
- XBRU 13 november tot 15 december 2026, 100 en 95.
- XPAR 13 november tot 15 december 2026, 517 en 509.
- XDUB 17 november tot 15 december 2026, 14 en 14.
- XLIS 17 november tot 15 december 2026, 29 en 25.

De 26 overige markten hebben geen goedgekeurd operationeel dagregister
in deze route. Kandidaatarchieven staan daar los van. pending-tapes met
de drie rapporten uit het vorige checkpoint vindt geen openstaande sessie
op de zeven markten. Geen dubbele downloads of nieuwe archiefgrenzen.

Bronnen en vervolgstappen
- https://www.luxse.com/market-data-services/ways-to-use-data noemt een
  overeenkomst voor non-display inclusief vertraagde en daggegevens en
  een aparte voor weergave en verspreiding. Geen toestemming afgeleid.
- https://www.borzamalta.com.mt/website-terms-of-use staat bestanden
  bewaren en reproductie met bronvermelding en ongewijzigde inhoud toe.
  Controleer specifiek het dagproduct en geautomatiseerde zakelijke
  verwerking vóór opname. Geen algemene vrijgave voor model of publicatie.
- https://www.cse.com.cy/en-GB/disclaimer/ biedt onvoldoende bewijs voor
  geautomatiseerde koersopbouw. Voor alle drie blijven zakelijke interne
  analyse, systematische opslag, commerciële dienstverlening, openbare
  koersweergave en overdracht afzonderlijk onbevestigd.
- De Maltese Daily Trading Summary op
  https://www.borzamalta.com.mt/publications-and-statistics noemt als laatste
  jaararchief 2025. Toets de aparte Trading Statistics 2026 op
  datum, ISIN en echte opening. Sofia heeft een dynamische kalender,
  Boekarest blokkeerde de kalenderpagina. Zoek officiële alternatieven.
  Voor Londen en Luxemburg ontbreekt nog het volledige jaar 2026.
  De herbeoordeling van de overige bronnen loopt door.

## Actueel checkpoint — 15 december 2026, Boedapest en Bratislava

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Basis 4d407d4c, regressie 49623562162 geslaagd. Dagrun 49619547872
mislukt bij Milanese identiteit. TEST alleen gelezen, d23c1abf
HISTORY_TEST_PASSED. Geen uitrol of aanpassing van de dagelijkse keten.

Gedeeltelijk aangesloten XBUD (2026) en XBRA (2026/27). URL en SHA256
per jaar in trading-calendars.json. Onderzoeksgrens 23 uur lokaal.
Hongaarse pagina met 2025 in het pad vermeldt expliciet 2026.
De gekoppelde PDF voor 2027 betreft derivaten, dus geen basis voor aandelen.
21/26 uitbreidingsmarkten met kalender (+2), 20/26 voor 2026 (+2).
11 dagadapters (+0), vijf operationele markten. Geen extra technisch
complete markten, toelatingen, reeksen of nieuwe koersparen per markt.
Voor XBUD en XBRA zijn 11 en 14 december bij start de laatste afgesloten
onderzoekssessies, zonder toegelaten bron of eerste/laatste archiefdag.

Herhaal in Bash voor de zeven markten met de relevante actuele rapporten
`node scripts/research/pending-tapes.mjs research/admission/2026-12-15/{seven-tapes,six-current,oslo-current}.json`.
Alle 14 combinaties voor 14 en 15 december aanwezig. Geen nieuwe download.
Alleen diagnostiek, geen archiefbewijs. Bestaande dekking en afwijkingen
staan hieronder. Tests controleren ook datumwisseling, ontbrekend Oslo,
hergebruik van dezelfde inhoud, weekend en afwijzing van toekomstige data.

Bronbeoordeling per website op 15 december
- [XBUD](https://www.bse.hu/site/Angol/Contents/About-Us/Information-Center/terms-of-use)
  SHA256 90374234cbe50ef2d326f9ec7a0c968912588b80674038f1105d47aa43015d82.
  Kopiëren of hergebruik voor directe of indirecte inkomsten vereist toestemming.
  Beperkte uitzondering voor kleine delen bewijst geen recht op structurele inzameling.
- [XBRA](https://www.bsse.sk/bcpb/pravne-informacie/)
  SHA256 c37d8f904605d9cd871d8b4576d9ac41fcf52d41cb236097af321b1aca674a52.
  Artikel 2 beperkt tot eigen gebruik, anders voorafgaande toestemming.
  De aandelenlijst bevat ook fondsen. Selecteer later alleen bewezen bedrijven.
- Voor beide sites zijn geautomatiseerde toegang, zakelijk intern onderzoek,
  duurzame opslag en modelgebruik onvoldoende onderbouwd. Openbare weergave,
  commerciële diensten en overdracht afzonderlijk niet vrijgegeven.
  Onderzoek afzonderlijke licenties op dagbestanden buiten deze websites.

Vervolg met Sofia (dynamische kalender), Boekarest (geblokkeerde pagina),
Luxemburg, Malta (verbindingsfout) en Cyprus. Alternatieve bronnen voor
de overige markten blijven open. Controleer alleen nieuwe of ontbrekende sessies.

## Actueel checkpoint — 15 december 2026, zes sessies en twee kalenders

Cloud geslaagd — npm test, audit:codebase, history:test, alle researchtests, archiefreplay en Parijs-export.

Basis 06816991 na dagrun 49619547872. Vijf dagarchieven aanwezig,
kandidaatcontrole Milaan mislukt op identiteit. Regressie 49598784602
geslaagd. TEST d23c1abf HISTORY_TEST_PASSED gelezen, geen uitrol.

XSWX en XWAR gedeeltelijk aangesloten. Officiële SIX- en GPW-kalenders
2026/27 met URL en SHA256 per jaar in data/trading-calendars.json.
Onderzoeksgrens 23 uur lokaal. Geen koersrechten uit kalenderpublicatie.
19/26 uitbreidingsmarkten met kalender (+2), 18/26 voor 2026 (+2),
11 dagadapters (+0). Geen extra technisch volledige of operationele markt,
bedrijfsopname of duurzame koersopslag. Geen nieuwe archiefgrenzen.

Voor 15 december tweemaal identieke six-current.json via
node scripts/research/seven-tapes.mjs MAP 2026-12-15 XAMS XBRU XDUB XLIS XMIL XPAR
met EQUITIES/CURRENT_TRADING_DAY van de hieronder genoemde trades-file-route.
Alleen diagnostiek en hashes. Geen bewijs voor verdere automatische opbouw,
duurzame zakelijke opslag, modelgebruik, publicatie, diensten of overdracht.
Geen uitbreiding naar Live. De overige bronbeoordelingen blijven open.

node scripts/research/test-seven-session-coverage.mjs controleert 14 en 15
december. Bestaande openings- en slotparen per dag in die volgorde
XAMS 77/76, XBRU 100/95, XDUB 14/14, XLIS 29/25, XPAR 517/509.
Daarvan op 15 december 671 overeenkomsten. XMIL 270/257 en XOSL 226/219
uitsluitend transactieparen zonder dagreferentie. Geen nieuwe paren per markt.
Herstellijst in research/admission/2026-12-15 bij de drie tape-rapporten.
Controleer later de Parijse afwijking van 14 december tegen de officiële
veiling en verifieer de Milanese noteringsidentiteit vóór toelating.
Geen geschikte transactie bewijst geen handelsloze dag.

Vervolg met nieuwe afgesloten sessies, ontbrekende Europese kalenders
en een gedateerde Noordse dagbron met aantoonbare opslagrechten.

## Actueel checkpoint — 15 december 2026, Oslo, Noordse orderboeken, Praag en Londen

Basis 8a936d66, regressie 49572092419 geslaagd. Dagrun 49364687321
mislukt op identiteit Milaan. TEST d23c1abf HISTORY_TEST_PASSED alleen
gelezen. Geen uitrol of wijziging van de dagelijkse verwerking.

Van 26 uitbreidingsmarkten nu 17 met minstens een kalenderjaar (+2),
16 met 2026 (+1), 11 dagadapters (+0). XPRA officiële kalender 2026/27,
XLON alleen 2027 inclusief twee halve dagen. De Londense bron vermeldt
voor 2026 slechts resterende uitzonderingen. Ontbrekend jaar blijft
geblokkeerd. URL en SHA256 in trading-calendars.json. Lokale grens 23 uur
alleen voor onderzoek. Geen nieuwe technisch volledige of operationele
markten, toelatingen of opgeslagen reeksen. Per onderzochte markt nul
nieuwe archiefparen, geen nieuwe eerste of laatste archiefdag.

Euronext 14 december eerder gecontroleerd. Alleen Oslo voorbij de grens
bij start. node scripts/research/seven-tapes.mjs MAP 2026-12-15 XOSL
met OSL.zip van https://marketdata.euronext.com/data-reporting-service/trades-file/download/EQUITIES/CURRENT_TRADING_DAY/OSL
gaf tweemaal research/admission/2026-12-15/oslo-current.json.
244 kandidaten, 219 voorlopige orderboekparen, 10 controles en 15 zonder
geschikte transactie. Geen bewijs van officiële veilingen of handelsloosheid.
Controleer correcties na afronding van de publicatiedag. Tijdelijke ZIP
verwijderd. Interne toets volgens art. 1, geen vrijgave voor automatische
bewaring, modelgebruik, distributie, commerciële diensten of overdracht.

node scripts/history/nordic-book-review.mjs MAP 2026-12-11 2026-12-14
herhaalt met de 16 bestaande Nasdaq-bestanden volgens de namen, URL's en
hashes in research/admission/2026-12-15/nordic-books.json. Eén momentopname
per segment, geen twee dagbestanden. Van 1114 regels zijn 470 gekoppeld aan
de voorselectie. Stockholm 275/738, Helsinki 119/199, Kopenhagen 76/144,
IJsland 0/33. Geen toelating op symbool alleen. First North apart.
Geen handelsdatum, dus geen prijs voor beide sessies. Controleer per ISIN
de gemarkeerde identiteit en activiteit later. Nasdaq EOD vereist afzonderlijk
bewijs van toegang. Geen toestemming afgeleid voor zakelijk onderzoek buiten
bestaande controles, opslag, weergave, commerciële verwerking of overdracht.

Gerichte tests seven-tapes, nordic-book-review, europe-admission en
next-market-calendars geslaagd. Vervolg de nog ontbrekende Euronext-sessies
na afsluiting en werk aan de kalenders van Zürich en Warschau en een
gedateerde alternatieve Noordse bron. Cloud geslaagd: npm test, audit:codebase,
history:test, researchtests, archiefreplay en Parijs-export. TEST_PUBLICATION_EVIDENCE via Actions.

## Actueel checkpoint — 15 december 2026, Xetra en Wenen

Basis 00bf635e, regressie 49546913866 geslaagd. Dagrun 49364687321 mislukt
op identiteit Milaan. TEST d23c1abf HISTORY_TEST_PASSED alleen gelezen.
Geen uitrol. Euronext 14 december eerder gecontroleerd, 15 december nog open.

Van 26 uitbreidingsmarkten nu 11 dagadapters (+1) en 15 kalenders (+0).
Xetra gedeeltelijk, Wenen geblokkeerd voor dagprijzen. Geen nieuwe technisch
complete of operationele markt, geen toelating. Voor beide nul opgeslagen
paren, geen eerste of laatste archiefdag. Geen wijziging in dagelijkse keten.

node scripts/history/central-tape-review.mjs T7 DAGBESTAND.gz 2026-12-14
met T7 uit research/admission/2026-12-14/europe-reference.json en de
DETR-download uit research/admission/2026-12-15/central-tape.json.
Beide hashes en werklijst per ISIN opgenomen. Bytegelijke herhaling.
11 december HTTP 404 voor DETR-posttrade-daily-2026-12-11.json.gz.
Geen latere T7-identiteiten terugprojecteren. Xetra 336 kandidaten, 335
registermatches, 324 met activiteit en identiteit voor technische controle.
165993 orderboekregels XETA/XETB. Retail en andere mechanismen uitgesloten.
131 eerste/laatste prijsparen, 150 voor controle van transactiekenmerken
en gelijke tijdstippen, 43 zonder passende regel. Geen bewijs van handelsloze
dagen, volledig volume, officiële veilingen of primaire toelating.

Wenen 51 kandidaten, 23 externe verwijzingen naar XWBO waarvan alleen
Erste Group ook eerder als primaire notering bevestigd. Geen Weense koers
afgeleid. https://www.wienerborse.at/en/market-data/market-data-sales/
gaf HTTP 403, beide sessies 11 en 14 december onbevestigd. Geen vrijgave
voor geautomatiseerde toegang, opslag, weergave, commercie of overdracht.

https://mfs.deutsche-boerse.com/DETR-posttrade voorwaarden onderdeel I.2
beperken gratis gebruik tot niet-gecommercialiseerde data. Ook betaalde
diensten met toegevoegde waarde licentieplichtig. Alleen technische toets,
tijdelijke koersbron verwijderd. Geen structurele opslag, openbare weergave,
modelgebruik of overdracht vrijgegeven. Zoek apart gelicentieerde bronnen.
Gerichte tests central-tape en europe-admission geslaagd. Vervolg met
de gedeelde Noordse dagroute voor Stockholm, Helsinki, Kopenhagen en Reykjavik.
Cloud geslaagd: npm test, audit:codebase, history:test, researchtests,
archiefreplay en Parijs-export. TEST_PUBLICATION_EVIDENCE via Actions.

## Actueel checkpoint — 15 december 2026, Zagreb en Ljubljana

Basis 34c688f8, regressie 49524962546 groen. Dagrun 49364687321 mislukt
(Milaan, identiteit). TEST alleen gelezen, d23c1abf HISTORY_TEST_PASSED.
Euronext 14 december reeds getoetst, 15 december nog open. Geen uitrol.

Van 26 uitbreidingsmarkten nu 15 met kalender (+2), 10 met dagadapter (+2).
Beide gedeeltelijk. Geen nieuwe technisch volledige of operationele markten,
toelatingen of opgeslagen reeksen. Per markt nul opgeslagen paren, geen
eerste of laatste archiefdatum. Kalenders 2026 en 2027 volgens beurslijsten
met URL en hash in trading-calendars.json. 23 uur lokaal als onderzoeksgrens.
18 november 2026 officieel gesloten in Zagreb.

node scripts/history/regional-day-review.mjs MAP 2026-12-11 2026-12-14
op toegestane invoer MIC-JJJJ-MM-DD.csv. Twee keer bytegelijk met
research/admission/2026-12-15/regional-day.json, inclusief bronhash en
herstellijst per ISIN. Gerichte tests regional-day, southeast en
next-market-calendars geslaagd. Cloudregressies npm test, audit:codebase,
history:test, researchtests, archiefreplay en Parijs-export geslaagd. Zagreb 55 kandidaten, 29 en 31 paren
bij 39 unieke noteringen, 25 en 23 nulmeldingen, tweemaal ontbrekend.
Ljubljana 15 kandidaten, 11 en 10 paren bij 11 unieke noteringen,
4 en 5 nulmeldingen. Nul is geen bewezen handelsloze dag. Vergelijk
ontbrekende regels later met het officiële handelsrapport. Verifieer
bedrijfsactiviteit, hoofdnotering en slotdefinitie vóór toelating.

Bronvoorwaarden gecontroleerd op 15 december na technische steekproef
https://zse.hr/en/terms-of-use/1732 en https://ljse.si/en/terms-of-use/1048.
Beide websites beperken kopiëren tot persoonlijk niet-commercieel gebruik.
Geen afzonderlijke REST-licentie aangetoond. Geen verdere zakelijke
onderzoeksinvoer, structurele opslag, openbare weergave, commerciële
verwerking of overdracht onder deze voorwaarden. Tijdelijke CSV's verwijderd.
Zoek toegestane alternatieve bron. Vervolg met Wenen en Frankfurt/Xetra
op basis van hun bestaande kalenders. TEST_PUBLICATION_EVIDENCE via Actions.

## Actueel checkpoint — 15 december 2026, Madrid en Sofia

Basis c5c507e3, regressie 49474697997 geslaagd. Dagrun 49364687321
mislukt door identiteitsconflict Milaan. TEST alleen gelezen op d23c1abf,
HISTORY_TEST_PASSED. Geen uitrol, planning of dagelijkse verwerking gewijzigd.

Van 26 uitbreidingsmarkten nu 8 met dagadapter (was 6), 13 met kalender
(ongewijzigd). XMAD en XBUL gedeeltelijk, nul extra technisch complete of
operationele markten, toelatingen, opgeslagen reeksen of gearchiveerde
koersparen. Voor beide geen nieuwe eerste of laatste archiefdag.

Herhaal per datum 2026-12-11 en 2026-12-14 met
node scripts/history/southern-day-review.mjs --plan DATUM voor de exacte
190 verzoeken en bestandsnamen (post als formulier). Gebruik alleen
toegestane bronbestanden buiten Git in een eigen map per datum.
node scripts/history/southern-day-review.mjs MAP DATUM geeft controles
en SHA256 per bestand. Beide herhalingen bytegelijk. Zie per ISIN
research/admission/2026-12-15/southern-{11,14}.json. Gerichte tests
test-southern-day, test-europe-admission en test-next-market-calendars geslaagd.

Madrid BME HistoricalSharesPrices op 108 operationeel beoordeelde kandidaten.
103 en 106 slotcontroles. Opening ontbreekt. Controleer later bij REFERENCE_REVIEW
de slotdefinitie en bij TURNOVER_REVIEW de omzetbasis. Twee ontbrekende regels.
Sofia BSE 40 kandidaten, profiel met gewone aandelen Premium/Standard in EUR.
21 en 23 grafiekparen met gelijke laatste prijs, bereik en volume in sessietabel.
19 en 17 ontbrekend, geen bewezen handelsloze dagen. Openingsprijs niet
onafhankelijk bevestigd. Laatste prijs bewijst geen officiële slotdefinitie.
Toets nog kalender, hoofdnotering en bedrijfsactiviteit voor Sofia.
Beide bronnen beperkt tot technische toets. Geen vrijgave van automatische
verzameling, duurzame zakelijke opslag, weergave, modelgebruik, verkoop
of overdracht. Vervolg gedeelde dagbestanden Zagreb en Ljubljana.
Cloud geslaagd: npm test, audit:codebase, history:test, researchtests,
grafiekreplay en Parijse export. TEST_PUBLICATION_EVIDENCE via Actions.

## Actueel checkpoint — 15 december 2026, zeven vertraagde aandelenbestanden

Basis 6a854ad7, regressie 49470890150 geslaagd. Dagrun 49364687321
mislukt, Milaan identiteitsconflict. TEST alleen gelezen, d23c1abf
HISTORY_TEST_PASSED. Geen uitrol of verandering aan dagelijkse verwerking.

Bron https://marketdata.euronext.com/data-reporting-service/trades-file
met per segment /download/EQUITIES/PREVIOUS_TRADING_DAY/{segment}.
Gebruik de zeven originele ZIP's buiten Git met de segmentcode als naam.
Herhaal met node scripts/research/seven-tapes.mjs MAP 2026-12-14 en
vergelijk research/admission/2026-12-15/seven-tapes.json inclusief beide
hashes per bestand. De URL schuift door. Zonder dezelfde bytes is alleen
een nieuwe steekproef mogelijk. Gerichte test via node scripts/research/test-seven-tapes.mjs.

1.503 registerregels inclusief 604 kandidaten. 1.179 eerste en laatste
orderboekprijzen, 84 gevallen voor controle en 240 zonder geschikte print.
Geen conclusie over handelsloosheid of dagvolume. 23 oudere transacties
uitgesloten. 682/683 paren gelijk aan bestaande dagbestanden.
ALXP FR0013345493 later op veiling en officiële slotdefinitie toetsen.
Bij REVIEW_PRINTS controleer correcties, valuta, aantallen en gelijke tijden.
Milaan 270 en Oslo 226 zonder vergelijking, geen nieuwe toelating.
Geen koersen opgeslagen of gepubliceerd. Geen modelinvoer.

Art. 1 en 5–8 vertraagde transactiebestanden ondersteunen interne analyse.
Controleer vóór structurele opslag automatische toegang, bewaartermijn
en een goedgekeurde besloten archiefbestemming. Toets commerciële afgeleiden,
verspreiding en overdracht apart. Geen rechten overgenomen voor Live.
Vervolg met Madrid en Sofia terwijl de besloten opslagroute openstaat.
Cloud geslaagd: npm test, audit:codebase, history:test, alle researchtests,
grafiekreplay en Parijse exportcontrole. TEST_PUBLICATION_EVIDENCE via Actions.

## Actueel checkpoint — 15 december 2026, technische uitbreiding Noord-Europa

Start dd495734, regressie 49468336442 geslaagd. Dagrun 49364687321
mislukt na vijf archieven met identiteitsconflict Milaan. TEST alleen
gelezen op d23c1abf HISTORY_TEST_PASSED vijf markten. Geen uitrol.

Van 26 uitbreidingsmarkten nu 13 met kalender (was 6), 6 met dagadapter
(was 3). XSTO XCSE XHEL XICE 2026–27 uit nordic-main.json, XTAL XRIS
XLIT 2026 uit officiële HTML-handelskalender. De 2027-opvraag gaf 2026,
ICS kende onjuiste markttoewijzing. Geen extrapolatie. Lokale grens
23 uur conservatief voor controles. Geen activering dagelijkse verwerking.

node scripts/history/baltic-day-review.mjs MAP 2026-12-14 met shares
en ISIN-bestanden volgens plan plus stats volgens baltic-day.json in
research/admission/2026-12-15. Primaire pagina zonder bewezen datum.
Alternatieve Nasdaq-dagstatistiek exact één dag, 25/10/23 bereikcontroles.
Zes nulmeldingen zonder definitief handelsbewijs, zeven overige uitzonderingen.
11 december gaf 56 controles via primaire route. Gerichte tests en
bytevergelijking geslaagd. Volledige regressie en TEST_PUBLICATION_EVIDENCE
per SHA in Actions. Geen toelating of koersopslag. Nasdaq Baltic disclaimer
beperkt hergebruik. Interne verwerking buiten technische toets, permanente
opslag, openbare weergave, commercieel gebruik en overdracht niet vrijgegeven.
Controleer bedrijfsactiviteit, hoofdnotering en officiële slotdefinitie.

Vervolg de herbeoordeling van alternatieven voor alle 26 markten.
Prioriteit concrete dagadapters voor Madrid en Sofia met bestaande providers,
daarna gedeelde kalender- en dagkoppelingen. Registreer rechten per doel.
## Actueel checkpoint — 15 december 2026, Growth, Access, AIM en Frankfurt

Start 82104398, regressie 49452528807 geslaagd. Dagrun 49364687321
mislukt na vijf archieven door Milaan. TEST alleen gelezen op d23c1abf
HISTORY_TEST_PASSED vijf markten. Geen uitrol of nieuwe toelating.

research/admission/2026-12-15/growth-archive.json vergelijkt acht bestaande
segmenten onder Parijs, Brussel, Dublin en Lissabon, 1 t/m 14 december.
390 noteringen, 2449 gelijke OHLCV-regels, 1409 nulvolumebewijzen,
34 onopgelost en acht retrospectieve beoordelingen apart. Bij 31 XMLI
ontbreekt een historiebestand. Bewijs per dag blijft afzonderlijk toetsbaar.
Reproductie node scripts/research/growth-archive.mjs op dit checkpoint.

venue-crosscheck.json gedeeltelijk. XFRA 563 actieve EUR-aandelen waarvan
375 LEI-koppelingen en 55 voor verdere controle met bedrijfsbewijs.
AIMX 74 indirecte verwijzingen, 66 LEI en 65 unieke Londense registermatches.
ALXB 44 indirect, 35 LEI. Geen ALXP of ENXL in deze Frankfurtse selectie.
Geen lokale notering afleiden. Herhaal node scripts/research/venue-crosscheck.mjs
MAP met fra.gz en GLEIF-bestanden per ISIN met mtime en hashes volgens rapport.
Gerichte tests en bytevergelijkingen geslaagd. Volledige regressie en
TEST_PUBLICATION_EVIDENCE per SHA in Actions. Vervolg met de lokale
AIM-lijst en Euronext Growth Brussel, officiële slotbron, kalender,
hoofdnotering en rechten voor opslag, commercieel gebruik en overdracht.

## Actueel checkpoint — 15 december 2026, Frankfurt en NewConnect

Start 82b90b45, regressie 49435378513 geslaagd. Dagrun 49364687321
mislukt na vijf archieven door identiteitsconflict Milaan. TEST alleen
gelezen, d23c1abf HISTORY_TEST_PASSED vijf markten. Geen uitrol.

Werklijst research/admission/2026-12-15/frankfurt-segments.json.
XFRA gedeeltelijk. Directe selectie T7 op 15 december, daarna GLEIF en
bestaande bedrijfsbewijzen. Per primaire MIC aantal / LEI / activiteit
FRAS 19/17/5, FRAB 242/57/3, FRAA 40/39/9, HANA 1/1/0, XHAN 11/11/2.
122 unieke LEI's. Hannover lokaal HTTP 403 op www.boerse-hannover.de/aktien/.
Alleen Frankfurtse instrumenten, geen bewijs lokale hoofdnotering.
Herhaal node scripts/research/frankfurt-segments.mjs MAP met fra.gz
(hash ongecomprimeerd) en GLEIF per ISIN als bestandsnaam met mtime.

XNCO gedeeltelijk. 2022 en 2023 samen 501 rapporten met 89822 gecontroleerde
regels, 25799 volumebeoordelingen open. Herhaal zoals vorig checkpoint.
node scripts/research/newconnect-coverage.mjs verbindt de vijf jaargangen
t/m 14 december 2026. 247427 regels voor 326 ISIN's, 201 in alle jaren.
Geen continuïteitsclaim. Geen toelating of prijsopslag. Controleer klasse,
activiteit, primaire notering, kalender, slot en opslag-, gebruiks- en
overdrachtsrechten. Afwijkingen apart per status en ISIN.
Gerichte tests en bytevergelijkingen geslaagd. Volledige regressie en
TEST_PUBLICATION_EVIDENCE per SHA in Actions. Vervolg met de nog niet
vergeleken Frankfurtse XFRA-regels en Europese segmenten AIM en Access
na controle van de bestaande dekking.

## Actueel checkpoint — 15 december 2026, NewConnect en Europese segmenten

Start 15e1b939, regressie 49415020102 geslaagd. Dagrun 49364687321
mislukt na vijf archieven, identiteitsconflict Milaan. TEST alleen gelezen
op d23c1abf, HISTORY_TEST_PASSED voor vijf markten. Geen uitrol.

Werklijst research/admission/2026-12-15. XNCO gedeeltelijk, 249 rapporten
per jaar. 2024 49023 gecontroleerde regels bij 272 ISIN's, 2025 54186
bij 287, samen 297 unieke ISIN's. 30356 volumebeoordelingen open.
25 weekdagen zonder rapport blijven onbekend. Herstel per status, ISIN
en sessie in xnco-YYYY.json. Geen historische lidmaatschapsclaim.
Herhaal python3 scripts/research/newconnect-history.py MAP JAAR met xlrd,
reg uit het checkpoint van 14 december en YYYYMMDD.xls volgens url.
Klasse versus rechten, activiteit, hoofdnotering, kalender, slotdefinitie,
opslag, commercieel gebruik en overdracht blijven open.

Wenen direct-market-plus HTTP 403. segments.json vergelijkt 11 segmenten
met T7 van 15 december en bestaande registers. Vier Weense overlappingen,
acht nieuwe onderzoekskandidaten in Duitsland. Geen lokale toelating
of koersarchivering. Herhaal node scripts/research/segment-reference.mjs T7.
Bronhashes, bytevergelijkingen en test-segment-history geslaagd.
Volledige regressies en TEST_PUBLICATION_EVIDENCE per SHA in Actions.
Vervolg met de lokale registers voor Frankfurt Scale, Freiverkehr en
Hannover en toets daarna overige Europese groeimarkten op dekking.

## Actueel checkpoint — 14 december 2026, First North

Start bb936946, regressie 49392355998 geslaagd. Dagrun 49364687321
mislukt na vijf archieven met identiteitsconflict Milaan. TEST alleen
gelezen, d23c1abf HISTORY_TEST_PASSED vijf markten. Geen uitrol.

Vier gedeeltelijke koppelingen in research/admission/2026-12-14/first-north.json.
Finland 41/50, Denemarken 23/27, Zweden 263/326 en IJsland 5/5 door
voorselectie tegen Nasdaq hoofdmarkten en goedgekeurde ISIN's.
76 naar repairs voor afzonderlijke beoordeling van identiteit en activiteit.
Alle 408 zonder segment-MIC en handelsdatum. Doelcodes indicatief.
19 onbekende volumes. Geen bewezen handelsloze dag. Geen toelating of
koersopslag. Beurskalender moederbeurs indicatief, segmentuitzonderingen,
hoofdnotering, bedrijfsactiviteit, EOD-historie en rechten voor opslag,
commercieel gebruik en overdracht open. Xetra-bestand voor 15 december uitgesloten.
Herhaal node scripts/research/first-north.mjs MAP met bestanden volgens
nordic-main.json en vier snapshots genoemd naar code volgens sources.
Bytevergelijking en test-first-north geslaagd. Volledige regressies en
TEST_PUBLICATION_EVIDENCE per SHA in Actions. Vervolg met Europese
groeimarkten in Polen en Oostenrijk na vergelijking met bestaande dekking.

## Actueel checkpoint — 14 december 2026, Spanje en Portugal

Start 6234413e, regressie 49370476568 geslaagd. Dagrun 49364687321
mislukt na opslag van vijf markten, identiteit Milaan geblokkeerd.
TEST d23c1abf HISTORY_TEST_PASSED op 11 december, alleen gelezen.
Werklijst research/admission/2026-12-14/iberian-segments.json.
GROW 101 en SCLE 61 registerregels. Sector 07 conservatief uitgesloten.
42 en 5 kandidaten met 32076 en 240 gedeeltelijke koersregels binnen
14 december 2021 t/m 13 december 2026. Geen opening, geen bewijs van
historisch segmentlidmaatschap. 282 onbevestigde volumes apart.
Tien resterende ENXL-profielen met overeenkomstige naam en ISIN, zes
vastgoedcontroles en vier activiteitscontroles open. ALXL reeds opgenomen.
Vijf markten gecontroleerd op bestaande sessiebestanden t/m 14 december.
15912 verhandelde regels gelijk aan historie. 3440 nulvolumebewijzen,
147 andere bewijssoorten apart nalopen en 151 onbevestigde sessieregels.
Geen toelating, prijsopslag of uitrol. Hoofdnotering, activiteit, kalender,
slotdefinitie, opslag, commercieel gebruik en overdracht blijven open.
Herhaal op deze commit met node scripts/research/iberian-segments.mjs MAP
en de exacte bronbestanden volgens sources. Bytevergelijking en gerichte
test geslaagd. Volledige regressie en TEST_PUBLICATION_EVIDENCE per SHA in Actions.
Vervolg met ontbrekende Europese groeisegmenten in Finland en Denemarken
na vergelijking met bestaande registers. Individueel herstel blijft apart.

## Actueel checkpoint — 14 december 2026, NewConnect en START

Start b6f3e814, vorige regressie 49346512252 geslaagd. Dagrun 49364687321
mislukt na archivering van vijf markten op 14 december. Oslo REVIEWED,
Milaan BLOCKED wegens CANDIDATE_QUOTE_IDENTITY_MISMATCH. Niet vrijgeven.
TEST d23c1abf HISTORY_TEST_PASSED bleef op 11 december. Geen uitrol.
Schermregressie gereproduceerd en hersteld door actuele markten en het
bewezen kandidaatvenster van 12 december afzonderlijk te renderen.
Werklijst research/admission/2026-12-14/newconnect-start.json.
XNCO 348 registerregels, 241 rapporten 2 januari t/m 14 december, XLS en XLSX.
54396 koersregels bij 286 kandidaat-ISIN's, 2515 nulmeldingen, 9779 volumes
onbevestigd. De gecombineerde aandelen- en rechtenrubriek vereist nog bewijs
van aandelenklasse. STRT 6 vertraagde opening/laatste waarnemingen bij
bestaande Praagse noteringen, 4 nulmeldingen en 1 registercontrole open.
Geen nieuwe toelating of archivering. Controleer bedrijfsactiviteit,
hoofdnotering, kalender, slotdefinitie en opslag-, handels- en overdrachtsrechten.
Reproductie met python3 scripts/research/newconnect-start.py MAP (openpyxl,
xlrd, sources-bestandsnamen en body met exacte POST uit reg.post).
Gerichte tests en bytevergelijking geslaagd. Controleer volledige regressie
en TEST_PUBLICATION_EVIDENCE per commit in Actions. Vervolg met de resterende
groeimarkten in Spanje en Portugal na vergelijking met bestaande registers.

## Actueel checkpoint — 14 december 2026, Europese groeimarkten

Bij de eindcontrole van 3c6b579a rond 17.15 UTC blokkeerde de TEST-publicatie
wegens PUBLICATION_SESSION_STALE_OR_FUTURE voor XAMS, XBRU en XPAR. Archieven
t/m 11 december. Controleer na de normale dagrun het bewijs van de nieuwe
archiefcommit afzonderlijk. Regressie 49345969262 geslaagd, TEST BLOCKED.
Geen aanpassing aan planning of beveiliging.
Start 271929f0, regressie 49339036056 en dagrun 48850898599 geslaagd.
TEST d23c1abf live, HISTORY_TEST_PASSED op vijf markten, alleen gelezen.
Werklijst en bronhashes research/admission/2026-12-14/growth-venues.json.
XZAP 238 en XLJM 240 daglijsten januari t/m 11 december 2026. Respectievelijk
62 en 157 gecontroleerde koersregels. 651 en 2485 nulmeldingen apart.
Historische segmenten tellen niet als nieuwe actieve bedrijven. Oude slotprijzen
niet overnemen. Ontbrekende werkdagen zijn geen bewezen beurssluitingen.
XTND 19 uitgevers, 11 gewone aandelen gekoppeld, zeven met 3052 gecontroleerde
grafiekregels vanaf 21 oktober 2021. Negen prijsafwijkingen en één omzetafwijking.
Kalenderbewijs Boedapest alleen 2026. AeRO beide BVB-hosts HTTP 500.
Geen toelating, archivering of uitrol. Verifieer bedrijfsactiviteit, hoofdnotering,
kalender, slotdefinitie, bewaarbevoegdheid, commercieel gebruik en overdracht.
Herhaal node scripts/research/growth-venues.mjs MAP met bestanden volgens sources.
Bytevergelijking en gerichte tests growth-venues, southeast en europe-round geslaagd.
Volledige regressie en TEST_PUBLICATION_EVIDENCE per SHA in Actions.
Vervolg Europese breedte met nog ontbrekende groeimarkten in Warschau en Praag,
controleer eerst overlap met de registers. Laat detailherstel op de werklijst.

## Actueel checkpoint — 14 december 2026, Sofia en Bratislava

Start b29c4460, regressie 49336160813 en dagrun 48850898599 geslaagd.
TEST d23c1abf live, HISTORY_TEST_PASSED op vijf markten, alleen gelezen.
Werklijst research/admission/2026-12-14/sofia-bratislava.json.
Twee aanvullende XBUL-segmenten gedeeltelijk gekoppeld. ABUL 41 kandidaten
met 721 gecontroleerde grafiekregels, GBUL 13 met 760, EUR in 2026 t/m
11 december. Ontbrekende dagen onbekend. Geen extra zelfstandige beurzen.
XBRA daglijst 14 december HTTP 400. Elf officiële maandrapporten januari
t/m november geven 19 laatste prijsdatums voor Biotika en Prvá strategická.
Maandvolume nooit als dagvolume gebruiken. Tatra banka met gescheiden
duizendtallen apart controleren, net als mogelijke dubbele noteringen.
Geen toelating, archivering of uitrol. Verifieer bedrijfsactiviteit,
hoofdnotering, kalender, slotdefinitie, opslag, commercieel gebruik en overdracht.
Herhaal node scripts/research/sofia-bratislava.mjs SOFIAMAP BRATISLAVAMAP
met pdftotext en bronbestanden volgens sources, alle id-profielen uit
southeast.json in SOFIAMAP. Gerichte tests en bytevergelijking geslaagd.
Controleer regressies en TEST_PUBLICATION_EVIDENCE per SHA in Actions.
Vervolg Europese breedte met nog ontbrekende groeisegmenten van Zagreb,
Boedapest en Boekarest na vergelijking met bestaande registers.

## Actueel checkpoint — 14 december 2026, Moldavië en Albanië

Start 4beacca9, regressie 49333904623 en dagrun 48850898599 geslaagd.
TEST d23c1abf live, HISTORY_TEST_PASSED, vijf markten, alleen uitgelezen.
XMOL gedeeltelijk. Twee BVM-registers met 13 PR en 16 MTF geldige codes,
inclusief mogelijke voorlopige noteringen. MD14ARGO1006 afgezonderd wegens
ongeldig controlecijfer. Tien dagrapporten 18 november t/m 14 december.
Zeven regels van twee banken gekoppeld aan naam, ISIN, nominale waarde en
uitgifteomvang. Geen officiële opening of slot afgeleid. 52 regels buiten
interactieve aandelenhandel apart gehouden. Geen toelating of archivering.
Werklijst, bronnen en hashes in research/admission/2026-12-14/moldova.json.
Herhaal met python3 scripts/research/moldova-reports.py BRONMAP (xlrd).
Gerichte test en bytevergelijking geslaagd. Volledige regressie en exact
publicatiebewijs per SHA in Actions. Geen uitrol. Kalender, hoofdnotering,
bedrijfsactiviteit en commerciële en overdrachtsrechten blijven open.
XALS en toezichthouder HTTP 403 vanuit cloud, XTIR zonder ISO-website.
Vervolg met aanvullende aandelenmarkten in Sofia en Bratislava na vergelijking
met de bestaande inventaris. Individuele uitzonderingen blijven apart.


## Actueel checkpoint — 14 december 2026, Balkan
Run 49332694396 op 3b85b253 miste na sluiting een nog niet verwerkt dagarchief.
Schermtest voor REVIEWED nu reproduceerbaar per 12 december, gericht geslaagd.
Actuele bron- en archiefcontroles blijven ongewijzigd.

Start 18928512, regressie 49329746637 en dagrun 48850898599 geslaagd.
TEST d23c1abf alleen gelezen, HISTORY_TEST_PASSED, vijf markten met 899 bedrijven t/m 11 december.
Werklijst en bronhashes in research/admission/2026-12-14/balkan-sessions.json.
Vier gedeeltelijke bronlezers, geen nieuwe toelating of archivering.
XSSE en XBLB 44 werkdagen 13 oktober t/m 11 december, geen bevestigde kalender.
XSSE 141 registerkandidaten, 144 OHLCV, 5760 nulmeldingen zonder handelsbewijs,
25 november leeg. XBLB 105 prijsindicaties uit ranglijsten, omzet is geen volume.
XMNX acht profielen met 72 prijsindicaties. XBEL vijf OHLCV op 14 december.
XMAE beide hosts HTTP 503. ISIN, bedrijfsactiviteit, kalender, bewaarbevoegdheid,
commercieel gebruik en overdracht blijven toelatingsvoorwaarden. Geen ruwe data in Git.
Herhaal met python3 scripts/research/balkan-sessions.py BRONMAP (xlrd en openpyxl),
bestandsnamen volgens sources, behoud mtime voor identieke uitvoer.
Gerichte test en bytevergelijking geslaagd. Controleer volledige regressie en
TEST_PUBLICATION_EVIDENCE per commit in Actions. Geen uitrol.
Vervolg Europese breedte met officiële aandelenregisters van Moldavië en Albanië,
controleer eerst of er operationele aandelenuitgevers zijn. Detailherstel blijft apart.
## Actueel checkpoint — 14 december 2026, Duitse regionale uitgevers

Start 12a29a63, regressie 49327511433 en dagrun 48850898599 geslaagd.
TEST d23c1abf alleen gelezen, HISTORY_TEST_PASSED en vijf publicaties t/m 11 december.
Werklijst en herstelregels research/admission/2026-12-14/regional-issuers.json.
105 afzonderlijke GLEIF-ISIN-filters geven 101 unieke actieve juridische entiteiten.
Acht regels met gedeelde LEI apart gezet. Alleen bij overeenkomst van ISIN en
LEI met het Frankfurtse kandidaatregister en bestaande activiteit, bron en
documenthash door naar vervolgcontrole. XMUN 5/47, XDUS 7/34, XSTU 1/16,
XHAM 0/8. Juridische status alleen bewijst geen operationeel bedrijf.
Deze doorsnede telt geen nieuwe ondernemingen. Alle vier gedeeltelijk onderzocht.

www.boerse-muenchen.de, www.boerse-duesseldorf.de en www.boerse-hamburg.de
gaven HTTP 403. Stuttgart 36 kalenderuitzonderingen in 2026 en 2027 met
onderscheid tussen Xitaro, TradeRebel en cats-Direct. Lokale hoofdnotering,
dagbron, opslag- en overdrachtsrechten open. Geen koersimport of uitrol.
107 tijdelijke bronbestanden buiten Git, URL, hash en mtime in sources.
node scripts/research/regional-issuers.mjs MAP met pdftotext gaf bytegelijke
uitvoer. node scripts/research/test-regional-issuers.mjs geslaagd. Controleer
volledige regressie en TEST_PUBLICATION_EVIDENCE in Actions per commit.
Vervolg de brede ronde met nog ontbrekende Europese aandelenmarkten
Belgrado, Sarajevo, Banja Luka, Skopje en Montenegro. Houd segmenten apart.

## Actueel checkpoint — 14 december 2026, Frankfurt en Zweedse markten

Start 231319a2, regressie 49324835719 en dagrun 48850898599 geslaagd.
TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED, vijf publicaties t/m 11 december.
Aanvulling werklijst in research/admission/2026-12-14/venue-registers.json.
XFRA gedeeltelijk. Alle 431 T7-verwijzingen inclusief tien nieuwe ISIN's
matchen een actieve EUR-aandelenregel in de Frankfurtse lijst met dezelfde
primaire MIC. 299 verwijzen naar Frankfurt of een segment daarvan. Zelfde
bronfamilie, geen zelfstandig bewijs van hoofdnotering of bedrijfsactiviteit.
XHAN lokaal geblokkeerd door HTTP 403, elf indirecte verwijzingen.

XSAT en XNGM gedeeltelijk. Spotlight 136 regels waarvan 121 voor onderzoek,
NGM 98 waarvan 86. Alleen directorygegevens. 28 Zweedse kalenderuitzonderingen
NGM 2026–2027. NGM-maandstatistiek november betreft handelsleden, geen
individuele dagkoersen. Geen nieuwe koersimport, toelating of uitrol.
Controleer lokale ISIN, uitgever, activiteit, opslag- en overdrachtsrechten.
Tien bronbestanden tijdelijk buiten Git. Bewaar mtime, comprimeer Frankfurt
met gzip, hash over ongecomprimeerde bytes. python scripts/research/venue-registers.py
MAP gaf bytegelijke uitvoer. node scripts/research/test-venue-registers.mjs
geslaagd. Volledige regressie en TEST_PUBLICATION_EVIDENCE per commit via Actions.
Vervolg met aanvullende Europese handelsplaatsen München, Düsseldorf, Stuttgart
en Hamburg. Onderzoek gedeelde daglijsten en voorkom dubbele ondernemingen.

## Actueel checkpoint — 14 december 2026, aanvullende handelsplaatsen

Start c86a1a79, regressie 49316532800 en dagrun 48850898599 geslaagd.
TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED, vijf publicaties t/m 11 december.
Aanvulling op europe-round.json in research/admission/2026-12-14/regional-venues.json.
ISO 10383 koppelt XGAT aan TGAT. Tien actieve operatorcodes met 431 unieke
T7-verwijzingen inclusief segmenten. 421 in de bestaande inventarissen,
geen in de vijf operationele registers. Tien nieuwe aanwijzingen bij Frankfurt,
Hannover, Spotlight en NGM. De acht plaatsen zonder lokale toets blijven
uitsluitend referenties. Geen koersimport, nieuwe toelating of uitrol.

TGAT gedeeltelijk, 36 aandelenpagina's met 6.476 unieke codes, alle elf
T7-verwijzingen gevonden. 18 kalenderuitzonderingen in 2026 en 2027.
BX Swiss gedeeltelijk, 13 lokaal genoteerde binnenlandse aandelenregels,
twee van drie T7-verwijzingen bevestigd. Geen bewijs van unieke actieve
ondernemingen of toegestane opslag, publicatie en overdracht van koersen.
Herstelregels per ISIN apart houden. Eerst breed verder met lokale registers
Frankfurt, Hannover, Spotlight en NGM, daarna overige Europese aandelenmarkten.

Bronnen met URL en SHA256 in het bewijs. Ruwe bestanden tijdelijk buiten Git.
Bewaar naam en mtime. python scripts/research/regional-venues.py MAP T7CSV
leverde bytegelijke uitvoer. node scripts/research/test-regional-venues.mjs
geslaagd. Volledige regressies en TEST_PUBLICATION_EVIDENCE per commit via Actions.

## Actueel checkpoint — 14 december 2026, vijf markten en Europese werklijst

Start 3c7abbfe, regressie 49294124943 en dagrun 48850898599 geslaagd.
TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED, vijf publicaties t/m 11 december.
research/admission/2026-12-14/europe-round.json bundelt 31 markten met
bewijsverwijzingen, 5 operationeel, 23 gedeeltelijk en 3 geblokkeerd.
Dit is geen volledige Europese dekking. Geen uitrol of nieuwe toelating.

XLJU 90 officiële daglijsten 10 augustus–11 december, 1.002 gecontroleerde
regels op 16 ISIN's en 528 nulmeldingen. CT en AUCT zonder blokhandel.
XMAL 30 overeenkomsten van officiële primaire aandelen met laatste transactie,
geen OHLC. XLUX zeven exacte registerovereenkomsten uit 18 bronregels.
Voorselectie respectievelijk 15, 24 en 5. Activiteit, hoofdnotering, kalender,
slotdefinitie, opslag en commerciële overdrachtsrechten verder onderbouwen.
XBRA PriceList/GetShare 11 december HTTP 400, XCYS companies alleen dynamische
pagina zonder verifieerbare registerregels. Parkeer afzonderlijke uitzonderingen.

Bewaar 95 bronbestanden buiten Git met naam en mtime uit sources, voor lux
ook het POST-object als query. node scripts/research/europe-round.mjs MAP
met pdftotext gaf bytegelijke uitvoer. test-europe-round.mjs en
test-southeast.mjs geslaagd. Volledige regressies en TEST_PUBLICATION_EVIDENCE
per commit in Actions. Vervolg met de aanvullende MIC's uit europe-reference.json,
eerst Duitse handelsplaatsen en Bern, verifieer markt versus segment en
voorkom dubbeltelling. Daarna verdere ontbrekende Europese markten.

## Actueel checkpoint — 14 december 2026, Zuidoost-Europa

Start e4f0d0ce, regressie 49272427938 en dagrun 48850898599 geslaagd.
TEST d23c1abf alleen gelezen, HISTORY_TEST_PASSED en vijf publicaties t/m 11 december.
Werklijst, bronnen en herstelregels in research/admission/2026-12-14/southeast.json.
Gedeeltelijk XBUL, XZAG en XBUD. Geblokkeerd XBSE door HTTP 500 op
https://www.bvb.ro/FinancialInstruments/Markets/Shares en CurrentTrading.
Geen nieuwe toelatingen of archiefimport. Controleer bedrijfsactiviteit,
hoofdnotering, kalender, prijsbasis en commerciële opslag- en overdrachtsrechten.

Sofia 158 profielen, alleen gewone Premium/Standard aandelen op de hoofdmarkt.
56 grafieken in actuele EUR-basis, 6.084 gecontroleerde regels 5 januari–11 december.
Geen aanname over ontbrekende grafiekdagen. Zagreb 89 lijsten 10 augustus–11 december,
2.948 gecontroleerde regels voor 60 ISIN's, 3.127 nulmeldingen, 422 ontbrekende
combinaties. CT en CTLL apart van blokhandel. 18 november HTTP 400, geen
bewijs van sluiting. Boedapest 21 gedateerde vorige slotreferenties zonder
dagvolume. Voorselectie Sofia 40, Zagreb 55, Boedapest 18, Boekarest nul.

304 bronbestanden tijdelijk buiten Git. Bewaar bij herhaling naam en mtime,
gebruik POST met opgegeven velden voor Sofia-profielen. node scripts/research/southeast.mjs MAP
leverde bytegelijke uitvoer. node scripts/research/test-southeast.mjs geslaagd.
Volledige regressie en TEST_PUBLICATION_EVIDENCE via Actions per commit.
Geen uitrol. Vervolg met Ljubljana, Bratislava, Luxemburg, Malta en Cyprus.
Parkeer losse gevallen tot na de brede Europese aansluiting.

## Actueel checkpoint — 14 december 2026, vier Europese markten

Start 73662e25, regressie 49252917034 en dagrun 48850898599 geslaagd.
TEST alleen gelezen d23c1abf HISTORY_TEST_PASSED, vijf publicaties t/m 11 december.
Werklijst en herstelregels in research/admission/2026-12-14/central-{europe,screen}.json.
Vier gedeeltelijke koppelingen, nul toelatingen. Alleen broncontrole buiten de dagketen.

SIX januari–november 2026, 204 ISIN's met 45.451 gecontroleerde CHF-dagregels
op 231 waargenomen datums. 1.640 ontbrekende combinaties zijn geen bewezen
gaten, 24 dubbele en negen prijsproblemen apart. Geen certificaten, gesponsorde
of secundaire segmenten. GPW 3–11 december, 2.583 gecontroleerde regels voor
383 ISIN's, 175 nulmeldingen apart. Geen bewijs voor definitieve nulhandel.
Praag 30 ISIN/segment-overeenkomsten, tickers open. Londen 14 uitzonderingen
vanaf kerst 2026 t/m 2027. Voorselectie XSWX 143, XWAR 347, XPRA 23,
XLON 20. Naamfilters zijn geen bedrijfsbewijs. Primaire notering, activiteit,
kalender, slotdefinitie en commerciële opslag- en overdrachtsrechten open.
Geen koerswaarden gepubliceerd, geen archiefimport of uitrol.

22 URL's en hashes van ongecomprimeerde reacties in central-europe.json.
Ruwe bestanden tijdelijk buiten Git. Voor herhaling bewaar onder file met
oorspronkelijke mtime en gzip waar vermeld. Python met xlrd 2.0.1 via
python scripts/research/central-europe.py MAP gaf bytegelijke uitvoer.
Daarna node scripts/research/central-screen.mjs en gerichte controle
node scripts/research/test-central-screen.mjs geslaagd. Volledige regressie
en TEST_PUBLICATION_EVIDENCE per commit in Actions.
Vervolg met Boedapest, Boekarest, Sofia en Zagreb, hergebruik bestaande
prijsproviders en parkeer losse uitzonderingen tot na de Europese ronde.

## Actueel checkpoint — 14 december 2026, Nasdaq Nordic

Start 52a892b0, regressie 49250778408 en dagrun 48850898599 geslaagd.
TEST d23c1abf alleen gelezen, HISTORY_TEST_PASSED, vijf publicaties t/m 11 december.
Geen uitrol of verandering aan dagelijkse verwerking.

Aanvulling Europese werklijst in research/admission/2026-12-14/nordic-main.json.
XSTO 412/275, XCSE 117/76, XHEL 149/119 en XICE 28/0 (aandelenregels
op de hoofdmarkt / voorlopige overeenkomsten). Alle vier gedeeltelijk.
Van de 470 hebben 48 ook een T7-verwijzing. Geen toelating op grond van
sector of symbool. 249 herstelregels inclusief 13 afwezige inventarisregels.
Bij 27 IJslandse tijdelijke codes alleen symboolovereenkomst. Verifieer na
de brede ronde de oorspronkelijke identiteit en splits aandelenklassen per
uitgever. Voor alle regels bedrijfsactiviteit en hoofdnotering staven.
Commerciële opslag, publicatie en overdraagbaarheid onbevestigd. Nasdaq
lastSalePrice is geen bewezen dagslot. Geen koersimport of archivering.
Aandelenkalender 2026 en 2027 inclusief halve dagen alleen in onderzoek.

De 13 bronnen staan met URL, bestandsnaam, mtime en hash in het bewijs.
Ruwe reacties tijdelijk buiten Git. node scripts/research/nordic-main.mjs MAP
gaf bytegelijk resultaat op dezelfde bestanden. Gerichte tests geslaagd via
node scripts/research/test-nordic-main.mjs. Volledige regressie en bewijs
per commit via Actions. Vervolg met Londen en Zwitserland, daarna Warschau
en Praag. Gebruik beschikbare toegestane historie en parkeer losse gevallen.

## Actueel checkpoint — 14 december 2026, Europese hoofdmarkten

Start 46a70408, regressie 49246020434 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED, vijf markten met
archief en publicatie t/m 11 december. Geen uitrol of wijziging aan de dagketen.

research/admission/2026-12-14/europe-reference.json bevat de werklijst van 31
markten met vijf operationele registers (899 bedrijven), 26 vergelijkingen en
tien aanvullende MIC's als zoekrichting. Geen volledige Europese universumlijst.
Deutsche Börse T7 van 14 december geeft 335 actieve Xetra-overeenkomsten
op ISIN, symbool en valuta, waarvan 324 met onderbouwde bedrijfsactiviteit.
Slechts één exacte primaire MIC. Madrid en Wenen elk 23 exacte verwijzingen.
Geen gelijkstelling van segmenten of handelsplaatsen. De 495 herstelregels
verwijzen naar de bron bovenin en het catalogusbestand per MIC. Pas na de
brede ronde uitzoeken. Commerciële rechten en overdracht blijven open.
Reproductie met de oorspronkelijke CSV buiten Git en de vastgelegde UTC-tijd
via node scripts/research/europe-reference.mjs CSV 2026-12-14T09:01:47Z
was bytegelijk. Bewaar bij nieuwe metingen de eigen ophaaltijd en bronhash.

Voor XETR, XMAD en XWBO elk zeven gesloten sessies vanaf 3 december.
reviewDay controleert offline identiteit, dag, OHLC, volume en nulhandel.
Gerichte tests met synthetische dagregels via node scripts/research/test-europe-reference.mjs
geslaagd. Geen historische toelating op basis van actuele T7-data.
https://mfs.deutsche-boerse.com/DETR-posttrade gaf HTML zonder dagbestand,
https://www.bolsasymercados.es/bme-exchange/docs/boletin/2026/12/11/1_01_0_20261211.PDF
een verhuispagina en https://www.wienerborse.at/en/market-data/shares-others/prime-market/
HTTP 403. Lokale dagbronnen, primaire identiteit en rechten eerst bevestigen.
Geen nieuwe dagkoersen of operationele toelatingen. Controleer regressies en
TEST_PUBLICATION_EVIDENCE bij deze commit in Actions.
Vervolg breed met de gedeelde Nasdaq Nordic-bron voor Stockholm, Kopenhagen,
Helsinki en Reykjavik. T7 geeft voor de eerste drie 35, 28 en 15 aanwijzingen.
Neem direct toegestane historie mee en parkeer losse gevallen.

## Actueel checkpoint — 14 december 2026, breedte Europa

Start 4a1cdb7e, regressie 49234356822 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED, vijf markten t/m 11 december.
Eerst alle haalbare Europese aansluitingen. Neem toegestane beschikbare historie
mee zonder minimum. Parkeer individuele gaten en uitzonderingen tot na deze ronde.

Nasdaq Baltic, sessie 11 december. Tallinn 29 noteringen (24 met handel, 5 nul,
15 onderzoekskandidaten), Riga 13 (11, 2, 6), Vilnius 25 (22, 3, 10).
66 van 67 passen bij de bestaande inventaris. Vergelijking binnen één bron.
Een gerapporteerde nul vormt geen koers. Laatste prijs is geen bewezen officiële
slotkoers. Actuele bedrijfsomschrijving dient alleen als voorselectie.
Geen toelating, archiefimport of publicatie zonder hoofdnotering, bedrijfscontrole,
kalender, prijsbasis en rechten voor opslag, commercieel gebruik en overdracht.

Bewijs in research/admission/2026-12-14/baltic-session.json met 135 URL's,
ophaaltijden en hashes. Ruwe pagina's alleen tijdelijk buiten Git. Bewaar bij
herhaling de daglijst als shares, trading als ISIN en company als c plus ISIN.
node scripts/research/baltic-session.mjs MAP 2026-12-11 gaf bij herhaling
identieke uitvoer met dezelfde bestanden en mtime. Gerichte controle geslaagd
met node scripts/research/test-baltic-session.mjs. Volledige regressie en
publicatiebewijs per commit in Actions controleren. Geen uitrol.
Vervolg met de gezamenlijke dagcontrole voor de kandidaatcatalogi XETR,
XMAD en XWBO en ga bij bronblokkades direct door naar de volgende markt.

## Actueel checkpoint — 14 december 2026, publicatiebewijs Oslo en balans Milaan

Start 0b0b0ef2, regressie 49232278109 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED en vijf markten
gearchiveerd en gepubliceerd t/m 11 december. Alleen transactiebestanden
11 december in de tapemap. IDNTT, de oudere KOG-lijn en negen Atheense
dagvragen blijven open.

[Broncontrole](../research/admission/2026-12-14/issuer-releases.json)
koppelt Euronext-melding 686769 via ISIN en identieke SHA-256 aan het
CTUS-toelatingsdocument. Aantoonbaar beschikbaar op 18 november om
07.30 CET. Drie van 58 eerdere vensters hebben nu publicatiebewijs.
Binnen de [rentetoets](../research/admission/2026-12-14/financing-windows.json)
betreft dit de Fed-vergelijking, die overlap en referentieproblemen behoudt.
Voor zes andere documenten blijft het tijdstip open. OUTLT publiceerde
Q3 op 12 november 07.00 CET, na beide Noorse besluiten. Bankschuld
487.932.000 NOK per 30 september en circa 11 miljoen NOK kredietrente in Q3
zijn daarom uitgesloten van beide eerdere vensters.

Telmes rapporteert per 30 juni 2026 een bankschuld van EUR 2.102.818,
waarvan 1.923.301 kortlopend. Toename 295.686 volgens de balans. De
toelichting geeft voor eind 2025 één euro meer. Afzonderlijke herfinanciering
en publicatietijd onbewezen. Geen modelinvoer of import. Commerciële
herpublicatie en overdracht van bronmateriaal blijven te toetsen.

Herhaal node scripts/research/issuer-releases.mjs MAP met pdftotext en de
bronbestanden per URL en hash. Gebruik de Euronext-nodenummers als naam
en dezelfde nummers met .pdf voor de bijlagen, plus telmes-live.euronext.com,
ir en half.pdf. Bewaar stdout als issuer-releases.json. Herhaal identity-windows,
policy-windows en financing-windows in scripts/research. Gerichte tests
disclosure-timing, financing, reference-identity en european-policy geslaagd.
Volledige regressie en READY per commit in Actions controleren. Vervolg met
de ontbrekende transactiebestanden en zoek bij blokkade gedateerde
prospectusbijlagen voor HEDER en OUTLT in het gereglementeerde nieuwsarchief.

## Actueel checkpoint — 14 december 2026, financiering eerste beursjaar

Start 7c059666, regressie 49230104352 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED en vijf markten
gearchiveerd en gepubliceerd t/m 11 december. Alleen tapes van 11 december
beschikbaar. IDNTT, de oudere KOG-lijn en negen Atheense dagvragen blijven open.

[Financieringsbewijs](../research/admission/2026-12-14/financing-evidence.json)
op basis van zeven via hashes gecontroleerde toelatingsdocumenten.
Milaan heeft drie Euribor-verwijzingen. TLM vereist controle op aflossing
en tegenstrijdige vaste en variabele voorwaarden. ALMS noemt voor één
faciliteit driemaands Euribor plus 195 basispunten. OMG meldt circa 70%
variabele schuld eind 2025. Oslo heeft twee NIBOR-verwijzingen (OUTLT en
HEDER), SOFR bij CTUS (61% variabel) en een renteloze leningpositie bij
VLCC op 9 maart. Geen actuele saldi of afdekking verondersteld.

[Rentetoets](../research/admission/2026-12-14/financing-windows.json)
behoudt de geografische analyse en toetst daarnaast het rentekanaal.
Veertien vergelijkingen. VLCC valt af, CTUS krijgt de Fed-publicatie
van 9 december met overlappende CPI. Voor HEDER valt geen volgend
Norges Bank-besluit binnen de reeks. Twee vergelijkingen voldoen aan de
referentietoets, waarvan één TLM met onzekere voorwaarden. Geen exacte
publicatietijden van de documenten bewezen. Beleidsbesluiten zijn geen
gemeten benchmarkbeweging. Geen modelinvoer, import of commerciële vrijgave.
Rechten op hergebruik en overdracht van documenten afzonderlijk toetsen.

Herhaal node scripts/research/financing-evidence.mjs MAP met pdftotext en
originele SYMBOL.pdf per URL. Bewaar stdout als financing-evidence.json.
Daarna node scripts/research/financing-windows.mjs. Gerichte tests
test-financing en test-european-policy geslaagd. Volledige regressies
en READY per commit in Actions controleren. Vervolg met gedateerde
transactiebestanden en de negen Atheense dagvragen. Zoek bij blokkade
officiële publicatietijden en herfinancieringsbewijs voor TLM.

## Actueel checkpoint — 14 december 2026, Europese rentebesluiten

Start 1d296b22, regressie 49228748010 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED en vijf markten
gearchiveerd en gepubliceerd t/m 11 december. Alleen tapes van 11 december
aangetroffen. Eerdere IDNTT-, KOG- en dagbronvragen blijven open.

[Rentearchief](../research/admission/2026-12-14/european-policy.json)
met zeven ECB- en zeven Norges Bank-besluiten in 2026 inclusief vier
verhogingen. Rentes in basispunten. Norges Bank publiceert om 10 uur
plaatselijke tijd. Voor de ECB is 14.15 CET uit de officiële planning
conservatief als 13.15 UTC verwerkt, ook in de zomer. Geen bevestigde
minuut van feitelijke vrijgave. Revisietijden onbekend. Ophaaltijd apart.

[Vergelijkingen](../research/admission/2026-12-14/policy-windows.json)
voor zeven jonge noteringen Milaan en Oslo en drie in Athene. Alleen
na toelating, publicatiedag uitgesloten. Van 14 vensters Milaan en Oslo
hebben zes bruikbare indicaties bij bedrijf en sectorgenoot aan beide kanten.
Twee voldoen ook aan de bredere toets op referenties, identiteit en overlap.
Geen van vier secundaire vensters Athene is volledig. Vier extra koppelingen
met bestaande dagvragen voor LANAC en VRLS, nu negen in totaal.
Overlappingen uitsluitend binnen de opgenomen publicaties. Financieringskosten
zijn een hypothese. Geen causaal bewijs, koersimport of modelinvoer.
Herpublicatie, commercieel gebruik en overdracht blijven te toetsen.

Herhaal node scripts/research/european-policy.mjs MAP met HTML per URL
(laatste padsegment, ECB-planning als index), controleer hashes en bewaar
stdout als european-policy.json. Draai daarna policy-windows.mjs en
athens-day-checks.mjs in scripts/research. Gerichte tests european-policy,
athens-day-checks en annual-exceptions geslaagd. Volledige regressie en
READY per commit controleren. Vervolg met gedateerde transactiebestanden
en de negen Atheense dagvragen. Bij blokkade toets de rentehypothese aan
de oorspronkelijke schuld- en rentegegevens uit de plaatsingsdocumenten.

## Actueel checkpoint — 14 december 2026, correctie Athene en gecombineerde sessietoets

Start 51e3290d, regressie 49220105349 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED en vijf markten
gearchiveerd en gepubliceerd t/m 11 december.

Correctie op het vorige checkpoint. De sectorcontrole gebruikte alleen de
eerstvolgende sessie. De [herberekening](../research/admission/2026-12-14/athens-reference-dates.json)
toetst beide kanten. Acht van dertien vensters zijn secundair consistent.
LANAC heeft onbevestigd nulvolume op 16 november en ook vóór publicaties
op 3, 8 en 9 december (handelsdatums). Op 11 december betreft de afwijking
VRLS zelf, met slot buiten de bandbreedte. EIS is daar consistent.
[Dagcontroles](../research/admission/2026-12-14/athens-day-checks.json)
onderscheiden 33 onbevestigde nulvolumes en 14 afwijkende slotwaarden.
Vijf raken deze vensters. Geen officiële dagbestanden aangeleverd.
Draai node scripts/research/athens-day-checks.mjs met optioneel een lokale
map met toegestane YYYY-MM-DD-XATH.txt en YYYY-MM-DD-ENAX.txt. Alleen
diagnostiek, controleer herkomst en rechten apart vóór gebruik.

[Sessietoets](../research/admission/2026-12-14/reference-session-audit.json)
voor 17 referenties en probleemgevallen. Milaan 2733/2970 en Oslo 3907/5390
zonder geregistreerde uitzondering op identiteit, koers of meldingen.
1720 sessies met aandachtspunten, waarvan 40 met meerdere redenen.
Ook bevestigde dagen zonder handel blijven apart. Geen marktdekkingscijfer.
Geen nieuwe tapes (alleen 11 december), import, modelinvoer of vrijgave.
Commercieel gebruik en overdracht blijven open.

Herhaal node scripts/research/athens-reference-dates.mjs FIRDSMAP en
node scripts/research/reference-session-audit.mjs. Gerichte tests
test-athens-day-checks en test-price-basis geslaagd. Volledige regressies
en READY per commit in Actions controleren. Vervolg met gedateerde EXGM-
en KOG-bronnen en de vijf genoemde sessies via toegestane dagbestanden.

## Actueel checkpoint — 14 december 2026, prijsbasis en Athene

Start 7aa21cc5, regressie 49216715000 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED en vijf markten
gearchiveerd en gepubliceerd t/m 11 december.

[Prijsbasis](../research/admission/2026-12-14/price-basis-review.json)
vergelijkt adjusted=N en Y van Euronext Live van januari 2025 t/m 11 december
2026. Per lijn 498 bronregels inclusief gesloten dagen. KOG verschilt op 333
regels. De verhouding van de slotwaarden verandert op 3 juni 2025 conform
de splitsing 1 op 5 en op de aangekondigde ex-dagen voor dividend en
afsplitsing van Kongsberg Maritime (14 en 23 april 2026). Tijdzone van
de publicatietijden niet bevestigd. Geen bewijs voor het samenvoegen
van de 103 oudere sessies, geen koersaanpassing. IDNTT is in beide varianten
gelijk. De ontbrekende openingen en 95 oudere EXGM-registratiedagen blijven
open. Alleen de transactiebestanden van 11 december beschikbaar.

[Athene](../research/admission/2026-12-14/athens-reference-dates.json)
toetst drie nieuwe lijnen, acht sectorgenoten en twaalf marktreferenties
aan FIRDS. Alle 13 vensters binnen de gecontroleerde registratiegrenzen,
11 met consistente secundaire indicaties. Uitzonderingen bij LANAC en EIS.
Zeven vensters met latere FIRDS-publicatie, alle dossiers later opgehaald.
Geen bewijs van hoofdnotering, eerste uitvoering of destijds gearchiveerde
marktdata. Geen modelinvoer of import. Commerciële rechten en overdracht open.

Herhaal node scripts/research/price-basis-review.mjs MAP_Y MAP_N met de
aankondigingen plan en dividend en Y-bestanden ISIN-MIC in MAP_Y, N per
symbool in MAP_N. Daarna node scripts/research/athens-reference-dates.mjs
FIRDSMAP met de originele antwoorden per ISIN. URL en hashes in de rapporten.
node scripts/research/test-price-basis.mjs geslaagd. Controleer volledige
regressies en READY per commit in Actions. Vervolg met gedateerd EXGM-bewijs,
de historische KOG-lijn en onafhankelijke dagbestanden voor de LANAC- en
EIS-vensters in Athene.

## Actueel checkpoint — 14 december 2026, Kongsberg en registratieversies Milaan

Start 655d76c3, regressie 49203092903 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED en vijf markten
gearchiveerd en gepubliceerd t/m 11 december.

[Oslo](../research/admission/2026-12-14/kongsberg-split.json) koppelt
de notulen van 7 mei 2025 en artikel 4 van de statuten aan het eerdere
FIRDS-bewijs. Eén oud aandeel Kongsberg van NOK 1,25 werd vijf aandelen
van NOK 0,25. Registratie oude ISIN t/m 2 juni, nieuwe vanaf 3 juni,
aandeelhoudersregistratie 4 juni. De notulen bewijzen de verhouding.
De prijsbasis voor de 103 oudere sessies onder de nieuwe ISIN blijft open.
Geen samenvoeging, correctiefactor of import. Publicatietijd onbekend.

[Milaan](../research/admission/2026-12-14/milan-versions.json) verbindt
Prysmian-record 1140285545 t/m 15 september 2026 met 1748355616 vanaf
16 september. 432 van 527 open sessies retrospectief gedekt. Voor IDNTT
ontbreekt een eerdere EXGM-versie voor 95 sessies. Acht vensters verliezen
de PRY-beperking, geen extra volledig venster. Zeven van 58 blijven volledig
volgens de eerdere retrospectieve criteria. Geen destijds beschikbare
ESMA-versie aangetoond, geen modelinvoer. Commerciële rechten op gebruik
en overdracht van documenten en gegevens nog te bevestigen.

Herhaal node scripts/research/kongsberg-split.mjs PDFMAP met pdftotext
en node scripts/research/milan-versions.mjs FIRDSMAP met de originele
antwoorden per ISIN. URL, opnametijd en SHA-256 in de rapporten.
node scripts/research/test-listing-versions.mjs geslaagd. Volledige
regressies en READY per commit in Actions controleren. Vervolg met bewijs
van de ongecorrigeerde prijsbasis voor KOG en gedateerde EXGM-registers
voor IDNTT. Alleen tapes van 11 december beschikbaar. Bij blokkade
prioriteit voor voorgangers en hoofdnoteringen Athene.

## Actueel checkpoint — 14 december 2026, referentie-identiteit en Kongsberg

Start 044f80b5, regressie 49189535809 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED en alle vijf markten
gearchiveerd en gepubliceerd t/m 11 december.

[ESMA FIRDS](../research/admission/2026-12-14/reference-identity.json)
voor 17 noteringen in Milaan en Oslo. 14 voldoen aan de bestaande strikte
FIRDS-toets. Dit bewijst geen historische hoofdnotering of eerste transactie.
Van 8.360 sessies liggen 103 KOG-regels vóór de start van NO0013536151
op 3 juni 2025. Dezelfde LEI op XOSL met NO0003043309 eindigt op 2 juni.
De oude Euronext Live-historie gaf geen parseerbare regels voor januari
t/m 2 juni 2025. Geen omrekening of samenvoeging. Nog 1.367 sessies
in beoordeling bij KOG en ELK (aanvraagvlag No), ELK en NHY (afwijkende CFI).
Voor 95 IDNTT- en 432 PRY-sessies is een eerdere recordversie nodig.
Deze indeling betreft identiteit en staat los van koerskwaliteit.

[Venstercontrole](../research/admission/2026-12-14/identity-windows.json)
voor zeven jonge bedrijven. Van 58 vensters hebben 14 volledige gegevens
volgens de eerdere toets en blijven zeven retrospectief over na identiteitstoets.
De gebruikte ESMA-publicaties dateren van na de gebeurtenissen. Exacte
publicatietijden van de plaatsingsstukken ontbreken. Geen modelinvoer,
koersimport of commerciële vrijgave. Hergebruik en overdracht blijven open.

Reproduceer met node scripts/research/reference-identity.mjs MAP met de
originele JSON per ISIN en KOG voor de LEI-query. URL, tijd en hash per bron
in het rapport. Bewaar stdout als reference-identity.json en draai daarna
node scripts/research/identity-windows.mjs voor het tweede bestand.
node scripts/research/test-reference-identity.mjs geslaagd. Controleer regressies
en READY voor de exacte commit in Actions. Vervolg met het officiële KOG-besluit
en eerdere PRY/IDNTT-versies. Voor de eerdere koersgaten zijn alleen tapes
van 11 december aangetroffen. Zoek gedateerd novemberbewijs voor IDNTT
en vervolg bij bronblokkade de voorgangers in Athene.

## Actueel checkpoint — 14 december 2026, historische dekking en referenties

Start 24d5b222, regressie 49176245488 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED. Alle vijf registers
gearchiveerd en gepubliceerd t/m 11 december.

[Historie](../research/admission/2026-12-14/two-year-review.json) voor zes
Milanese en elf Oslo-noteringen uit de eerdere probleem- en referentieselectie.
Euronext Live leverde 4.262 kalendergeldige sessies in 2025, waarvan 4.175
positieve waarnemingen binnen de bandbreedte. Alle 4.098 sessies van 2026
t/m 11 december komen op zeven velden overeen met de vorige opname van dezelfde
bron. De catalogus bevestigt de huidige identiteit, geen doorlopende historische
hoofdnotering. Geen koersimport. IDNTT op 3 december is met het gedateerde
dagbewijs bevestigd zonder handel. Nog 87 nulregels in 2025 en 85 in 2026
zonder afdoende bewijs. De ontbrekende openingen van 9 april en 10 december,
de 13 volumetoetsen en late meldingen blijven open. Alleen originele
transactiebestanden van 11 december aangetroffen in de beschikbare tapemap.

[Referenties](../research/admission/2026-12-14/reference-coverage.json)
voor zeven jonge noteringen en 13 bestaande BLS/Fed-publicaties. Van 405
extra vergelijkingen binnen dezelfde markt zijn er 332 aan beide kanten
beschikbaar. 73 uitsluitingen met dagstatus. Van de 58 vensters voldoen
14 aan volledige beschikbaarheid inclusief sectorreferentie zonder overlappende
publicatie. Dit is een achteraf geselecteerde steekproef, geen marktindex,
rendementsmeting of modelinvoer. Commercieel gebruik en overdracht blijven open.

Reproduceer met node scripts/research/two-year-review.mjs TWEEJAARMAP JAARMAP
(originele antwoorden per symbool, post en bron-URL in rapport, controleer hashes).
Bewaar stdout als two-year-review.json en draai node scripts/research/reference-coverage.mjs
voor het tweede bestand. node scripts/research/test-two-year-review.mjs geslaagd.
Controleer gezamenlijke regressies en READY op de exacte commit in Actions.
Vervolg met gedateerd IDNTT-bewijs voor november en de originele transacties
in Milaan en Oslo. Bij bronblokkade toets de historische identiteit van de
referenties op wijzigingen van ISIN en handelsplaats en vervolg Athene.

## Actueel checkpoint — 13 december 2026, jaarcontrole en sectorvergelijkingen

Start dc440a83, regressie 49164144623 en dagrun 48850898599 geslaagd.
TEST alleen gelezen op d23c1abf, HISTORY_TEST_PASSED voor vijf markten t/m 11 december.
[Jaartoets](../research/admission/2026-12-13/annual-exceptions.json) met
4.098 sessies op 17 noteringen in Milaan en Oslo vanaf januari t/m 11 december.
77 overlappende regels van elf noteringen gelijk op zeven velden.
IDNTT mist bij positief volume op 9 april én 10 december open, hoog, laag
en laatste transactieprijs. De 86 nulregels vereisen afzonderlijk bewijs.
Gesloten kalenderdagen buiten de telling. Geen aanvulling uit VWAP of referentieprijzen.
Euronext Live is dezelfde bron voor beide perioden. Bewaar bij herhaling
de originele antwoorden buiten Git en controleer de hashes, want revisies zijn mogelijk.

[Sectorvensters](../research/admission/2026-12-13/peer-windows.json) koppelt
zeven jonge noteringen aan sectorreferenties rond 13 bestaande BLS/Fed-publicaties.
44 van 58 vensters hebben aan beide kanten voor beide noteringen positieve
waarnemingen binnen de bandbreedte, 21 zonder andere opgenomen publicatie.
Publicatiedag uitgesloten. Dit is retrospectieve beschikbaarheid, geen bewijs
van causaliteit of destijds beschikbare koersen. Geen modelinvoer of import.
Commercieel hergebruik en overdracht van brondata blijven onbevestigd.

Herhaal met node scripts/research/annual-exceptions.mjs JAARMAP WEEKMAP
(jaarmap per symbool, extra quotes met suffix .q, weekmap ISIN-MIC gevolgd
door endpointnaam), daarna node scripts/research/peer-windows.mjs.
Bewaar stdout in de gekoppelde bestanden. node scripts/research/test-annual-exceptions.mjs
geslaagd. Volledige regressie en publicatiebewijs per commit in Actions controleren.
Vervolg met toegestane originele transacties voor Milaan 9 april en 10 december
en Oslo 3, 4, 9 en 10 december. Alleen 11 december beschikbaar in de huidige
tape-map. Houd de 13 volumetoetsen en late meldingen open. Bij blokkade
de overige Europese sectorreferenties op kalender en bronbewijs toetsen.

## Actueel checkpoint — 13 december 2026, uitstroom en dubbele meldingen

Correctie op het vorige zevendaagse [overzicht](../research/admission/2026-12-13/session-ledger.json).
De eerder gedocumenteerde TFIN-schorsing op 7–8 december en schrapping
vanaf 9 december ontbraken in de telling. De bestaande reviewTreviExit
controleert nu de drie oude referenties en twee onterechte herstelverzoeken.
De ruwe telling blijft bewaard. Onderzoek 3–11 december na correctie
geeft Milaan 2.507 van 2.508 toepasselijke paren, Oslo 1.700 van 1.700.
Alleen IDNTT op 10 december mist een opening. Dertien volumetoetsen
blijven open. De drie Milanese marktvensters sluiten TFIN uit. De 16 van
21 vergelijkingen met voldoende handel veranderen niet.

De [Oslo-controle](../research/admission/2026-12-13/notice-replay.json)
groepeert elf meldingen voor zes noteringsdagen op uitvoeringsdatum en
publicatiedatum. GitHub-runs 47178496564, 47400993719, 48377579140 en
48620453007 vermelden kandidaatbeoordelingen. Download tweemaal HTTP 403.
De workflow bewaart daar uitsluitend de beoordeling. De vier oorspronkelijke
CSV-bestanden in ZIP ontbreken. Geen uitspraak over werkelijk dubbele
transacties of hersteld volume. Geen koersimport, uitrol of wijziging van
dagarchieven. Commerciële en overdrachtsrechten blijven open.

Gerichte tests test-session-ledger.mjs en test-notice-replay.mjs geslaagd,
inclusief synthetische dubbele en conflicterende transactienummers. Herhaal
scripts/research/notice-replay.mjs met de bronmap DATUM/XOSL/trade.zip
voor 3, 4, 9 en 10 december en als tweede argument de bronmap van
euronext-session-review. Zoek daarnaast het IDNTT-transactiebestand
van 10 december en controleer de openingsdefinitie. Startcontrole dagrun
48850898599 en regressie 49151837209 geslaagd. TEST
d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2 HISTORY_TEST_PASSED met vijf
markten t/m 11 december. Zie Actions voor de regressie bij deze commit.

## Actueel checkpoint — 13 december 2026, latere meldingen en marktvergelijkingen

Het [dagoverzicht](../research/admission/2026-12-13/session-ledger.json)
verbindt 14 gecontroleerde dagarchieven van 3–11 december met de
noteringsgrenzen en bronhashes. Milaan 2.510 van 2.513 toepasselijke
openings- en slotparen, inclusief 416 referentieparen. Oslo 1.700 van
1.700, inclusief 75 referentieparen. Dertien volumes blijven onbevestigd.
Elf latere transactiemeldingen in Oslo raken zes noteringsdagen op 3 en
9 december. De uitvoeringsdag krijgt een aparte waarschuwing naast de
bestaande volumetoets op de publicatiedag. Geen volume of prijs gewijzigd.

De [marktvensters](../research/admission/2026-12-13/market-windows.json)
gebruiken de open sessies direct vóór en na de lokale publicatiedag van
de Amerikaanse arbeidsmarktcijfers, het Fed-besluit en CPI. Zestien van
21 bedrijfsvergelijkingen hebben aan beide kanten handel zonder open
waarschuwing volgens deze dagrapporten. OMG heeft drie vensters met
minstens één dag zonder handel, OUTLT twee met onbevestigd volume bij KID.
Overlappende publicaties blijven zichtbaar. Retrospectieve controle tot
11 december, geen effectmeting of modelinvoer. Geen rechten op commerciële
publicatie of overdracht afgeleid. Geen koersimport of uitrol.

Herhaal scripts/research/session-ledger.mjs en market-windows.mjs vanuit
de repository. test-session-ledger.mjs geslaagd inclusief dubbele meldingen,
onjuiste MIC en tijdgrenzen. De GitHub-runs 44431402815 en 46719599719
leverden geen kandidaatbestanden voor VLCC op 19 november of OMG op
1 december. Voor OMG ontbreekt ook 30 november. Zoek eerst de oorspronkelijke
Oslo-bestanden van 3 en 4 december voor YAR, SALM en GJF en controleer
de transactienummers over beide dagen zonder dubbel te tellen.
Startcontrole dagrun 48850898599 en regressie 49138280474 geslaagd.
TEST d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2 HISTORY_TEST_PASSED met
vijf markten t/m 11 december. Zie Actions bij deze commit.

## Actueel checkpoint — 13 december 2026, toelatingsdocumenten en novemberbewijs

De [documentcontrole](../research/admission/2026-12-13/placement-documents.json)
vond in alle zeven Euronext-documenten voor Milaan en Oslo het verwachte
ISIN. Zes vermelden de geplande handelsstart, voor ALMS blijven Euronext
en FIRDS de datumbronnen. Paginanummers verwijzen naar de fysieke PDF.
Per hypothese is een relevante passage gelokaliseerd. Bij OMG bevestigt
die uitsluitend de activiteit. Geen bewezen effect, eerste transactie of
exact publicatietijdstip. Brondocumenten blijven buiten Git. Commercieel
hergebruik en overdracht van bronmateriaal en koersen blijven open.

De [historische aansluiting](../research/admission/2026-12-13/placement-history.json)
combineert de negen eerder bevestigde dagen zonder handel met de opnieuw
gecontroleerde Euronext-bron van OMG voor 24–27 november en twee bewaarde
vergelijkingen van TLM voor 27 november. TLM op 2 december telt eenmaal.
Van 422 sessies hebben 267 positief volume, 14 bevestigd geen handel en
141 onbevestigd nulvolume (TLM 119, OMG 22). Het Milanese dagrapport
van 1 december bevat geen afzonderlijke lijst van de 52 dagen zonder handel
per notering. Zoek voor OMG op 30 november en 1 december de gedateerde
quote met bronhash en voor VLCC op 19 november het originele MERK-bestand.
De TLM-slotregel blijft open. Geen koersimport of uitrol.

Herhaal scripts/research/placement-documents.mjs met Poppler en een map
met SYMBOL.pdf per bron-URL met originele mtime. Bytegelijk herhaald.
placement-history.mjs en test-placement-history.mjs gebruiken het archief
van de repository. Gerichte tests geslaagd na expliciet vastleggen van de
ontbrekende reviewhash als null bij rechtstreeks herlezen bronmateriaal.
Startcontrole dagrun 48850898599 en regressie 49125698683 geslaagd.
TEST d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2 HISTORY_TEST_PASSED
met vijf markten t/m 11 december. Zie Actions bij deze commit.

## Actueel checkpoint — 13 december 2026, toelatingen en dagen zonder handel

Het [plaatsingsregister](../research/admission/2026-12-13/placement-register.json)
koppelt zeven officiële Euronext IPO-pagina's op symbool, ISIN, LEI, markt
en startdatum aan het bedrijfsregister en ESMA. TLM, ALMS, OMG, CTUS en
VLCC waren private plaatsingen. OUTLT en HEDER waren openbare aanbiedingen.
ICB-sector, documentdatum en oorspronkelijke documentlink zijn vastgelegd.
De publicatietijd en de eerste uitvoering blijven open. De gelinkte
documenten zijn niet inhoudelijk geverifieerd.

De [dagbewijzen](../research/admission/2026-12-13/placement-sessions.json)
bevestigen op basis van de bewaarde dagcontroles twee sessies zonder handel
voor TLM en zeven voor OMG in de periode 2–10 december. De eerdere 155
nulmeldingen splitsen nu in negen bevestigde en 146 onbevestigde dagen
(TLM 120 en OMG 26). ALMS behoudt 120 positieve rijen. De negen bevestigingen
berusten op het register, de eerdere laatste handelsdatum en de opgeslagen
bronhashes. Geen nieuwe verwerking van historische transactiebestanden.

De [vergelijkingen](../research/admission/2026-12-13/placement-context.json)
leggen zeven retrospectieve hypothesen vast. Voor Amerikaanse arbeidscijfers,
het Fed-besluit en CPI in december zijn de volgende lokale sessies gekoppeld
aan sectorreferenties en marktaantallen. Handel is afgeleid door uitsluiting
uit de gecontroleerde daglijsten. Geen rendementsmeting of bewezen causaliteit.
Commercieel gebruik en overdraagbaarheid van de brondata blijven open.

Herhaal placement-register.mjs met de HTML-map (slug-live.euronext.com,
originele mtime), daarna placement-sessions.mjs en placement-context.mjs
vanuit de repository onder scripts/research. Alle drie bytegelijk of inhoudelijk
gereproduceerd, test-placement-register.mjs geslaagd. Zoek het dagbewijs
voor OMG op 1 december, eerdere TLM-dagen en VLCC op 19 november. Toets
de toelatingsdocumenten en de slotregel voor TLM. Geen import of uitrol.
Startcontrole dagrun 48850898599 en regressie 49113635222 geslaagd.
TEST d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2 HISTORY_TEST_PASSED
met vijf markten t/m 11 december. Zie Actions bij deze commit.

## Actueel checkpoint — 13 december 2026, slotprijzen en eerste segmentjaar

[Slotcontrole](../research/admission/2026-12-13/closing-evidence.json)
voor de zeven gelijke tijdstempels op 11 december. Zes EXGM en één MERK.
Bij alle zeven bevestigt de Euronext-quote zowel de laatste prijs als de
slotwaarde uit de historische tabel. Het totale volume en de uitersten
kloppen met de transacties. De laatste prijs behoort tot de kandidaten.
De uitvoeringsvolgorde blijft onbekend. Bij OMG zijn slot en laatste prijs
gelijk. TLM heeft een apart slot dat ook afwijkt van het berekende
intervalgemiddelde. Geen gewone boektransactie gevonden in het onderzochte
Milanese slotveilingvenster. De officiële berekeningsregel blijft open.

[Segmentjaar](../research/admission/2026-12-13/segment-year.json)
koppelt de zeven registers aan ESMA FIRDS op ISIN, MIC en LEI. Voor TLM
vanaf 18 december 2025, ALMS vanaf 29 juni 2026 en OMG vanaf 30 september
2026 zijn respectievelijk 249, 120 en 53 open dagen aanwezig t/m 11 december.
Daarvan 127, 120 en 20 met positieve consistente handel volgens de tabel.
122 en 33 nulvolumes bij TLM en OMG vereisen gedateerd bewijs. Twee gesloten
dagen bij TLM apart. Van 35 vensters rond bestaande publicaties hebben 23
positieve rijen aan beide kanten. Geen bewezen beursdebuut of hoofdaandeel,
geen modelinvoer, koersimport of uitrol. Commerciële en overdrachtsrechten
voor marktdata zijn onbevestigd.

Herhaal scripts/research/closing-evidence.mjs met de bronmap en ZIP-map
van delayed-tape-replay. Bewaar in de bronmap ISIN-MIC gevolgd door
getDetailedQuote of getHistoricalPricePopup, FIRDS per ISIN en lange
historie als ISIN-full met originele mtime. Geef segment-year.mjs alleen
de bronmap. Segmentrapport bytegelijk herhaald en test-closing-evidence.mjs
geslaagd. Zoek de oorspronkelijke EXGM-toelatingsberichten van TLM en ALMS
en de TLM-slotregel. MERK-transacties van 19 november voor VLCC ontbreken
nog, evenals zeven eerdere dagbestanden. Startcontrole dagrun 48850898599
en regressie 49102405163 geslaagd. TEST d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2
HISTORY_TEST_PASSED met vijf markten t/m 11 december. Zie Actions bij deze commit.

This document has been drafted using material downloaded from ESMA’s website.
ESMA does not endorse this publication and in no way is liable for copyright
or other intellectual property rights infringements nor for any damages caused
to third parties through this publication.

## Actueel checkpoint — 13 december 2026, orderboek en getalprecisie

[Orderboekcontrole](../research/admission/2026-12-13/book-evidence.json)
herhaalt de bestaande controles op beide transactiebestanden van 11 december,
catalogi en dagrapporten. Van 532 verhandelde noteringen vallen 426 uitsluitend
in de boekcategorie, 99 hebben gemengde volumes en zeven meerdere mogelijke
laatste prijzen. Voor 15 van 16 onderzochte noteringen komen eerste, hoogste,
laagste en laatste gewone boekprijs en totaalvolume overeen met de dagtabel.
OMG blijft in beoordeling. De laatste boekprijs bepaalt geen officiële slotkoers.

Correctie op de vorige hervattingsstap. CTUS staat op MERK. De boekhoogte
bevestigt de Euronext-hoogte. De tweede bron is verenigbaar met weergave op
twee decimalen. Deze dag grenst aan de Amerikaanse CPI-publicatie over november.
De [precisiecontrole](../research/admission/2026-12-13/precision-review.json)
herleidt alle 48 afwijkingen. Acht fractionele volumes verschillen één en
drie twee representatiestappen in IEEE-754 van het gehele beursvolume.
Geen afronding of automatische acceptatie. VLCC op 19 november heeft een
werkelijk verschil tussen twee gehele volumes. IDNTT blijft onvolledig
op 10 december. Voor 34 dubbele nulmeldingen blijft dagbewijs nodig.

Herhaal scripts/research/book-evidence.mjs met de ZIP-map van delayed-tape-replay
en de bronmap van euronext-session-review. Geef precision-review.mjs dezelfde
drie bronmappen als secondary-reconciliation. test-book-evidence.mjs geslaagd.
Geen publicatie van ruwe prijzen, commerciële of overdrachtsrechten blijven
open. Geen import of uitrol. Zoek het MERK-transactiebestand van 19 november
voor VLCC en controleer daarna de laatste prijskandidaten van OMG tegen
de officiële veilingdefinitie. De zeven eerdere trade.zip-bestanden ontbreken.
Startcontrole dagrun 48850898599 en regressie 49090863993 geslaagd. TEST
d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2 HISTORY_TEST_PASSED, vijf
markten t/m 11 december. Zie Actions bij deze commit voor de regressie.

## Actueel checkpoint — 13 december 2026, tweede bron Milaan en Oslo

[Bronvergelijking](../research/admission/2026-12-13/secondary-reconciliation.json)
op ISIN, symbool, valuta en kalender met Stock Analysis. Bij 392 van 440
vergelijkingen zijn open, hoog, laag, slot en positief geheel volume gelijk.
De 48 uitzonderingen omvatten 34 dubbele nulmeldingen (OMG 33, ITD 31
augustus), 11 onbevestigde volumes, VLCC afwijkend volume 19 november,
CTUS afwijkend hoog 11 december en IDNTT onvolledig 10 december.
De 236 sessies van CAPT en ITD vanaf 11 juni blijven zonder bewijs van
handelsplaats. In Athene zijn 173 dagstatussen bij dezelfde leverancier
herhaald, inclusief de afwijking VRLS. Geen onafhankelijke bevestiging.

[Gevolgen voor onderzoek](../research/admission/2026-12-13/secondary-impact.json)
koppelt alle 14 verzoeken aan zeven nog ontbrekende originele transactiebestanden.
Ook voor de 13 overeenkomende volumeverzoeken blijft de oorspronkelijke CSV
vereist. Van 32 inflatievensters hebben 13 twee overeenkomende dagen en
vier daarvan geen overlap met andere geregistreerde publicaties. Geen
uitspraken over causaliteit. Geen bewezen onafhankelijke bronketen, gelijke
prijsbasis, commerciële licentie of overdrachtsrechten. Geen import of uitrol.

Herhaal scripts/research/secondary-reconciliation.mjs met drie bronmappen
(SYMBOL-company en SYMBOL-history met originele mtime, de oorspronkelijke
euronext-session-review bestanden en de transfer-coverage bestanden).
Nieuwe Euronext-downloads weken bytegewijs af. De oorspronkelijke bestanden
zijn op SHA-256 getoetst. Bytegelijke reproductie en test-secondary-reconciliation.mjs
geslaagd. Draai secondary-impact.mjs vanuit de repository.
Vervolg met de officiële XOSL-daghoogte CTUS en MERK-volume VLCC en
gedateerd EXGM-bewijs voor OMG en ITD. Houd nulmeldingen onbevestigd.
Startcontrole dagrun 48850898599 en regressie 49080420566 geslaagd.
TEST d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2 HISTORY_TEST_PASSED,
alle vijf archieven en publicaties t/m 11 december. Zie Actions bij deze commit.

## Actueel checkpoint — 13 december 2026, inflatie bij jonge noteringen

Het [BLS-archief](../data/research/inflation-vintages-2026.json) voegt vier
publicaties over juli en augustus toe. Twee bestaande PPI-bronnen zijn
opnieuw opgehaald met dezelfde SHA-256. Tabel 1, Final demand, bevat zes
herzieningen voor juli t/m september. Gebruik per peiltijd alleen de toen
vrijgegeven versie. Herhaal scripts/research/inflation-vintages.mjs met
de zes bronbestanden per URL-bestandsnaam zonder .htm in één bronmap.
Bytegelijke reproductie en test-inflation-context.mjs geslaagd.

De [reconstructie](../research/admission/2026-12-13/inflation-context.json)
via scripts/research/inflation-context.mjs scheidt de stand vóór de eerste
lokale sessie van latere publicaties. Oslo 12 van 12 vensters met beide
waarnemingen, Milaan 2 van 5, Athene 14 van 15 alleen secundaire indicaties.
Bij 22 van 32 vensters overlapt een ander geregistreerd bericht. Geen
causaliteit of modelinvoer. De Griekse vergelijkingen gebruiken de bestaande
acht referentienoteringen. Commercieel hergebruik en overdracht van
bronmateriaal blijven te toetsen, in het bijzonder de secundaire koersbron.

Hervat met een officiële EXGM-transactielijst voor ITD op 31 augustus.
Geen dagbestand in de werkruimte, ook de zeven eerdere trade.zip-bestanden
ontbreken. Controleer onafhankelijk OMG op 9, 12 en 16 november en VRLS
op 11 december (slot buiten koersbereik). Geen koersimport of uitrol.
Startbewijs dagrun 48850898599 en regressie 49070879334 geslaagd.
TEST d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2 HISTORY_TEST_PASSED
met vijf markten t/m 11 december. Zie Actions voor de regressie bij deze commit.

## Actueel checkpoint — 13 december 2026, marktverhuizingen Oslo en Milaan

Het [FIRDS-register](../research/admission/2026-12-13/transfer-register.json)
bevestigt retrospectief CAPT MERK t/m 24 november en XOSL vanaf 25 november,
ITD EXGM t/m 20 november en MTAA vanaf 23 november. Geen nieuwe beursdebuten.
Voor ITD begint het geldigheidsbewijs van de gebruikte oude regel op 20 mei
2025, later dan de opgegeven handelsstart in 2021.

De [dagvergelijking](../research/admission/2026-12-13/transfer-coverage.json)
vanaf 17 maart voor CAPT en 1 januari voor ITD vindt 175 en 228 open
sessies zonder ontbrekende rijen. CAPT heeft drie extra referenties op
sluitingsdagen. ITD heeft 227 consistente positieve rijen en op 31 augustus
onbevestigd nulvolume. Alle 406 geparseerde rijen zijn gelijk onder oude
en nieuwe MIC. Zoek onafhankelijk marktgebonden transactiebewijs voor
beide reeksen, eerst EXGM op 31 augustus. Ook de zeven eerdere bestanden
ontbreken. Geen import, modelinvoer of toestemming voor commerciële
publicatie of overdracht. Zes bestaande officiële publicaties per reeks
zijn gekoppeld aan de eerstvolgende sessie na de lokale publicatiedag.
Dit zijn onderzoeksvensters zonder uitspraak over een koerseffect.

Herhaal scripts/research/transfer-register.mjs met FIRDS-bestanden per ISIN
en transfer-coverage.mjs met Euronext-bestanden per ISIN-MIC met originele
wijzigingstijden. POST startdate en enddate volgen start en end per reeks.
Beide rapporten bytegelijk herhaald en test-transfer-coverage.mjs geslaagd.
Startcontrole dagrun 48850898599 en regressie 49060293268 geslaagd.
TEST d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2 HISTORY_TEST_PASSED
t/m 11 december. Geen uitrol. Controleer de regressie bij deze commit.

This document has been drafted using material downloaded from ESMA’s website.
ESMA does not endorse this publication and in no way is liable for copyright
or other intellectual property rights infringements nor for any damages caused
to third parties through this publication.

## Actueel checkpoint — 13 december 2026, oudere historie en kapitaalwijzigingen

De [controle van voorgangers](../research/admission/2026-12-13/transfer-history.json)
vond vanaf 1 september 61 consistente rijen voor CAPT tot de overgang
van MERK naar XOSL en 59 voor ITD van EXGM naar MTAA. Beide aanvragen
voor de oude notering leveren bij de identiteitscontrole de huidige
handelsplaats terug. Geen import. Voor MTVFR en ADV werden geen bruikbare
oude rijen gevonden. De twee historische ISIN-zoekopdrachten bij ESMA
leverden geen exacte EXGM-combinatie. De ontbrekende datums zijn
zoekvensters, geen bewijs van ontbrekende handel. De zeven oudere
transactiebestanden voor de volumetoets ontbreken nog steeds.

De [Attica-reconstructie](../research/admission/2026-12-13/attica-capital.json)
gebruikt de jaarverslagen 2021–2023 en twee bankmededelingen. Het verslag
2021 vermeldt 14,1799999741806 oude aandelen per nieuw aandeel voor de
eerste samenvoeging en 60 voor de tweede. De koppeling aan 2018 en 2021
is retrospectief via de geregistreerde lijnen. Laatste handelsdagen en
exacte publicatietijden blijven open. Zeven kapitaalmutaties verbinden
de vier samenvoegingen. Bij Pancreta leiden 50.014.177 aandelen plus
5.557.131 en min 2.506.921 tot 53.064.387 vóór de samenvoeging van 2024.
Geen doorlopende koerscorrectie, beursdebuut of modelinvoer afgeleid.

Beide gerichte tests geslaagd. Herhaal attica-capital.mjs met een map
met 2021.pdf, 2022.pdf, 2023.pdf, merger.pdf en credia.pdf en Poppler.
Bytegelijke herhaling gecontroleerd. Voor transfer-history.mjs bevat de
bronmap de tabellen per symbool, quotes per ISIN-MIC en FIRDS per ISIN.
Bewaar oorspronkelijke mtime en controleer hashes. Hergebruik en overdracht
van bronmateriaal vereisen afzonderlijke rechtencontrole.
This document has been drafted using material downloaded from ESMA’s website.
ESMA does not endorse this publication and in no way is liable for copyright
or other intellectual property rights infringements nor for any damages
caused to third parties through this publication.

Zoek gedateerde instrumentbewijzen van vóór de segmentwissels bij CAPT
en ITD en de oorspronkelijke Attica-handelsberichten. Dagrun 48850898599
en regressie 49049082245 geslaagd. TEST d23c1abf HISTORY_TEST_PASSED
met vijf dagwijzers t/m 11 december. Geen uitrol of wijziging van de dagketen.

## Actueel checkpoint — 13 december 2026, ALPHA en CREDIA

De [bankmededelingen](../research/admission/2026-12-13/bank-actions.json)
onderbouwen drie wisselingen via de gedateerde FIRDS-lijnen. ALPHA
wisselde één op één. Laatste handelsdag 24 juni 2025, fusie op 27 juni
en start nieuwe lijn op 30 juni. Attica Bank (huidige CREDIA) kondigde
150 oude aandelen voor één nieuw aan per 13 maart 2023 en 100 voor één
per 21 oktober 2024. De laatste handelsdagen waren respectievelijk
7 maart en 15 oktober. De afzonderlijke verhoudingen mogen niet zonder
bewijs over tussenliggende emissies en fracties worden doorgetrokken.

De [periodecontrole](../research/admission/2026-12-13/bank-session-review.json)
houdt inclusief Piraeus twintig kalenderdagen tussen vier oude en nieuwe
lijnen apart. Weekenden inbegrepen. Geen koersgaten uit deze telling
afleiden. Negen economische publicaties binnen het eerste jaar van de
nieuwe Piraeus-lijn blijven buiten het beursdebuutonderzoek. Exacte
publicatietijden ontbreken. Geen modelinvoer, koerscorrectie of uitrol.

Beide gerichte tests voor bankwisselingen en voorgangers geslaagd.
Herhaal met `node scripts/research/test-athens-bank-actions.mjs`.
Voor bronherhaling gebruikt `node scripts/research/athens-bank-actions.mjs MAP`
de originele PDF's june.pdf, mar.pdf en credia.pdf met oorspronkelijke
ophaaltijd en Poppler pdftotext. Bytegelijke herhaling gecontroleerd.
URL en SHA-256 staan per bericht in het dossier. Herpublicatie en
overdracht van de bankdocumenten vereisen afzonderlijke rechtencontrole.

Zoek vervolgens de oorspronkelijke Attica-mededelingen voor de wissels
op 4 mei 2018 en 30 september 2021. Geen verhoudingen veronderstellen.
Milaan en Oslo missen dezelfde zeven bestanden bij de hercontrole.
Dagrun 48850898599 en regressie 49037948399 geslaagd. TEST d23c1abf
HISTORY_TEST_PASSED met vijf dagwijzers t/m 11 december. Geen wijzigingen
aan de dagelijkse verwerking.

## Actueel checkpoint — 13 december 2026 Nederlandse tijd, voorgangers Athene

De [FIRDS-vergelijking](../research/admission/2026-12-12/athens-predecessors.json)
onderzoekt 17 dossiers. Negen mogelijke voorgangers hebben dezelfde LEI
en een einddatum één tot vier kalenderdagen vóór de nieuwe lijn. Dit
bewijst geen omwisseling. AKTR, BIOSK en KEKR hebben een ongepubliceerde
historische regel. De [GLEIF-controle](../research/admission/2026-12-12/athens-issuer-changes.json)
behandelt vijf afwijkende LEI's. Bij PLAKR en PROFK verwijzen oude codes
naar beursorganisaties en bij ELHA naar Viohalco. ALPHA heeft een
ontbindingsmelding zonder bewezen ruilverhouding. Houd alle reeksen apart.

De [bankmededeling](https://www.piraeusbank.gr/en/business-banking/farmers/farming-news/Announcement-19-12-2025)
en ESMA en GLEIF onderbouwen de omgekeerde fusie van Piraeus.
GRS014003032 handelde laatst op 16 december 2025. Juridische fusie en
einde van de oude registratie op 19 december. Eén oud aandeel gaf recht
op één nieuw aandeel. Toelating GRS831003009 vanaf 22 december. Geen
beursdebuut of bewezen eerste transactie. GLEIF registreerde de gebeurtenis
pas op 21 januari 2026. Exacte aankondigingstijd onbekend. Geen modelinvoer.

Tests test-athens-predecessors.mjs en test-firds-listings.mjs geslaagd.
Herhaal de twee gelijknamige onderzoeksscripts zonder test-prefix
(athens-predecessors.mjs en athens-issuer-changes.mjs) met een bronmap.
Gebruik de opgeslagen URL's, SHA-256 en originele mtime. Bestandsnamen
XATH en PROF voor de twee zoekopdrachten, LEI voor GLEIF, ISIN voor
individuele FIRDS-records en 19 voor de bank. Controleer commerciële
hergebruik- en overdrachtsrechten per bron. ESMA biedt originelen gratis.
This document has been drafted using material downloaded from ESMA’s website.
ESMA does not endorse this publication and in no way is liable for copyright
or other intellectual property rights infringements nor for any damages
caused to third parties through this publication.

Hervat bij de ALPHA-fusiedocumenten rond 27 juni 2025 en de vier oude
CREDIA-lijnen. Hercontrole Milaan/Oslo geeft dezelfde zeven ontbrekende
bestanden. Dagrun 48850898599 en regressie 49026706336 geslaagd.
TEST d23c1abf HISTORY_TEST_PASSED t/m 11 december, vijf dagwijzers.
Geen uitrol, koerscorrectie of aanpassing aan de dagelijkse verwerking.

## Actueel checkpoint — 12 december 2026, ESMA FIRDS en noteringshistorie

De [ESMA-controle](../research/admission/2026-12-12/firds-listings.json)
verbindt 103 ISIN/MIC-combinaties met LEI, aandelenklasse ESVUFR en de
indicator voor een aanvraag of instemming van de uitgevende instelling.
Alle 89 Atheense lijnen sluiten aan. RCA MIC is een toezichtsgegeven.
Hoofdnotering en eerste uitvoering blijven onbewezen. Bij CDLR, CTUS,
CAPT en VLCC staat de nominale valuta USD los van de handelsvaluta NOK.

De [historiecontrole](../research/admission/2026-12-12/listing-continuity.json)
onderscheidt 70 overeenkomende Atheense datums, twee segmentovergangen
(PERF en REALCONS) en 17 te onderzoeken voorgangers. ALPHA en ELHA
halen bij aanvang van het eerdere onderzoek de tien jaar alleen op
ondernemingsniveau. Houd deze twee apart bij lange vergelijkingen.
De acht jonge noteringen behouden 52 retrospectieve koppelingen aan
wereldsignalen. Dertien vastgelegde startdatums in drie landen kloppen.
Vier beëindigingen liggen vóór de effectieve uitstroom, inclusief TFIN
waar de schorsingsdagen geen transactiedagen zijn. Geen modelinvoer.

Herhaal met `node scripts/research/test-firds-listings.mjs` (geslaagd).
Voor bronherhaling leest `node scripts/research/firds-listings.mjs MAP`
per ISIN een oorspronkelijk ESMA JSON-bestand met ophaaltijd als mtime.
URL, tijd en SHA-256 staan per regel in het rapport. Het register wijzigt.
Bronbestanden blijven buiten Git. Controleer vóór verkoop de toepasselijkheid
van de [ESMA-voorwaarden](https://www.esma.europa.eu/about-esma/governance-structure/legal-notice-data-protection)
op FIRDS en rechten van derden. Origineel materiaal is gratis bij ESMA.

This document has been drafted using material downloaded from ESMA’s website.
ESMA does not endorse this publication and in no way is liable for copyright
or other intellectual property rights infringements nor for any damages
caused to third parties through this publication.

Zoek vervolgens het voorganger-ISIN en de omwisselingsvoorwaarden voor
TPEIR rond 22 december 2025. Controleer expliciete hoofdnoteringsdocumenten
per klasse. De zeven transactiebestanden ontbraken in de werkruimte en
de 100 recentste GitHub-artefacten bevatten geen herkenbare tape-archieven.
Dagrun 48850898599 en regressie 49013643434 geslaagd. TEST d23c1abf
HISTORY_TEST_PASSED t/m 11 december op vijf markten. Geen uitrol.

## Actueel checkpoint — 12 december 2026, vertraagde transacties

De [herhaling van 11 december](../research/admission/2026-12-12/delayed-tape-replay.json)
toetst 604 registerregels. De ZIP-bestanden verschillen van de dagrun,
de uitgepakte CSV-controlesommen zijn identiek. Milaan telt 301 verhandeld,
57 zonder handel en twee uitzonderingen (ESIGM en TFIN). Oslo telt 231
verhandeld, elf zonder handel en twee beëindigde noteringen. Behoud de
afzonderlijke beoordeling van de uitstroom. Voor alle zestien geselecteerde
effecten inclusief vijf jonge noteringen klopt het totale tabelvolume.
Bij elf zou alleen het orderboek te weinig opleveren. KID heeft op
11 december ook dark volume. Dit verklaart eerdere afwijkingen nog niet.

De [herstellijst](../research/admission/2026-12-12/volume-recovery.json)
verbindt zeven oorspronkelijke bestanden met dertien onbevestigde volumes
(zes prijsbevestigingen in de dagrun en zeven aanvullingen) en IDNTT.
De actuele download bevat geen transacties van eerdere dagen. Zoek eerst
de originele XOSL-bestanden van 4, 7 en 10 december voor KID in toegestane
bewaarlocaties. Ook OMG op 9 november vereist nog gedateerd bewijs.
Werk bij ontbreken daarvan verder aan noteringsidentiteit in Athene.

Gerichte test `node scripts/research/test-delayed-tape-replay.mjs` geslaagd.
Herhaling met `node scripts/research/delayed-tape-replay.mjs MAP HISTORIE`
was bytegelijk. MAP bevat MIL.zip en OSL.zip met originele ophaaltijd.
HISTORIE bevat de oorspronkelijke quote- en tabelbestanden uit de vorige
hercontrole. Gebruik voor oudere bestanden `node scripts/research/volume-recovery.mjs MAP HISTORIE`
met MAP/datum/markt/trade.zip. Bewaar alle bronbestanden buiten Git.

De [voorwaarden voor vertraagde transacties](https://www.euronext.com/delayed-data-terms-conditions)
zijn op 12 december gelezen, PDF SHA-256
`feac1efaed4c90da3e4a7d72eeb48592581c06c98a36ae4bb3d0405de19c45a3`.
Art. 1 en 5–8 laten kosteloos intern gebruik toe. Distributie vereist
bronvermelding waar praktisch mogelijk en een prominente disclaimer.
Betaalde of commercieel voordelige distributie vereist een overeenkomst
met Euronext. Toets bij verkoop de overdracht afzonderlijk en controleer
de rechten op historische tabellen apart. Geen publicatie van ruwe gegevens.
Dagrun 48850898599 en regressie 49001574941 geslaagd. TEST d23c1abf
HISTORY_TEST_PASSED met vijf dagwijzers t/m 11 december. Geen uitrol.

## Actueel checkpoint — 12 december 2026, handelsbewijs Milaan en Oslo

De [hercontrole van 204 sessies](../research/admission/2026-12-12/euronext-session-review.json)
gebruikt zestien ISIN/MIC-combinaties, quote-identiteit, valuta en de
ongecorrigeerde Euronext-tabel. Oslo heeft voor HEDER, CTUS, OUTLT en
VLCC op alle 137 dagen positief volume met consistente dagprijzen. Twaalf
daarvan hadden alleen een archiefpaar. Voor Orange Media zijn twintig
dagen positief en 33 zonder volume. Daarvan waren tien dagen al als
geen handel bevestigd. De veertien eerdere gaten en negen archiefparen
blijven onbevestigd, inclusief 9 en 16 november. Geen prijzen aangevuld.

Het [vervolgonderzoek](../research/admission/2026-12-12/session-followup.json)
koppelt twee Milanese en elf Noorse volumevragen aan de controlesom van
het transactiebestand. Positief tabelvolume bewijst geen overeenstemming
met de transacties. IDNTT heeft op 10 december nog steeds geen opening.
Van 32 perioden na negen wereldsignalen waren er 22 verstreken en hadden
17 alle drie dagen handelsbewijs in de oorspronkelijke beoordeling.
Zeven open dagen van OMG vallen binnen deze perioden. Overlappende
perioden zijn geen onafhankelijke waarnemingen.

Gerichte tests test-euronext-session-review.mjs en test-session-followup.mjs
geslaagd. Dezelfde bronbestanden gaven een bytegelijk rapport. Herhaal met
`node --use-env-proxy scripts/research/euronext-session-review.mjs /tmp/koersplein-review-NIEUW --collect`
in een nieuwe map. Laat --collect weg voor lokale herhaling. Alleen
metadata in Git. Controleer Euronext-rechten voor commerciële opslag,
herpublicatie en overdracht vóór gebruik. Geen modelinvoer of uitrol.

Hervat bij gedateerde handelsstatus voor OMG op 9 november en controleer
voor KID op 4, 7 en 10 december welke transactiecategorieën het verschil
verklaren. Vraag geen externe toestemming zonder opdracht. VRLS op
11 december wacht op toegestaan ENAX-bewijs. Dagrun 48850898599 en
regressie 48994643126 geslaagd. TEST d23c1abf HISTORY_TEST_PASSED
met vijf dagwijzers t/m 11 december. Dagverwerking ongewijzigd.

## Actueel checkpoint — 12 december 2026, eerste beursjaar in drie landen

Het [aanvullende BLS-archief](../data/research/world-events-autumn-2026.json)
bewaart de originele publicaties van 2 en 15 oktober en 6 en 10 november
via URL, SHA-256, publicatiecode en UTC-tijd. CPI en PPI hier zijn
seizoengecorrigeerde maandmutaties. Het bestaande vijfdelige onderzoek
blijft reproduceerbaar. De nieuwe analyse leest beide bestanden samen.
De Amerikaanse banengroei over september was eerst 29.000, vanaf 6 november
60.000 en vanaf 4 december 3.000. De test bewaakt beide revisiegrenzen.

De [vergelijking](../research/admission/2026-12-12/first-year-windows.json)
telt 52 vensters met een sessie strikt voor en na de lokale publicatiedag.
Oslo heeft 23/23 met aan beide kanten een koersstaaf of handelsbewijs,
Milaan 3/9 en Athene 19/20 met consistente secundaire indicaties. Slechts
22 van de 45 hebben geen ander geregistreerd bericht tussen beide grenzen
inclusief de grensdagen. De signalenlijst is onvolledig. Geen causale
conclusies, modelinvoer of publicatierecht. De selectie is achteraf gedaan.
Controleer hergebruik en overdracht van beursgegevens afzonderlijk van
de Amerikaanse overheidsstatistieken.

Hercontrole Milaan vond opnieuw IDNTT zonder opening en veertien OMG-dagen
met nulvolume. Prioriteer gedateerd handelsbewijs voor OMG op 9 november
(twee vensters), daarna 5, 12 en 16 november. Op 16 november is alleen
een archiefpaar bekend. Controleer daarnaast VRLS op 11 december bij een
toegestane officiële bron. Bevestigde dagen zonder handel blijven apart.

Herhaal met `node scripts/research/test-first-year-windows.mjs` (geslaagd).
Dagrun 48850898599 en regressie 48993588055 geslaagd. TEST d23c1abf live
met HISTORY_TEST_PASSED en vijf dagwijzers t/m 11 december. Geen uitrol.

## Actueel checkpoint — 12 december 2026, twaalf sectoren in Athene

De [vaste referentiegroep](../research/admission/athens/market-context-2026-12-11.json)
bevat twaalf verschillende LEI's en sectoren uit XATH. De uitgevende
instellingen waren op 2 juli minstens tien jaar genoteerd. Selectie achteraf
uit het register van 12 december brengt overlevingsbias mee. Omvang en
hoofdnotering blijven onbewezen. De groep vertegenwoordigt geen officiële index.

Alle 1.392 referentierijen van 2 juli t/m 11 december hebben een positieve
volume-indicatie en een slot binnen het dagbereik. Voor ADPS voldoen 1.392
dagparen, voor METK 144 en voor VRLS 432 van 540. De negen eerdere VRLS-
uitzonderingen blokkeren samen 108 paren. Voor vijf Amerikaanse publicaties
zijn beide aangrenzende sessies getoetst, strikt vóór en na de lokale
publicatiedatum in Athene. Van 156 combinaties voldoen 144. Alle twaalf
VRLS-combinaties bij de CPI van 10 december blijven buiten de vergelijking.
Deze controle meet beschikbaarheid en interne consistentie, geen rendement
of oorzaak. Voor de Fed van 9 december en de CPI van 10 december zijn
publicatietijd en waarde nagelezen en de controlesommen van de originele
HTML toegevoegd aan het wereldarchief.

Bronherhaling met `node scripts/research/athens-market-context.mjs MAP`
op de twaalf oorspronkelijke Stock Analysis-paren (zelfde bestandsvorm
als hieronder) gaf bytegelijk resultaat. De tests voor marktcontext en
wereldsignalen slaagden. Commerciële opslag, publicatie en overdracht
blijven onbevestigd. Geen toelating tot de koersketen of het model.

Dagrun 48850898599 en regressie 48989253721 geslaagd. TEST d23c1abf
HISTORY_TEST_PASSED met vijf markten t/m 11 december. Milaan opnieuw
gecontroleerd, IDNTT mist openingsbewijs en OMG veertien dagbevestigingen.
Zoek vervolgens officieel toegestaan transactie- en slotbewijs voor VRLS
op 11 december en METK op 26 november. Onderzoek daarnaast een historische
Griekse indexsamenstelling inclusief verdwenen ondernemingen en bijbehorende
hergebruiksrechten. Geen uitrol of wijzigingen in de dagelijkse verwerking.

## Actueel checkpoint — 12 december 2026, sectorgenoten Athene

De [vergelijking per handelsdag](../research/admission/athens/peer-review-2026-12-11.json)
koppelt drie jonge noteringen vanaf hun toelating tot 11 december aan acht
langer genoteerde sectorgenoten. Selectie uit het register van 12 december
is retrospectief. Omvang, primaire notering en verhandelbaarheid zijn niet
bevestigd. Op 186 van 233 gekoppelde dagen hebben beide bronnenrijen positief
volume en een slot binnen het dagbereik. ADPS–LANAC haalt 78/116, METK met
zes bouwbedrijven 72/72 en VRLS–EIS 36/45.

LANAC heeft 28 onbevestigde nulvolumes en tien afwijkende slotkoersen.
Bij 37 van deze 38 gevallen is het slot gelijk aan het vorige sessieslot.
Op 2 juli ontbreekt een voorganger binnen het venster. Voor VRLS geldt die
gelijkheid bij alle vijf vlakke nulvolumedagen en alle vier slotkoersen
onder het minimum. Ook een voorganger kan onzeker zijn. Geen koers invullen
of handelsstilte afleiden. Zoek toegestaan officieel bewijs over de
slotmethodiek van ENAX en XATH en transacties op 11 december voor VRLS,
2 juli voor LANAC en 26 november voor METK.

Van 28 koppelingen aan de eerstvolgende sessie na een wereldsignaal vallen
ADPS–LANAC na de PPI (16 november) en VRLS–EIS na de CPI (11 december) af.
Toets later of materiaalprijzen de bouwmarges van METK anders raken dan
die van GEKTERNA, en of loon- of inflatiedruk de personeelskosten van VRLS
of de vraag bij ADPS anders beïnvloedt dan bij hun sectorgenoot. Controleer
eerst lokale blootstelling en een brede Griekse marktindex. Amerikaanse
publicaties zijn geen bewijs voor Griekse kosten of een koersreactie.

Beide gerichte tests geslaagd, inclusief ontbrekende voorganger en
uitsluiting van afwijkingen. Herhaal met `node scripts/research/test-athens-peer-review.mjs`.
Voor bronherhaling gebruikt `node scripts/research/athens-peer-review.mjs SUBJECTS PEERS`
twee lokale mappen met originele Stock Analysis-pagina's SYMBOL.company en
SYMBOL.history met oorspronkelijke ophaaltijd als mtime. URL, tijd en
SHA-256 blijven bewaard. Ruwe pagina's blijven buiten Git. Commercieel
hergebruik, publicatie en overdracht vereisen rechtencontrole. Geen modelinvoer.

Dagrun 48850898599 en regressie 48980691544 geslaagd. TEST d23c1abf
HISTORY_TEST_PASSED t/m 11 december. Milaan opnieuw gecontroleerd, IDNTT
en 14 OMG-dagen blijven open. Geen uitrol of wijziging van de dagketen.

## Actueel checkpoint — 12 december 2026, historische vergelijking Athene

De [prijsloze vergelijking](../research/admission/athens/secondary-history-2026-12-11.json)
verbindt de officiële toelatingsgrenzen van ADPS, METK en VRLS met een tweede
bron via ISIN, ticker, ATH en EUR. De 173 verwachte sessies tot en met
11 december hebben alle een rij. ADPS heeft 116 en METK 12 positieve
volume-indicaties met consistente dagbereiken. Van de 45 VRLS-dagen hebben
36 datzelfde resultaat. Vijf hebben onbevestigd nulvolume. Op 27 oktober,
19 en 27 november en 11 december ligt het gemelde slot buiten het dagbereik
bij positief volume. Sluit deze vier uit voor koersanalyse. Twee VRLS-rijen
vóór 9 oktober zijn uitgesloten.

Alle vijftien eersteweeksessies tonen positief volume bij de tweede bron.
De eerdere officiële beoordeling levert vier METK-steekproeven. De elf
overige dagen blijven officieel open. Op de vier overlappende dagen klopt
het aantal positieve dagen per effect met de steekproeftelling (4, 4, 3).
De VRLS-telling bewijst geen overeenkomst per datum. Let bij de Amerikaanse
CPI-publicatie van 10 december op de afwijkende VRLS-slotdefinitie op de
eerstvolgende sessie. De koppelingen zijn retrospectief, zonder modelinvoer.

Herhaal de test met `node scripts/research/test-athens-history-check.mjs`.
De [voorwaarden](https://athens.euronext.com/en/policy/terms-of-use) beperken
geautomatiseerde toegang en commercieel gebruik. Geen automatische ATHEX-
dagbestanden opgehaald. Yahoo gaf HTTP 429. De secundaire waarnemingen
geven geen toestemming voor commerciële opslag, publicatie of overdracht.
Zoek eerst toegestaan dagbewijs voor METK op 26 november en de officiële
ENAX-slotdefinitie voor VRLS. Controleer ook een onafhankelijke bron voor
de handelsstatus van de vijf nulvolumedagen.

De Milanese hercontrole vond opnieuw volume zonder opening voor IDNTT
en nulvolume op de veertien OMG-dagen. Dagrun 48850898599 en TEST d23c1abf
met HISTORY_TEST_PASSED en vijf dagwijzers t/m 11 december gecontroleerd.
Geen uitrol of wijzigingen aan de dagverwerking.

## Actueel checkpoint — 12 december 2026, Atheense toelatingen

Drie [officiële toelatingsberichten](../research/admission/athens/admissions-2026-12-12.json)
bevestigen de aandelenklasse CR, de uitgever, de ISIN, het handelssegment,
de OASIS-code en de ingangsdatum. ADPS is toegelaten op 2 juli, VRLS op
9 oktober en METK op 26 november 2026. Het formele tijdstip op het formulier
is afzonderlijk van het publicatietijdstip in Corporate Actions beoordeeld.
De hoofdnotering, eerste feitelijke transactie en eventuele voorganger zijn
nog onbevestigd. De startprijs van het bericht telt niet als koers.

Herhaal met `node scripts/research/athens-admissions.mjs --review 2026-12-12T13:00:00.000Z`.
Van de vijftien sessies (eerste vijf per lijn) hebben vier een bestaande
transactiesteekproef. METK was op alle vier de eerder beoordeelde XATH-dagen
aanwezig met uitvoering. De overige elf vereisen dagbewijs. Zoek eerst
een toegestaan officieel XATH-bestand van 26 november voor GRS583003009.
Controleer daarna de eerste weken van ADPS en VRLS. Geen automatische
download, herpublicatie of commerciële overdracht van koersbestanden
zonder passende rechten.

De [Amerikaanse septemberinflatie](https://www.bls.gov/news.release/archives/cpi_10142026.htm)
werd beschikbaar op 14 oktober om 12.30 UTC. Dit valt in de eerste week van
VRLS, vóór de toelating van METK. Onderzoek of gewijzigde loonkosten bij
VRLS vertraagd doorwerken in contractmarges ten opzichte van EIS en een
brede Atheense marktindex. Toets lokale loondata, indexatie en contractduur
afzonderlijk. Het Amerikaanse cijfer is alleen context.

De drie PDF’s zijn opnieuw verwerkt met identieke beslisuitvoer.
Gerichte tests voor tijdgrenzen, ISIN-conflicten, kalender en ontbrekende
bestanden slagen. Milaan blijft op 5.025/5.026 toepasselijke paren,
Oslo op 3.405/3.405 t/m 11 december. De hercontrole geeft voor IDNTT
volume zonder opening en voor veertien OMG-dagen nulvolume zonder
aanvullend gedateerd bewijs. Dagrun 48850898599 geslaagd, TEST d23c1abf
met HISTORY_TEST_PASSED en alle vijf markten t/m 11 december. Geen uitrol.

## Actueel checkpoint — 12 december 2026, eerste beursjaar Athene

De [inventaris](../research/admission/athens/listing-age-2026-12-12.json)
verbindt 89 uitgeversprofielen en 89 officiële effectpagina’s van de uitgevers
met het GLEIF-dossier. De koppeling gebruikt de ATHEX-uitgever en de link
van het type Stock naar de kandidaatcode. De ISIN komt uit het bestaande
register. De beurs vermeldt 82 hoofdmarkt- en 7 Growth-profielen. Voor
QLCO ontbreekt het oprichtingsjaar. De uitgeversdatum bewijst geen eerste
transactie van de specifieke lijn en het marktsegment bewijst geen hoofdnotering.

ADPS (opgericht 2004, notering 2 juli 2026), VRLS (2024, 9 oktober 2026)
en METK (2009, 26 november 2026) vallen binnen hun eerste noteringsjaar.
Acht vergelijkingen zijn mogelijk met eerder genoteerde uitgevers in dezelfde
subsector. De selectie zegt niets over omvang of liquiditeit. Begin met
het toelatingsbericht van METK en toets de exacte ISIN, eerste handelsdag,
hoofdnotering, voorganger en eventuele herstructurering. Bevestig de
dagbron en rechten voor opslag, publicatie en overdracht vóór activering.

De eerste Amerikaanse producentenprijsraming voor oktober (+0,3% maand op
maand, seizoengecorrigeerd) was [13 november om 13.30 UTC](https://www.bls.gov/news.release/archives/ppi_11132026.htm)
beschikbaar. Bij OMG, OUTLT en VLCC is 16 november de eerstvolgende volledige
sessie. CTUS en HEDER waren nog niet genoteerd. Onderzoek later of hogere
inkoopprijzen bij ADPS de brutomarge raken ten opzichte van LANAC en de
brede Atheense markt. Toets inkoopregio, valuta en prijsdoorberekening
eerst. Het Amerikaanse cijfer is geen meting van Griekse inkoopkosten.
De gegevens zijn retrospectief en uitgesloten van modelinvoer.

De tests test-athens-listing-age, test-listing-world-context en
test-first-year-archive onder scripts/research slagen. De 178 lokale
bronbestanden leverden bij herhaling dezelfde inventaris op. Dagrun
48850898599 en TEST d23c1abf met vijf markten t/m 11 december gecontroleerd.
Geen uitrol. IDNTT en de veertien OMG-dagen geven opnieuw dezelfde
onvolledige handelsgegevens. De dagworkflow bewaart in het kandidaat-
artefact alleen de beoordeling. Zoek afzonderlijk toegestaan, gedateerd
transactiebewijs. De GitHub-artefactdownload gaf HTTP 403.

## Actueel checkpoint — 12 december 2026, Trevi en eerste beursjaar

Onderzoek via `node scripts/research/first-year-archive.mjs 2026-12-12T09:08:00Z`.
De terugblik verwerkt [Trevi](../research/admission/2026-12-12/trevi-exit.json)
afzonderlijk. Euronext koppelt MIL_20261126_40543_MTA via detail 2688359 aan
TFIN, IT0005709909, MTAA. De ingangsdatum 7 december is het begin van
de schorsing. Webuild bevestigt de schorsing op 7 en 8 december en de
schrapping per 9 december na de uitkoop. Laatste handel op 4 december.
De controle bewaart de drie oude referenties van 7–9 december in het archief
en sluit ze samen met de twee open aanvragen van 10–11 december uit van
de toepasselijke populatie. Geen vervangende koers of gekoppelde opvolger.

De 14-sessieterugblik t/m 11 december geeft Milaan 5.025/5.026 paren
(13 complete dagen), Oslo 3.405/3.405 (14 complete dagen). De oude ruwe
telling voor Milaan blijft 5.028/5.031. Alleen de onderzoeksweergave is
aangepast. Dagverwerking, operationeel rapport en registers blijven ongewijzigd.

Euronext is weer bereikbaar. [Ongecorrigeerde controle](../research/admission/2026-12-12/milan-gap-status.json)
via `node --use-env-proxy scripts/research/milan-gap-review.mjs` toont op
10 december voor IDNTT volume zonder opening, hoogste, laagste of laatste
transactieprijs. Controleer eerst de transactieclassificaties en eventuele
correcties tegen de oorspronkelijke tape. Gebruik geen VWAP als opening.
Voor de veertien resterende OMG-dagen toont de bron nulvolume met alleen
een slotreferentie. Zoek gedateerde transactiebewijzen per dag. Een latere
laatste handelsdatum bevestigt geen historische dag zonder handel.

De [BLS-publicatie](https://www.bls.gov/news.release/archives/empsit_12042026.htm)
van 4 december om 13.30 UTC legt de eerste novemberbanenraming en de toen
bekende september- en oktoberrevisies vast. De vijf jonge noteringen hebben
7 december als eerste volledige vervolgsessie. Onderzoekshypothese voor
Heder Bank (NO0013774166) is dat veranderende renteverwachtingen via
financieringskosten de rentemarge beïnvloeden. Vergelijk later met DNB
Bank (NO0010161896, XOSL) en de brede Oslo-markt. Controleer eerst de
lokale rentecurve, publicatiemomenten en rechten op referentiereeksen.
Geen aangetoonde blootstelling of modelinvoer. Herpublicatie, commerciële
opslag en overdracht van brongegevens blijven afzonderlijk te toetsen.

Gerichte tests voor eerste beursjaar, schorsing, conflicten, volumestatus,
publicatiegrens en revisies slagen. De laatste dagrun 48850898599 slaagde.
TEST d23c1abf meldde HISTORY_TEST_PASSED en vijf markten t/m 11 december.
Geen uitrol. Bij ontbrekende tape verder met de hoofdnoteringstoets Athene.

## Actueel checkpoint — 12 december 2026, uitgevers Athene

De [controle van de uitgevers](../research/admission/athens/gleif-decisions-2026-12-12.json)
koppelt alle 82 XATH- en 7 ENAX-kandidaten aan 89 verschillende actieve
juridische entiteiten met LEI-registratiestatus ISSUED. De GLEIF-versie van
12 december 00.00 UTC levert per ISIN één uitgever. De omgekeerde koppeling
bevestigt het effect bij dezelfde uitgever. Bij twaalf uitgevers staan 25
andere ISIN’s. Houd deze lijnen gescheiden, ook bij identieke bedrijfsnamen.
Het kandidaatregister en alle toelatingsbesluiten blijven intact.

De lokale test `node scripts/research/test-athens-issuer-review.mjs` slaagt
voor 203 bronantwoorden, inclusief controle op ontbrekende pagina’s, verwisselde
uitgevers, bronwijzigingen en ongeldige registraties. De drie Milanese
dagcontroles en de ongecorrigeerde OMG-historie van 9 oktober t/m 12 november
gaven opnieuw HTTP 503. De 14 open OMG-sessies blijven open.
TEST gecontroleerd op d23c1abf. Geen uitrol.

Hervat bij herstel van Euronext de drie controles hieronder. Onderzoek
onafhankelijk de hoofdnotering van AAAK, GEKTERNA, HTO en PPA aan de
hand van expliciete uitgevende-instellingsdocumenten per aandelenklasse.
Verifieer bij de andere kandidaten eveneens de exacte lijn en handelsplaats.
Bronroute en publicatierechten voor Athene blijven open.

## Actueel checkpoint — 12 december 2026, eerste beursjaar Milaan en Oslo

Voer `node scripts/research/first-year-archive.mjs 2026-12-12T06:00:00Z` uit.
De terugblik gebruikt de bestaande archieven in de checkout. De peildatum begrenst
de gesloten sessies en beschikbare wereldpublicaties. Latere archiefcorrecties
kunnen de terugblik wijzigen. Gebruik deze uitvoer uitsluitend voor controle.

Voor HEDER, CTUS, OUTLT, VLCC en OMG zijn in totaal 190 combinaties
van notering en beursdag gecontroleerd. De verdeling is 116 oorspronkelijke koersdagen, 29
aanvullende dagreviews met handel, 21 historische paren zonder individuele
handelsclassificatie, 10 dagen zonder handel en 14 open dagen bij OMG.
Zes van twintig oorspronkelijke OMG-gaten hebben inmiddels een archiefpaar.
De eerste volledig volgende sessie na de Fed-publicatie is 10 december,
na de CPI-publicatie 11 december. Dit geeft geen bewijs van een koerseffect.

Over de laatste veertien gesloten sessies t/m 11 december heeft Oslo
3.405/3.405 paren (14 complete dagen) en Milaan 5.028/5.031 (12 complete
dagen). Er zijn afzonderlijk 11 en 2 volumecontroles. De drie
[bronverzoeken](../research/admission/2026-12-12/milan-definition-check.json)
gaven tijdens onderhoud HTTP 503. Herhaal
`node scripts/research/recheck-trade-definitions.mjs 2026-12-12T06:00:00Z`
(met Node 24 zo nodig `--use-env-proxy` vóór het script). De opdracht
geeft bij blokkade exitcode 1. Controleer na herstel IDNTT en TFIN op
10 december en TFIN op 11 december tegen de afzonderlijke transacties.
Een geldige ongecorrigeerde rij bevestigt op zichzelf geen volume of handelsdefinitie.
Onafhankelijke vervolgstap is bronbewijs voor de 14 resterende OMG-dagen
en de hoofdnoteringstoets voor Athene.

`node scripts/research/test-first-year-archive.mjs` slaagt voor archiefdekking,
publicatietijd, bronuitval, identiteitscontrole en conflicten. Geen uitrol.
TEST bleef op `d23c1abf` met sessies van 11 december.

## Actueel checkpoint — eerste beursjaar en wereldcontext

De onderzoeksproef koppelt vijf geverifieerde nieuwe noteringen uit Milaan
en Oslo aan gebeurtenissen op basis van hun oorspronkelijke publicatietijd.
De uitvoer bevat 116 gecontroleerde koersdagen en twee officiële
Amerikaanse publicaties. Gebruik
`node scripts/research/listing-world-context.mjs 2026-12-12T06:00:00Z`
om de proef te reproduceren. De uitvoer bevat bronnamen, bronlinks, datums
en gebeurtenis-ID's. De koerswaarden blijven in het bestaande archief.

De gerichte tests bewaken de grens vóór en op het publicatietijdstip.
De proef levert context voor onderzoek. De gevoeligheid per onderneming
en vergelijking met grote sectorgenoten zijn nog niet berekend. Eerstvolgende
stap is aansluiten van meer gedateerde officiële bronnen en nieuwe
beursnoteringen, met bron- en tijdsbewijs per waarneming.


## Actueel checkpoint — 11 december 2026

Euronext Oslo Børs heeft NORSE (NO0012885252, XOAS) per 7 december
geschrapt. De laatste toelatingsdag was 4 december. De geverifieerde
[noteringsgebeurtenis](../research/admission/2026-12-10/norse-delisting.json)
is vastgelegd. De recente dekking trekt bij de eerdere archieven de
referentie van 7 december en drie latere prijsvereisten af. De bewaarde
dagbestanden blijven intact. Bij nieuwe dagreviews valt de geschrapte
notering vanaf de ingangsdatum buiten de prijsdekking.

Oslo Børs heeft ook [HYPRO geschrapt](../research/admission/2026-12-10/hypro-delisting.json)
per 9 december, na de laatste toelatingsdag op 8 december. Dezelfde
controle geldt voor beide noteringen.

Lokale replay tot en met 10 december: Oslo heeft 14 van 14 dagen met
volledige prijsdekking en 3.405 toepasselijke koersparen.
De resterende prijscontroles zijn IDNTT en TFIN in Milaan op
10 december. Controleer hun officiële ongecorrigeerde
dagwaarden tegen beursbewijs voor exact dezelfde notering en sessie.
Openbare prijsrechten blijven open.

## Actueel checkpoint — 7 december 2026

### Oslo: laatste open/slot-paar in het besloten 14-dagenvenster afgerond

Voor **KOG (NO0013536151, XOSL, NOK) op 3 december** is het laatste
ontbrekende openings- en slotpaar opnieuw gecontroleerd. De ongecorrigeerde
officiële Euronext-dagregel en een afzonderlijk gepubliceerde koersregel voor
dezelfde Oslo-notering stemmen overeen voor open en slot. De officiële
detailquote bevestigt identiteit en valuta. Het reeds vastgelegde probleem
met de transactiedefinitie is niet als opgelost gemarkeerd; het supplement
slaat geen geverifieerd volume op. De prijswaarden zijn uitsluitend
versleuteld toegevoegd en het oorspronkelijke dagarchief blijft intact.
De [aanvulling](../research/admission/daily/2026-12-03/XOSL-price-confirmations.json)
bevat buiten de encryptie alleen prijsloze bron- en identiteitsmetadata.
De regressie bewaakt datum, beurs, ongewijzigde bronbytes, koersbasis en
afwijzing bij tegenstrijdige bronprijzen.

Het actuele besluitvormingsvenster van **17 november t/m 4 december** telt
voor Oslo nu **14/14 complete weergavesessies en 3.402/3.402 toepasselijke
open/slot-paren**, inclusief gelabelde referenties bij afwezige handel.
Dit is dekking in het besloten archief, geen publicatietoestemming en geen
bevestiging van alle volumes. Milaan houdt zijn twee onbevestigde openingen.

De bestaande aanvraag en aanvulling over kosteloze publicatie en archivering
voor Oslo en Milaan zijn teruggevonden; bij controle op 7 december was er
nog geen inhoudelijk antwoord. De [huidige Euronext-documentatie](https://connect.euronext.com/en/data/market-data-agreements)
geeft geen automatische toestemming. De bestaande aanvraag omvat al de
vrijstellingsvraag; geen dubbele mail, contract, betaalde bron of nieuwe
publicatie gebruikt. Eerste vervolg: alleen na bevestigde rechten de
bestaande testketen gebruiken; geen wijziging aan productie, koersfeed,
scheduler, bevroren voorspellingen of de vijf bestaande registers.

## Eerder checkpoint — 7 december 2026

### Laatste 15 Duitse kandidaten nagelopen

Van de 15 resterende kandidaten hebben **vier** nu herhaalbaar bedrijfsbewijs:
Readcrest Capital, LIBERO football finance, Deutsche Beteiligungs AG en
Rostra. Het register staat op **325/336** bewezen bedrijfsactiviteiten.
Het [15-stukkendossier](../research/admission/frankfurt/final-issuer-screen-2026-12-07.json)
documenteert daarnaast **negen voorlopig niet geselecteerde kandidaten**:
beleggings- of treasuryvehikels, maxx26 na verkoop van Binect, en Advanced
Blockchain met Düsseldorf als expliciet genoemde hoofdmarkt. Het zijn
onderzoeksoordelen, geen verwijdering van bronidentiteiten of prijsgegevens.
**Leo International Precision Health en VANEA** blijven nader te onderbouwen
met respectievelijk herhaalbare originele bronbytes en actuele groepsactiviteit.
Geen nieuwe hoofdnotering, handel of koerspublicatie afgeleid.

De vorige versie `151c549b656ab51c0d26399ee691c17acfd29099` stond op
7 december om 05:34:44 CET live op TEST (Render `dep-dcb3dip7lnhs73demghg`,
[regressie 47749671976](https://github.com/maartendubois1975/Koersplein/actions/runs/47749671976)).
Exacte live SHA, READY, het onderzoeksregister en alle vijf bestanden van
4 december zijn via HTTP gecontroleerd. De vijf bestaande markten, productie,
prijzen en automatische taken zijn niet veranderd door dit bedrijfsblok.

## Eerder checkpoint — 7 december 2026

### Duitsland: acht extra operationele bedrijven

Bedrijfsbewijs voor PEH Wertpapier, Deutsche Wohnen, DWS, NAGA, UMT
(WAYDEAR in de uitgeversmelding), medondo, HWA en SEVEN PRINCIPLES is
opgenomen in het [Frankfurt-kandidaatregister](../research/admission/frankfurt/candidate-companies.json).
Nu zijn **321 van 336 bedrijfsactiviteiten bewezen; 15 blijven open**.
De [bronbewijzen](../research/admission/frankfurt/issuer-business-wave7-2026-12-07.json)
bevatten ISIN, herkomst, korte bronpassage en hash. Voor drie
identiteitsbronnen zijn originele PDF en de afzonderlijke teksthash
vastgepind. Bij UMT en medondo is het operationele bedrijf gekoppeld aan
de dochter die het werk uitvoert; DWS wordt als vermogensbeheerder
beoordeeld, niet als afzonderlijk fonds.

Dit is geen handels- of publicatietoelating. Drie bestaande bewezen
hoofdnoteringen blijven staan; er is geen nieuwe actuele handelsstatus
vastgesteld. PEH's oudere Tradegate-beschrijving en latere Scale-overgang
blijven gedateerde, afzonderlijke feiten. Nieuwe naam of ticker bij
UMT/NAGA en oude of nieuwe aandelenreeksen zijn niet automatisch gekoppeld.
Er is geen prijsbestand, voorspelling, productieservice of scheduler gewijzigd.

**Vervolg:** beoordeel de resterende 15, te beginnen met de grens tussen
operationele dochterbedrijven en passieve beleggingsholdings. Behandel
bewijs voor hoofdnotering en actuele handel apart. Publiceer op TEST
uitsluitend na volledige regressie en exact-commit READY.

## Eerder checkpoint — 6 december 2026

### Acht bedrijfsbewijzen, herstel PDF-tekst en gedateerde beursgebeurtenissen

**Inhoudelijk resultaat:** acht aanvullende operationele activiteiten zijn
onderbouwd met exact-ISIN uitgeversbewijs: **Bilfinger, E.ON, Uniper, Westwing,
TIN INN, MAX Automation, Smartbroker en CECONOMY**. Het Duitse register staat
nu op **313/336 activiteiten; 23 open**. Er zijn nog drie bewezen
Xetra-hoofdnoteringen en 336 onbevestigde actuele handelsstatussen. De nieuwe
bedrijfsbewijzen zijn geen nieuwe koersfeedtoelating. Wenen blijft 51
activiteiten / twee hoofdnoteringen; Madrid 108 activiteiten. De vijf
operationele beurzen en hun ruwe koersarchieven zijn niet aangepast.

**Concrete parserfout hersteld:** uitgevers-PDF-tekst ging door een HTML-filter.
Letterlijke decoratieve `<<<` / `>>>` en vergelijkingstekens konden daarbij
bladzijden, effectenidentiteit en bedrijfsbeschrijving laten verdwijnen. Het
TIN INN-document bevat zo'n geval. `normalizeIssuerPdfText` normaliseert nu
uitsluitend witruimte; tekst en vergelijkingstekens blijven behouden.
Oorspronkelijke PDF-bytes en afzonderlijk vastgepinde geëxtraheerde tekst
blijven beide verplicht. De regressie bewaakt dat identiteit tussen de
tekens behouden blijft en gewijzigde transcripties worden geweigerd.

**Nieuwe bronroute daadwerkelijk verwerkt:** negen originele PDF-documenten,
waarvan zeven nieuwe effectenidentiteiten en zeven bedrijfsbronnen, zijn
gecontroleerd. CECONOMY's bedrijfsbron is de officiële actuele website; zijn
scantekst is alleen nodig voor de juridische effectenreferentie en het
voornemen. Uniper's identiteit is gekoppeld aan de exacte issuer/ISIN-pagina
in de EQS-uitgeversrapportage, zijn bedrijfsbron aan het exact vastgepinde
Q3-2026-PDF. E.ON, Bilfinger en Smartbroker zijn gekoppeld aan hun door de
uitgever gepubliceerde EQS-rapporten. De onbereikbare primaire websitepaden
zijn niet omzeild en niet als bewijs gebruikt. Hun blokkade stopt deze
onafhankelijke, publiek uitgegeven documentroute niet.

TIN INN gebruikt de oorspronkelijke PDF-tekstextractie; de fout zat in de
HTML-opschoning, niet in een ontbrekende ISIN. Alleen CECONOMY's gescande
bericht is met Tesseract (Engels, 180 dpi, fysieke pagina's 1–3) gelezen.
De exacte ISIN en LEI staan correct in het uitgeversimpressum. De foutief
herkende ISIN in de lopende OCR-tekst is niet gecorrigeerd of als identiteit
gebruikt. Extractiemethode, oorspronkelijke documenthash en teksthash zijn
vastgelegd in `issuer-wave6-document-provenance-2026-12-06.json`.
Er zijn **37 bronrecords** bewaard, waaronder negen beoordeelde PDF's,
afhankelijke HTTP-fouten, zes lege zichtbare paginabody's en acht openbare
applicatiebestanden die expliciet geen toelatingsbewijs vormen. Volledige
PDF's, teksten, afbeeldingen en prijsgegevens zijn niet opnieuw gepubliceerd.

**MAX-segment daadwerkelijk gecorrigeerd:** een originele bekendmaking van de
Frankfurter Wertpapierbörse noemt exact DE000A2DA588, gewone aandelen op
naam en de overgang **Prime Standard → General Standard per 19 maart 2026**.
De laatste kalenderdag in het oude segment is 18 maart. Het kandidaatregister
verwerkt deze gedateerde broncorrectie; de oude werkboekregel blijft als
basisbewijs behouden. De bestaande segmentadapter ondersteunt nu ook deze
bron met oorspronkelijke PDF-/teksthash. Geen nieuwe hoofdnotering,
handelsstatus, uitsluiting of historische reeksverbinding afgeleid.
Bewijs: `max-segment-review-2026-12-06.json`.

**CECONOMY-voornemen afzonderlijk vastgelegd:** het officiële bericht van
**30 november 2026** gaat over een voorgenomen delistingbod en een voornemen
om intrekking aan te vragen. Het bevat geen bewezen effectieve beursverwijdering.
`issuer-delisting-intent.mjs` bewaart daarom uitsluitend een gedateerd
controle-event. Een ingevulde effectieve delistingdatum, inactiefverklaring,
prijsreeksverbinding of handel-/hoofdnoteringspromotie wordt geweigerd.
DE0007257537 wordt niet met de geselecteerde DE0007257503 samengevoegd.
Bewijs: `ceconomy-delisting-intent-2026-12-06.json`.

**Validatie/publicatie werkelijk afgerond:** softwarecommit
`8fe55ff26ead03f51f1f92f202719e577faae025`. `npm test` en `npm run history:test`
slagen lokaal (exit 0). De volledige GitHub-regressie **121**, run
`47649378954`, job `146081680746`, is geslaagd, inclusief herhaling van het
bewaarde grafiekarchief, Parijs-selectiecontrole en **TEST_PUBLICATION_EVIDENCE
READY voor exact deze SHA**. Vervolgens is uitsluitend de bestaande
Render-testservice gepind en eenmalig gepubliceerd: deploy
`dep-dcalb4p7lnhs73bv17cg`, werkelijk live op **6 december om 13:33:47 CET**.
Onafhankelijke HTTP-verificatie op **13:34:31 CET** bevestigt de
exacte live SHA, `HISTORY_TEST_PASSED`, READY-inputhashes, alle **22** gewijzigde
bestanden ten opzichte van de vorige live SHA `6e96cde` en de vijf dagarchieven
van 4 december. Daarmee staat ook de bewijs-/overdrachtscommit van het vorige
blok daadwerkelijk op TEST; deze wordt niet als nieuw bouwresultaat geteld.

De vijf toegelaten beurzen behouden **899 bedrijven**, veertien volledige
weergavesessies van 17 november t/m 4 december en exact twee expliciet
berekende openingen (Parijs en Dublin); oorspronkelijke bewijsstatussen en
ruwe dagkoersen blijven behouden. Live Duitsland: **313 activiteiten / 23
open**, drie bewezen hoofdnoteringen en 336 onbevestigde actuele handelsstatussen.
Milaan blijft 5030/5032 prijsparen en Oslo 3401/3402, beide niet operationeel
openbaar. Bewijs: `research/admission/2026-12-06/issuer-wave6-test-verification.json`. Main, productie, Cloudflare, bevroren
voorspellingen en de vijf bestaande registers zijn ongewijzigd. De aansluitende
bewijs-/overdrachtscommit is geen nieuwe softwarepublicatie en wordt niet
opnieuw gedeployed.

**Eerstvolgende onafhankelijke bouwstap:** ga verder met de 23 resterende
Duitse activiteiten, waaronder DWS (DE000DWS1007), PEH (DE0006201403) en
Deutsche Wohnen (DE000A0HN5C6). Onderscheid echte dienstverlening en
gecontroleerde operationele dochterbedrijven van een passieve
minderheidsportefeuille. Onderzoek gedateerde hoofdnoteringsverklaringen
voor Duitsland, Wenen en Madrid afzonderlijk; beurslidmaatschap is geen
bewezen actuele handel. Neem de herstelde PDF-route mee, zonder deze acht
gevallen opnieuw te onderzoeken. Geen herhaling van Cboe-/rechtenchecks
zonder nieuw bronbewijs; geen nieuwe e-mail. Milaan/Oslo blijven kandidaten
zonder bewezen publieke feedrechten. Artois en Senus en hun twee bestaande
berekende openingen blijven ongewijzigd.

### Acht Duitse bedrijfsbewijzen, gecontroleerde PDF-bronnen en twee identiteitsgevallen

**Inhoudelijk resultaat:** acht aanvullende operationele bedrijfsactiviteiten
zijn aan exacte uitgeversidentiteit en bronbewijs gekoppeld: **SAF-HOLLAND,
Brockhaus Technologies, JDC Group, TRATON, ZEAL Network, Siemens Energy,
GBS Software en CGRE**. Duitsland staat nu op **305/336** bewezen
bedrijfsactiviteiten; **31** blijven open. De 336 kandidaten, drie bewezen
Xetra-hoofdnoteringen en 336 nog onbevestigde actuele handelsstatussen blijven
afzonderlijk geteld. Dit blok maakt geen nieuwe koersfeed openbaar. Wenen
blijft 51 activiteiten / twee hoofdnoteringen; Madrid 108 activiteiten.

**Bronadapter daadwerkelijk uitgebreid:** de bestaande Duitse bedrijfsreview
verwerkt nu ook een uitgevers-PDF als bedrijfsbron, naast de al ondersteunde
PDF als effectenidentiteit. `issuer-pdf-source.mjs` vereist de exacte bron-URL,
oorspronkelijke PDF-bytes, hun SHA-256, een afzonderlijk vastgepinde SHA-256
van de lokaal geëxtraheerde tekst en een geldige ophaaltijd. Een willekeurige
transcriptie, gewijzigd document, andere URL of weggelaten PDF-provenance wordt
geweigerd. De adapter levert uitsluitend bedrijfsbewijs, nooit prijsdata of
publicatierechten. De bestaande automatische collector slaat bewezen
activiteiten over en blijft voor niet-beoordeelde PDF's expliciete extractie
vereisen. Er is geen nieuwe scheduler of publicatieketen.

Vier nieuwe PDF-identiteitsbronnen zijn gecontroleerd: JDC's jaarverslag 2025,
TRATON's jaarverslag 2024, ZEAL's jaarverslag 2025 en CGRE's uitnodiging voor
de vergadering van 29 januari 2026. De drie bedrijfsbronnen in PDF-vorm zijn
JDC 2025, ZEAL 2025 en afzonderlijk TRATON 2025. De documentjaarvelden van de
jaarverslagen beschrijven het verslagjaar, niet een verzonnen publicatiedatum.
TRATON's behouden effectenidentiteit en recentere activiteitenbron zijn ieder
tegen hun eigen document-/teksthash gecontroleerd. De vijf oorspronkelijke
PDF's worden niet publiek overgenomen; beperkte uittreksels, URL's en hashes
staan in `research/admission/frankfurt/issuer-business-wave5-2026-12-06.json`.
ZEAL's uitgeversrapport staat op EQS; de koppeling vanaf de officiële
uitgevers-AGM-pagina is afzonderlijk vastgelegd in
`zeal-issuer-report-origin-2026-12-06.json`.

**Issuer/aandelenklasse daadwerkelijk onderzocht:** TRATON's verslag noemt
gewone aandelen aan toonder en zowel Frankfurt als Stockholm. Dat wordt niet
omgezet in een bewezen primaire MIC en historische reeksen worden niet
samengevoegd. Bewijs: `traton-equity-class-review-2026-12-06.json`.
De Siemens Energy-site verwijst naar Omterra. De actuele officiële
Omterra-aandelenpagina vermeldt exact **DE000ENER6Y0**, terwijl de juridische
uitgever **Siemens Energy AG** blijft; de uitgeversvermelding bevestigt die
naam. De catalogus behoudt ISIN, issuer en juridische naam. Dit is een
merkovergang, geen nieuw bedrijf of reden om historie te verplaatsen.
Bewijs: `siemens-energy-brand-review-2026-12-06.json`.

Brockhaus is gekoppeld aan de daadwerkelijk beschreven IHSE-productie; een
verkochte deelneming wordt niet stilzwijgend als lopende activiteit meegeteld.
GBS is onderbouwd via de gecontroleerde operationele metaalrecyclingdochter
ROSAG. De betalingsactiviteit is als voorbereiding op marktintroductie
beschreven, niet als al bewezen productverkoop. Oude GBS-ISIN's zijn niet
opnieuw toegelaten. CGRE is onderbouwd als vastgoedontwikkelings-/beheerbedrijf.

**Werkelijk behouden bronbewijs:** vijftien gerichte bronbestanden voor deze
afronding zijn opgehaald en individueel verwerkt, waaronder de vijf originele
PDF-documenten. De eerder vastgelegde PDF-fingerprints zijn opnieuw tegen de
originele bestanden bevestigd. Het gaat om afronding van het al begonnen
uitgeversonderzoek; eerdere mislukte of lege bronaanvragen worden niet opnieuw
als een nieuwe oplossing geteld. Metadata en ophaaltijden staan in
`issuer-wave5-source-access-2026-12-06.json`. Alle acht bedrijfsbewijzen zijn
herhaalbaar in de volledige registerreconstructie; geen ruwe prijsdata of
volledige beschrijvingen toegevoegd.

**Validatie/publicatie werkelijk afgerond:** softwarecommit
`6e96cded22971087772f99f350b8021c142e80ba`. `npm test` en `npm run history:test`
slagen lokaal (exit 0). De volledige GitHub-regressie **119**, run
`47643428084`, job `146062766878`, is geslaagd, inclusief herhaling van het
bewaarde grafiekarchief, Parijs-selectiecontrole en **TEST_PUBLICATION_EVIDENCE
READY voor exact deze SHA**. Vervolgens is uitsluitend de bestaande
Render-testservice gepind en eenmalig gepubliceerd: deploy
`dep-dcakc7jrjlhs73aacksg`, werkelijk live op **6 december om 12:27:53 CET**.
Onafhankelijke HTTP-verificatie op **12:28:50 CET** bevestigt de
exacte live SHA, `HISTORY_TEST_PASSED`, READY-inputhashes, alle **28** gewijzigde
bestanden ten opzichte van de vorige live SHA `4ded827` en de vijf dagarchieven
van 4 december. Daarmee zijn ook de nog niet gepubliceerde, eerder gebouwde
Cboe-/bronrechtenmetadata daadwerkelijk op TEST terechtgekomen; dit geeft geen
nieuwe prijsrechten of koersfeedtoelating.

De vijf toegelaten beurzen behouden **899 bedrijven**, veertien volledige
weergavesessies van 17 november t/m 4 december en exact twee expliciet
berekende openingen (Parijs en Dublin); oorspronkelijke bewijsstatussen en
ruwe dagkoersen blijven behouden. Live Duitsland: **305 activiteiten / 31
open**, drie bewezen hoofdnoteringen en 336 onbevestigde actuele handelsstatussen.
Milaan blijft 5030/5032 prijsparen en Oslo 3401/3402, beide niet operationeel
openbaar. Bewijs: `research/admission/2026-12-06/issuer-wave5-test-verification.json`. Main, productie, Cloudflare, bevroren
voorspellingen en de vijf bestaande registers zijn ongewijzigd. De aansluitende
bewijs-/overdrachtscommit is geen nieuwe softwarepublicatie en wordt niet
opnieuw gedeployed.

**Eerstvolgende onafhankelijke bouwstap:** ga verder met de 31 resterende
Duitse activiteiten, te beginnen met **Bilfinger (DE0005909006), E.ON
(DE000ENAG999) en Uniper (DE000UNSE026)**. Zoek voor elk exact-ISIN
uitgeversbewijs en operationele activiteit; beoordeel gedateerde hoofdnotering
en actuele handel afzonderlijk. Ga daarnaast door met bronvaste
hoofdnoteringsverklaringen voor Duitsland, Wenen en Madrid. Neem de nieuwe
PDF-adapter mee voor officiële documenten
achter lege IR-pagina's. Milaan/Oslo's bronrechtencontrole blijft extern
afhankelijk; herhaal niet de al vastgelegde dertien voorwaardenaanvragen of
de twee lege Cboe-referenties zonder nieuw bronbewijs. MARK/VARV/KOG zijn in
dit bedrijvenblok niet opnieuw onderzocht. Artois en Senus en hun twee
bestaande berekende openingen blijven ongewijzigd.

### Milaan/Oslo: alternatieve bronnen en kosteloze vrijstellingsroute uitgewerkt

**Werkelijke uitkomst:** er is een concreet kosteloos EOD-spoor gevonden bij
Cboe en de Euronext-aanvraag is daadwerkelijk gericht aangevuld. **Milaan en
Oslo zijn hiermee nog niet publiek als koersfeed toegelaten.** Geen ontvangen
schriftelijke goedkeuring, ondertekende EMDA of volledige kosteloze alternatieve
bron voor officiële hoofdmarktprijzen én blijvend publiek historisch archief is
vastgesteld. De gebruiker wil hier zelfstandig verder werken; de onderbroken
bronrechtenopdracht is hervat in deze chat.

**Daadwerkelijk bronwerk:** dertien gerichte bronaanvragen, tien afzonderlijke
voorwaarden-/productbeoordelingen en vier herhaalbare catalogusprojecties
tegen twee daadwerkelijk ontvangen Cboe-referentieantwoorden. De twee CSV's
zijn HTTP 200 maar bevatten alleen datumregel en kolomkoppen. Daardoor zijn
360 Milanese en 244 Oslose bedrijven in deze alternatieve proef **niet
beoordeelbaar**. Dit is geen bewijs dat ze ontbreken en geen dekking van nul
of honderd procent. Referentieprijzen of een gelijk ISIN/MIC worden niet als
officiële openings-/slotkoersen behandeld.

Cboe's op de actuele Europese documentatiepagina gelinkte policy van
1 augustus 2026 vermeldt op pagina 11 een afzonderlijke EOD-distributie-
uitzondering zonder vergoeding of Data Agreement. De historische en vertraagde
routes hebben andere voorwaarden. Dit is een bruikbaar gratis spoor, maar nog
geen geleverde veertiendaagse reeks met officiële Milaan-/Oslo-hoofdmarktprijzen.
De Cboe-informatie is niet gebruikt om Euronext-prijzen of historische
herpublicatie automatisch toe te laten. Het nieuwe `cboe-reference-review.mjs`
controleert bronbytes, datum, schema, valuta en unieke identiteit, bewaart
onbekende dekking als onbekend en maakt nooit koerskaarsen uit referentievelden.

Twelve Data noemt zowel Italië/MTAA als Noorwegen/XOSL expliciet bij EOD-markten
die een licentie vereisen of niet ondersteund zijn; dat is geen bevestigde
kant-en-klare vervanging. EODHD vereist een commerciële licentie voor
websiteweergave. Marketstacks gratis pakket vermeldt niet-commercieel gebruik
en 100 aanvragen per maand. Yahoo's actuele IE/EN-voorwaarden verlangen
voorafgaande toestemming voor geautomatiseerde verzameling. Stooq gaf HTTP 403;
er is niets omzeild. De Borsa Italiana-servicevoorwaarden leverden geen aparte
publieke feed-/archiefgoedkeuring op. De huidige Euronext-vertraagde-bestands-
voorwaarden zijn niet gelijkgesteld aan toestemming voor historische AJAX.

**Werkelijk verzonden:** een aanvullende informatievraag aan Euronext in de
reeds door de gebruiker geautoriseerde mailthread, over alle geselecteerde
Milanese en Oslose deelmarkten, dagelijkse officiële opening/slot, minimaal
veertien beursdagen, blijvende publieke historie, eventueel publicatie na
middernacht, afgeleide prijsreferenties en analyses, alle kosten nul en
rapportage-/contractverplichtingen. Verzendstatus `SENT` is bevestigd.
Er is **geen** vrijstellingsformulier ondertekend of ingediend, geen overeenkomst
aangegaan en geen betaald product besteld. Een uitgaande aanvraag telt nooit
als verleend recht. De gerichte inkomende Euronext-mailzoekactie op dit
controlemoment leverde geen antwoord op.

**Bewijs:** `research/admission/2026-12-06/source-resolution/README.md`,
`source-route-decisions.json`, `cboe-reference-probe.json`, de twee ongewijzigde
kopregel-CSV's en `euronext-information-request.json` bevatten beslissingen,
bronnen, tijden, bronhashes en bevestigde aanvraagstatus. De originele volledige
voorwaarden, PDF's en HTML worden niet publiek overgenomen; alleen korte
uittreksels en metadata. De probe is herhaalbaar zonder netwerkaanvragen.

**Validatie en livegang:** gerichte bron-/CSV-regressie geslaagd; de volledige
lokale `npm test` is geslaagd. De volledige [GitHub-regressie #117](https://github.com/maartendubois1975/Koersplein/actions/runs/47619552970)
is eveneens geslaagd voor exact commit `88ff3ef383f999974b6002bde1c4127160cef377`,
inclusief de nieuwe bronproef, historiecontrole en `TEST_PUBLICATION_EVIDENCE READY`.
Deze READY-uitkomst betreft de vijf bestaande beurzen en verleent geen nieuwe
bronrechten voor Milaan/Oslo. Bewijs staat in
`research/admission/2026-12-06/source-resolution/regression-evidence.json`.
Er is geen nieuwe testsitepublicatie uitgevoerd.
De laatst daadwerkelijk geverifieerde live software-SHA blijft
`4ded827371ca702c75539c9e2c25d57e045c7982`, met livebewijs `cff2a8c` en
verificatie op 6 december om 07:28:52 CET. De vijf operationele registers,
hun veertiendaagse weergave en twee berekende openingen, alle bestaande
kandidaatarchieven, voorspellingen en scheduler zijn ongewijzigd.

**Eerstvolgende onafhankelijke stap:** beoordeel een daadwerkelijk nieuw
Euronext-antwoord op precieze markt-, bron-, archief- en kostenscope; geen
EMDA tekenen om alleen een antwoord te verkrijgen. Vervolg de Cboe-route pas
bij een bruikbare officiële referentie/EOD-bestandsroute met nieuwe inhoud;
herhaal deze twee lege snapshots en dezelfde dertien voorwaardenaanvragen niet
als nieuw inhoudelijk werk. Toets primaire koersvenue en historische reeksen
voordat een bron als vervanging wordt gebruikt. Zolang deze bronkeuze extern
afhankelijk blijft, kunnen de 39 onbewezen Duitse bedrijfsactiviteiten en
Europese hoofdnoteringsbewijzen onafhankelijk verder worden uitgewerkt.

### Nieuw bouwblok: twee berekende openingen, acht Duitse bedrijfsbewijzen

**Uitkomst van de expliciete gebruikersopdracht van 6 december:** de twee
bekende ontbrekende openingen zijn aangevuld in de koersweergave:

| Effect | Beursdag | Berekende opening | Gebruikte vorige beursdag |
| --- | --- | ---: | --- |
| Artois, FR0000076952 / XPAR | 23 november 2026 | € 8.550 | 20 november: officiële slotreferentie € 8.550 |
| Senus, IE000O0F49R3 / XACD binnen Dublin | 1 december 2026 | € 6,15 | 30 november: weergegeven doorgeschoven slot € 6,15 |

Senus' vorige dag bevat zelf een doorgeschoven laatst bevestigd slot van
18 mei; het is geen bewezen uitgevoerde slottransactie op 30 november.
Beide aanvullingen heten **berekende opening**. De originele dagbestanden,
bron-/transactiestatus en bevroren modelinvoer zijn ongewijzigd. De afzonderlijke
berekeningsregels zijn gekoppeld aan exacte ISIN, venue, datum, valuta,
doelstatus en SHA-256 van het oorspronkelijke én vorige dagbestand.
De omgekeerde gebruikersregel (ontbrekend slot = bekende opening dezelfde dag)
is ondersteund en getest; er is hier geen derde prijs aangevuld.

De bestaande markt- en aandeelpagina tonen de aanvullingen bij de betreffende
datum. De statuspagina onderscheidt berekende paren van bronbewezen paren.
Het venster **17 november t/m 4 december** heeft voor alle vijf operationele
beurzen nu **14/14 dagen met weergegeven opening en slot**: Amsterdam
1.114/1.114, Brussel 1.470/1.470, Lissabon 476/476, Parijs 9.296/9.296
(één berekend) en Dublin 214/214 (één berekend). De twee oorspronkelijke
openingsbewijshiaten blijven apart geregistreerd. Er zijn geen nieuwe echte
transactiekaarsen of fictieve volumes gemaakt. Artois en Senus zijn niet
opnieuw extern onderzocht.

**Onafhankelijke Europese registerbouw:** acht nieuwe bedrijfsactiviteiten
zijn aan eigen uitgeversbronnen met exact ISIN gekoppeld: Nürnberger,
Branicks, Pentixapharm, RCM, MPC Oceanic, Pyramid, Ascory Bank en Deutsche
Konsum Real Estate. Duitsland heeft nu **297/336** bewezen operationele
bedrijfsactiviteiten; **39** blijven open. Drie hoofdnoteringen blijven bewezen,
333 hoofdnoteringen en 336 actuele handelsstatussen blijven afzonderlijke
toelatingsvragen. Geen kandidaat is door deze activiteitstoets als koersfeed
toegelaten. Wenen blijft 51 activiteiten / twee hoofdnoteringen en Madrid
108 activiteiten. De bestaande vijf registers bevatten ongewijzigd 899 bedrijven.

Branicks' eigen kapitaaltabel onderscheidt **DE000A1X3XX4** (83.565.510
stukken) en **DE000A41YEE3** (647.607 stukken). De aanvullende lijn is niet
als bedrijf toegevoegd en koershistorie is niet samengevoegd. Pyramid is
uitsluitend aan huidig ISIN DE000A41YDL0 gekoppeld; Ascory aan huidig ISIN
DE000A40ZUV2 en bestaand LEI. Geen oude ISIN-historie is aangeplakt.
Pentixapharms ontwikkeling is als klinisch onderzoek beschreven; geen
claim van bewezen werkzaamheid of producttoelating.

**Bronbewijs en beperkingen:** 29 gerichte uitgevers-/Nasdaq-bronaanvragen
zijn daadwerkelijk uitgevoerd. Twee HTTP-503-bronnen en drie lege zichtbare
pagina's zijn geïsoleerd en leveren geen bedrijfsbewijs. Bewijs en beperkte
uittreksels staan in `research/admission/frankfurt/issuer-business-wave4-2026-12-06.json`,
`issuer-wave4-source-access-2026-12-06.json` en
`branicks-equity-lines-review-2026-12-06.json`. Nasdaq documenteert afzonderlijke
productrechten en een Data Link-account met bestandsabonnementen. Die
productpagina is dus geen onbeveiligde kosteloze referentie-download;
`research/admission/nordic/reference-source-review-2026-12-06.json` legt dit
vast zonder nieuwe bron-/prijs-/archiefrechten toe te kennen. Dit blokkeert
onafhankelijk uitgeversonderzoek niet. Milaan en Oslo blijven onderzoeksarchieven
met respectievelijk 5.030/5.032 en 3.401/3.402 paren; MARK, VARV en KOG
zijn in dit blok niet opnieuw onderzocht of aangevuld.

**Validatie en livegang:** volledige lokale `npm test` geslaagd, inclusief
nieuwe bedrijfsbewijzen, exacte registerreplay, beide marktweergaven, beide
berekeningsrichtingen, behoud van bron-/modelstatus en publicatiehashbewaking.
De uitgebreide afzonderlijke publicatietest slaagt ook bij doelbewust gewijzigde
berekeningsbytes: lokale en live verificatie weigeren die wijziging.
`npm run history:test` is eveneens volledig geslaagd. De volledige
[GitHub-regressie #115](https://github.com/maartendubois1975/Koersplein/actions/runs/47617506492)
is geslaagd met `TEST_PUBLICATION_EVIDENCE READY` voor exact softwarecommit
`4ded827371ca702c75539c9e2c25d57e045c7982`, inclusief SHA-256 van de
berekende-prijzenregels. Render-testdeploy `dep-dcafvbnlk1mc73a4paq0`
is daadwerkelijk live gegaan op **6 december 2026 om 07:27:15 CET**.
Onafhankelijke liveverificatie afgerond om **07:28:52 CET**: live SHA,
`HISTORY_TEST_PASSED`, READY-invoerhashes, alle vijf dagbestanden en
vijf bijbehorende archiefbestanden voor **4 december** kloppen, samen
**899 toegelaten bedrijven**. Alle **27 gewijzigde bestanden** zijn bytegetrouw
met deze softwarecommit vergeleken. Ook de vier oorspronkelijke doel- en
voorgaande dagarchieven voor Artois en Senus zijn live tegen hun vastgepinde
hashes gecontroleerd; beide berekende openingen zijn daaruit herhaald.
De live status bevestigt vijf volledige veertiendaagse weergavevensters,
twee afzonderlijke bronbewijshiaten en Duitsland 297/336 bedrijfsactiviteiten.
Volledig bewijs staat in
`research/admission/2026-12-06/calculated-prices-issuer-wave4-test-verification.json`.
De volgende checkpoint-/bewijscommit is documentatie; de live software-SHA
blijft de hierboven genoemde. De Euronext-rechtenaanvraag is aantoonbaar op
**5 december 2026 om 06:19 CET** verzonden. Een gerichte lezing van die thread
en zoekactie naar inkomende Euronext-mail levert op dit controlemoment nog
geen antwoord op. Er is geen nieuwe mail verstuurd en er zijn geen rechten
verruimd op grond van de aanvraag.

**Eerstvolgende onafhankelijke bouwstap:** ga verder met de 39 onbewezen Duitse
bedrijfsactiviteiten en expliciete hoofdmarktverklaringen voor Duitsland,
Wenen en Madrid; verzamel publieke gratis Scandinavische uitgeversidentiteit
zonder de abonnementsroute als gratis adapter te behandelen. Laat de
bestaande dagroute nieuwe Milaan/Oslo-dagen opslaan. Open kandidaatprijsgevallen
alleen vervolgen met passend nieuw transactiebewijs of een broncorrectie.

### Veertiendaagse koersdekking: 140 openingsreferenties hersteld; bestaande dagroute uitgebreid

**Inhoudelijk resultaat:** voor Milaan en Oslo zijn **140 ontbrekende
openingsreferenties** voor **3 en 4 december 2026** onderbouwd en met de
bestaande archiefversleuteling opgeslagen. Het gaat om het vorige officiële
slot als expliciete referentieopening op een bewezen dag zonder handel,
naast het officiële dagslot; nooit om een verzonnen uitgevoerde opening.
De oorspronkelijke dagreviews en versleutelde archieven zijn ongewijzigd.
De vier aanvullingen zijn aan hun exacte oorspronkelijke reviewhash en
registerhash verbonden. Geen openbare kandidaatprijzen of bronrechten toegevoegd.

De nieuwe veertiendaagse kandidaatprojectie combineert het behouden
historische onderzoek met de nieuwe dagarchieven en afzonderlijke bewijzen.
Zij loopt op deze peildatum van **17 november t/m 4 december 2026** en telt
alleen de bewezen actuele ISIN/venue-lijn, binnen de noteringsgrenzen:

| Markt | Dagen opgeslagen | Dagen volledig | Openings-/slotparen | Nog open |
| --- | ---: | ---: | ---: | ---: |
| Amsterdam | 14 | 14 | 1.114 / 1.114 | 0 |
| Brussel | 14 | 14 | 1.470 / 1.470 | 0 |
| Lissabon | 14 | 14 | 476 / 476 | 0 |
| Parijs | 14 | 13 | 9.295 / 9.296 | 1 |
| Dublin | 14 | 13 | 213 / 214 | 1 |
| Milaan, onderzoeksarchief | 14 | 13 | 5.030 / 5.032 | 2 |
| Oslo, onderzoeksarchief | 14 | 13 | 3.401 / 3.402 | 1 |

Deze paren omvatten herkenbaar gelabelde prijsreferenties zonder handel;
zij betekenen geen volledige OHLCV-reeks of openbare toelating van Milaan/Oslo.
Binnen dit venster heeft Milaan 729 referentieparen en Oslo 140. De zes
behouden aanvullende prijsparen met onbevestigd volume blijven afzonderlijk
geteld en worden niet als volledig bewezen transactiekaarsen voorgesteld.
Beëindigde ESIGM en perioden vóór bewezen nieuwe noteringen tellen niet mee
als ontbrekende koersdagen. De kandidaatvensters staan nu ook op de bestaande
statuspagina, inclusief de concrete resterende regels en publicatieblokkade.

**Daadwerkelijk bronwerk:** voor 101 verschillende Milanese/Oslose effecten
zijn 202 gerichte historische-/quoteaanvragen uitgevoerd. Iedere nieuwe
referentie verbindt twee aaneengesloten officiële beursdagen aan exact
ISIN, venue en valuta, ongecorrigeerde prijzen, ongewijzigde bronbytes en
het al behouden bewijs van afwezige handel. Alle 140 doelen zijn gelukt:
Milaan 51 op 3 december en 63 op 4 december; Oslo respectievelijk 9 en 17.
Een gewijzigde referentie, ontbrekende vorige dag, dubbele regel, afwijkende
valuta/identiteit of aangepaste prijsbasis levert geen opening op. De huidige
bronbytes blijven buiten de publieke checkout; bronhashes, tijden en
beslissingen staan in
`research/admission/2026-12-06/rolling-opening-recovery.json`.
De verzegelde waarden en uitsluitend prijsvrije metadata staan in de vier
`*-opening-references.json`-aanvullingen onder `research/admission/daily/`.

**Vaste verwerking verbeterd:** de bestaande kandidaatcollector vraagt nu
in dezelfde historische bronaanvraag ook de onmiddellijk vorige beursdag
op. Het bestaande reviewpad controleert de dagregels, en hetzelfde
versleutelde dagarchief bewaart voortaan ook een bewezen referentieopening.
Prijsvrije `openingReferenceListings` houden de dekking controleerbaar.
Er zijn **geen extra netwerkverzoeken per effect**, geen nieuwe scheduler
en geen tweede publicatieketen. Ontbrekend bewijs blijft een expliciet gat;
eerder opgeslagen dagarchieven worden niet herschreven. De nieuwe
`candidate-price-reference-core.mjs`, `candidate-opening-reference.mjs` en
`candidate-recent-coverage.mjs` delen de kalenderlogica, scheiden prijzen van
metadata en verifiëren de exact vastgepinde historische onderzoeksbronnen.
De historische provider ondersteunt optioneel het bewaren van originele
bronbytes voor private controle; de bestaande standaarduitvoer blijft hetzelfde.

**Werkelijke beperkingen:** MARK (IT0005670960) en VARV (IT0005568461)
missen op **19 november** nog een uitgevoerde opening. Beide officiële
historische reeksen zijn gericht opnieuw opgehaald; zij tonen nog steeds
een slot en positief volume zonder opening. Er is geen broncorrectie gevonden
en geen prijs ingevuld. Oslo KOG (NO0013536151) op **3 december** blijft een
apart bron-/transactiedefinitiegeval: het oorspronkelijke onderzoek noemt een
hercontrole, maar de hier beschikbare bewaarde review levert nog geen
onafhankelijk herhaalbare aanvullende prijsbevestiging. Dit wordt niet op
basis van een oude tekst als opgelost geteld. Artois 23 november en Senus
1 december blijven hun bekende openingshiaten; ze zijn niet opnieuw onderzocht.

Het vorige inhoudelijke bouwblok staat op softwarecommit
`12d2a1622fcbb318119edf31741496305f88cddc`; de volledige
[GitHub-regressie #112](https://github.com/maartendubois1975/Koersplein/actions/runs/47602778721)
is geslaagd met exact `TEST_PUBLICATION_EVIDENCE READY`. Dit blok is niet
apart gepubliceerd: het werk is doorgezet met deze koersverbeteringen.
De dertien Duitse bedrijfsbewijzen, Erste-hoofdmarkt en PDF-/aandelenklasse-
controles blijven inhoudelijk behouden. Duitsland 289/336 activiteiten,
Wenen 51/51 activiteiten en twee hoofdnoteringen, Madrid 108/108 activiteiten.

**Validatie/publicatie van het uitgebreide bouwblok:** de volledige lokale
`npm test` en `npm run history:test` én de volledige
[GitHub-regressie #113](https://github.com/maartendubois1975/Koersplein/actions/runs/47615465784)
zijn geslaagd. `TEST_PUBLICATION_EVIDENCE READY` geldt voor exact
softwarecommit `61e2c834436f119b0e1bb76ba41ce89625c7dd91`.
Render-testdeploy `dep-dcafjgnlk1mc73a3hho0` is daadwerkelijk live gegaan op
**6 december 2026 om 07:01:49 CET**. Onafhankelijke verificatie afgerond om
**07:02:28 CET**: live SHA, `HISTORY_TEST_PASSED`, READY-invoerhashes,
alle vijf dagbestanden en vijf bijbehorende archiefbestanden voor **4 december**
kloppen, samen **899 toegelaten bedrijven**. Daarnaast zijn **alle 40 gewijzigde
bestanden sinds de vorige geverifieerde live softwareversie** bytegetrouw
vergeleken met de exacte nieuwe commit, inclusief het eerdere bedrijvenblok.
De live status toont de hierboven vermelde zeven veertiendaagse vensters,
140 verzegelde referentieopeningen en de drie kandidaatprijsgevallen.
Het volledige CI-/deploy-/livebewijs staat in
`research/admission/2026-12-06/rolling-history-test-verification.json`.
De daaropvolgende checkpoint-/bewijscommit is alleen documentatie;
de werkelijk geverifieerde live software-SHA blijft de hierboven genoemde.

**Eerste onafhankelijke vervolg:** bewaar de nieuwe openingsreferenties in
de eerstvolgende bestaande dagrun en onderzoek KOG's aanvullende prijsbewijs
met werkelijk herhaalbare transactiebron. MARK/VARV alleen verder met passend
openings-/transactiebewijs of een broncorrectie. Voor overige Europese markten
zijn bewezen hoofdnoteringen en passende kosteloze bron-/archiefrechten
nodig: het aantal bedrijfsactiviteiten is geen koersfeedtoelating. Blijf
onafhankelijk doorwerken aan de 47 Duitse bedrijfsgevallen en primaire MICs
Wenen 49, Madrid 108 en Duitsland 333. Milaan/Oslo-koerspublicatie blijft
rechtstreeks afhankelijk van rechtenbewijs. Europa is nog niet volledig af.
Main, productie, Cloudflare en bevroren voorspellingen blijven onaangetast.

### Dertien Duitse bedrijfsgevallen afgerond; Erste-hoofdmarkt en PDF-effectenbewijs aangesloten

**Inhoudelijk resultaat:** Duitsland telt nog steeds **336 kandidaten**, nu
**289 bewezen bedrijfsactiviteiten** (was 276) en **47 open bedrijfsgevallen**.
De drie bewezen Xetra-hoofdmarkten, 333 open hoofdnoteringen, 336 onbewezen
actuele handelsstatussen en de afzonderlijke PEH-identificatiehiaten blijven
ongewijzigd. Wenen blijft op **51 operationele kandidaten** en heeft nu
**twee bewezen hoofdnoteringen**, met **49 hoofdnoteringen open**. Madrid
blijft op 108 operationele kandidaten en 108 open hoofdnoteringen. Geen
nieuwe koersfeed, bronrechten of automatische collectie zijn geactiveerd.

De nieuwe Duitse beoordelingen betreffen **Sartorius, Deutsche Pfandbriefbank,
SNP, DEMIRE, Mutares, flatexDEGIRO, Cantourage, innoscripta, mVISE, CHAPTERS
Group, audius, STEICO en HAMBORNER**. Elke activiteit is verbonden aan
exact ISIN-/uitgeversbewijs en de beoordeelde officiële uitgeversdomeinfamilie.
Mutares, mVISE en CHAPTERS zijn als groepen met concrete operationele
dochters beoordeeld, niet op alleen een deelnemingslabel. DEMIRE en
HAMBORNER beschrijven actieve vastgoedexploitatie/huurinkomsten; een REIT-AG
wordt niet met een beleggingsfonds gelijkgesteld. De oude financiële
vergelijkingscijfers op DEMIRE's profiel zijn niet als resultaten over 2026
gebruikt. Cantourage's eigen productieproces en flatexDEGIRO's
brokeragediensten zijn bedrijfsbewijs, geen farmaceutische werkzaamheidsclaim
of rechten voor het doorgeven van koersen.

De bestaande uitgeversadapter verwerkt nu ook **twee individueel beoordeelde
PDF-effectenreferenties**: STEICO's officiële bericht van 28 april 2026 en
HAMBORNER's presentatie van december 2026. Originele PDF-bytes en de exacte
`pdftotext -layout`-extractie hebben afzonderlijke vastgepinde SHA-256-hashes.
De ISIN-pagina's zijn visueel gecontroleerd (STEICO pagina 1; HAMBORNER
pagina 34). Losse transcripties, andere documenten, gewijzigde extracties
of vervalste datums worden geweigerd. De gewone netwerkcollectie markeert
PDF-identiteiten als `PDF_AUTHORITY_REQUIRES_REVIEWED_EXTRACTION`; zij
behandelt een PDF nooit als HTML en keurt geen bron zelfstandig goed.
De activiteiten zelf komen uit de afzonderlijke actuele HTML-bedrijfspagina's.
De domeinbinding ondersteunt daarnaast het beoordeelde `ir.`-subdomein,
zodat Mutares' effectenpagina en de groepspagina correct verbonden zijn;
onverwante domeinen blijven geweigerd.

**Erste Group Bank AG** benoemt Wenen expliciet als hoofdbeurs in het
officiële online jaarverslag **over 2025**. De actuele uitgeverspagina
koppelt de gewone aandelen aan **AT0000652011**; het actuele officiële
beursprofiel bevestigt dezelfde ISIN en **EBS**. De nieuwe
`european-primary-declaration.mjs` bewaart deze drie afzonderlijke bronhashes,
de expliciete verklaring en verslagperiode **31 december 2025**. Dat het
aandeel ook in Praag en Boekarest wordt verhandeld is geen tweede primaire
toelating. Een lijst van handelsplaatsen, een introductiedatum, ADR of
indexlidmaatschap volstaat nooit als hoofdmarktverklaring. De historische
verklaring wordt niet omgezet in actueel handels- of publicatierechtenbewijs.

**Sartorius** heeft twee afzonderlijke klassen: gewone **DE0007165607 / SRT**
en preferente **DE0007165631 / SRT3**. De kandidaat blijft uitsluitend de
gewone lijn. De tabel en beslissing zijn apart vastgelegd; geen toelating
van de preferente lijn, geen hoofdnotering afgeleid uit de index en geen
samenvoeging van koersreeksen.

**Bronherstel en geïsoleerde blokkades:** 67 daadwerkelijke bronaanvragen
zijn met URL, ophaalbewijs of concrete fout vastgelegd. De huidige SNP-,
audius-, innoscripta-, CHAPTERS- en flatexDEGIRO-routes zijn gevonden. De
oude mVISE-route leidt naar het eigen groepsportaal met exacte ISIN en
benoemde operationele dochters. Een oude externe koerslink noemt nog
DE0006204589; die is niet als identiteits- of handelsbewijs gebruikt. De eigen
effectentabel noemt de kandidaat-ISIN DE000A0KE043. CHAPTERS noemt ook een
extra financieringslijn DE000A4DFK32; die is niet toegevoegd of met de
bestaande kandidaat DE0006618309 samengevoegd. Bij Westwing, MAX Automation en ZEAL is
HTTP 200 met een lege zichtbare body expliciet géén effecten- of bedrijfsbewijs.
Bilfinger gaf 503; E.ON, Uniper en TIN INN 403. Siemens Energy verwijst naar
`omterra.com`, CECONOMY naar `ceconomy-mms.com` en DWS naar
`group.deutsche-am.com`; deze domein-/naamwijzigingen vragen afzonderlijk
uitgevers-/effectenbewijs en zijn niet stilzwijgend toegelaten. TRATON's
opgehaalde IR-body bevat geen zichtbare exacte ISIN. Andere bedrijven gingen
zonder deze afhankelijke onderdelen verder.

Bronbewijs: `research/admission/frankfurt/issuer-business-wave3-2026-12-06.json`,
`issuer-wave3-source-access-2026-12-06.json`,
`sartorius-equity-class-review-2026-12-06.json` en
`research/admission/vienna/erste-primary-review-2026-12-06.json`.
Er zijn uitsluitend beslissingen en bronmetadata vastgelegd, geen ruwe
bronpagina's, originele PDF's of overgenomen prijsgegevens. De volledige
historische profiel- en selectieproeven blijven behouden en spelen de
nieuwe besluiten daarna opnieuw af.

**Validatie/publicatie van dit bouwblok:** de volledige lokale `npm test` en
`npm run history:test` zijn geslaagd, inclusief PDF-vervalsing/extractiedrift,
domeinbinding, aandelenklassen, Erste-hoofdmarkt en historische selectie.
GitHub-regressie en exacte testpublicatie worden na uitvoering vastgelegd.
Laatst geverifieerde live software-SHA blijft voorlopig
`f2d2415bd01c5a31104276dc7627ac8c86444633` uit het vorige bouwblok.

**Eerste onafhankelijke vervolg:** actuele uitgeversbewijzen voor de **47**
resterende Duitse bedrijfsgevallen, specifieke primaire MIC-bewijzen voor
Wenen **49**, Madrid **108** en Duitsland **333**. Behandel de nieuw gevonden
domein-/naamwijzigingen afzonderlijk; herhaal geen afgeronde activiteit om een
lege of geblokkeerde bron te omzeilen. PEH, BayWa-selectie en AGROB-hoofdmarkt
blijven onafhankelijke gevallen. Milaan/Oslo-rechten blijven afzonderlijk.
De vijf operationele registers, dagarchieven en bevroren voorspellingen zijn
inhoudelijk onaangetast. Artois/Senus zijn niet opnieuw onderzocht. Geen
nieuwe scheduler, publicatieketen, betaalde bron of externe mail.

### Wenen en Madrid: bedrijfsselectie onderbouwd; 18 Duitse activiteiten, hoofdmarkt en segmenthistorie

**Inhoudelijk resultaat:** Wenen telt nu **51 kandidaten met 51 bewezen
bedrijfsactiviteiten**; Madrid **108 kandidaten met 108 bewezen activiteiten**.
Er zijn binnen deze selecties geen open bedrijfsgevallen meer. Dit is geen
volledige beurs- of koersfeedtoelating: Wenen heeft nog 50 open hoofdnoteringen,
Madrid 108, en beide hebben onbewezen publicatierechten en geen koersadapter.
Duitsland blijft op **336 kandidaten**, nu met **276 bewezen activiteiten**
(was 258), **60 open bedrijfsgevallen**, **drie expliciete Xetra-hoofdmarkten**
(was twee), 333 open hoofdnoteringen en 336 onbewezen actuele handelsstatussen.
Geen nieuwe koersfeed, automatische collectie of prijsrechten zijn geactiveerd.

**Burgenland Holding** is uitgesloten van de operationele selectie. Het
halfjaarverslag per 31 maart 2026 onderscheidt de holding met 49% in Burgenland
Energie van de afzonderlijke operationele energieonderneming. De holding
rapporteert geen eigen medewerkers en inkomsten uit deelnemingen en rente.
De bedragen van de energieonderneming worden niet als omzet van de holding
gebruikt. **Pescanova, S.A.** is eveneens uitgesloten: het eigen Q3-verslag
(juni–augustus 2026, gepubliceerd 24 oktober) rapporteert geen verkopen,
steun onder de oude splitsingsovereenkomsten en nog **0,08%** in Nueva
Pescanova. De oudere 0,34%- en 0,21%-percentages in dezelfde presentatie zijn
historische stappen, niet de actuele verhouding. De visactiviteiten van Nueva
Pescanova worden niet toegeschreven aan de beursgenoteerde oude entiteit.
Dit is bedrijfsselectie, geen delisting of oordeel over financiële gezondheid.

`issuer-financial-holding-review.mjs` bindt beide afzonderlijke beslissingen
naar exacte originele PDF- en extractiehashes, uitgever, verslagperiode en
beslissingsspecifieke feiten. Relevante pagina's zijn visueel gecontroleerd.
Bij Pescanova koppelt het officiële BME-bedrijfsrecord de exacte juridische
naam, hoofd-ISIN en issuer-code aan de identieke uitgeverstitel van de
CNMV-indiening. De CNMV-overzichtspagina gaf HTTP 500; de oorspronkelijke
regulator-PDF en het BME-identiteitsrecord zijn wel daadwerkelijk opgehaald.
Geen omzet of een minderheidsbelang alleen is nooit een automatische
uitsluitingsregel. De oorspronkelijke kandidaatrecords en beslissingen blijven
bewaard in afzonderlijke uitsluitingsdossiers.

**Emerald Horizon** is als ontwikkelbedrijf bevestigd: actuele uitgeversinformatie
beschrijft onderzoek in Graz en prototypeontwikkeling van opslag- en
acceleratorgedreven energiesystemen. De exacte Weense ISIN/ticker en de
uitgeverswebsite zijn via de bestaande beursmodule verbonden. De officiële
FFG-database bevestigt aanvullende CALstore-onderzoeksactiviteit. De daar
vermelde projectperiode eindigt op **30 september 2026** en blijft daarom
historisch onderzoeksbewijs; de nog getoonde status 'laufend' bewijst geen
lopende subsidie in december. Commerciële beschikbaarheid, technische
prestaties, financiële verwachtingen en de hoofdnotering zijn niet bevestigd.

De achttien nieuwe Duitse uitgeversdossiers betreffen **B+S Banksysteme,
Adtran Networks, Schweizer Electronic, 3U, artec, HMS Bergbau, NanoRepro,
Deutsche EuroShop, Daldrup, Nynomic, Delignit, Deutsche Rohstoff, HELLA,
Ernst Russ, Pyrum, KAP, Dierig en Blue Cap**. De bestaande onderzoeksadapter
bindt iedere activiteit aan exact ISIN-/uitgeversbewijs en bewaart alleen
relevante metadata, bronhashes en maximaal 25 woorden bewijs per bron.
Blue Cap's dochtertabel verbindt meerderheidseigendom expliciet met productie;
EuroShop's actuele huurinkomsten onderbouwen vastgoedexploitatie. Ernst Russ
wordt als huidige scheepseigenaar/charteronderneming onderscheiden van zijn
oude fondsenbedrijf. De 258 reeds bevestigde activiteiten zijn niet opnieuw
onderzocht. Geblokkeerde onderdelen bleven geïsoleerd: SAF-HOLLAND HTTP 503;
JDC geen zichtbare exacte ISIN in de opgehaalde effectenpagina.
Adtran en HELLA hadden oude 404/410-bedrijfspaden; de actuele rechtstreeks
gekoppelde bedrijfsroutes zijn gevonden en het brononderzoek is afgerond.

**TAKKT** benoemt Xetra expliciet als belangrijkste handelsmarkt in zijn
jaarverslag over 2025. De PDF is opgehaald, gehasht, tekstueel én visueel
gecontroleerd en aan de actuele officiële DE0007446007-effectenpagina gekoppeld.
De hoofdmarktadapter ondersteunt nu ook deze exact beoordeelde PDF/extractie-
combinatie. Een losse transcriptie of afwijkend document kan niet worden
gebruikt. De verslagperiode blijft 31 december 2025, nooit huidig handelsbewijs.

**BMW** heeft de conversie van preferente naar gewone aandelen en de laatste
handelsdag van de preferente aandelen op **30 juni 2026** vastgelegd.
DE0005190003 blijft de gewone kandidaatklasse; uit deze bron wordt geen
voorganger-ISIN verzonnen. De aandelenklasseadapter verwerkt dit zonder
koersreeksen samen te voegen. **3U** is op **2 december 2026** van Prime
Standard naar Scale gegaan; het verouderde kandidaatlabel is gecorrigeerd.
**Schweizer** ging op **30 september 2026** van General Standard naar Scale;
het al juiste Scale-label krijgt nu gedateerd bronbewijs. De laatste dag in
het oude segment is nadrukkelijk geen delisting van de uitgever of bewijs
van actuele handel. De oude Schweizer-nieuwsroute verwees naar een
nieuwsoverzicht; de echte nieuwe artikelroute is gevonden en geverifieerd.

Nieuw bronbewijs staat in de betreffende mappen onder `research/admission/`:
Duitsland: `issuer-business-wave2-2026-12-06.json`, `issuer-wave2-source-access-2026-12-06.json`,
`takkt-primary-review-2026-12-06.json`, `bmw-share-class-review-2026-12-06.json`,
`segment-transfer-review-2026-12-06.json`; Wenen: `emerald-business-review-2026-12-06.json`;
Wenen en Madrid ieder: `financial-holding-review-2026-12-06.json` en
`excluded-financial-holding-2026-12-06.json`. Historische volledige profielreviews
worden voortaan met een gedeelde testfixture inclusief alle oorspronkelijke
gevallen herhaald, waarna de latere besluiten worden toegepast. Geen stille
verwijdering van oude brongevallen om regressies passend te maken.

**Validatie/publicatie:** de volledige lokale `npm test` en `npm run history:test`
én de volledige [GitHub-regressie #110](https://github.com/maartendubois1975/Koersplein/actions/runs/47598896645)
zijn geslaagd. `TEST_PUBLICATION_EVIDENCE READY` is vastgelegd voor exact
softwarecommit `f2d2415bd01c5a31104276dc7627ac8c86444633`.
Render-testdeploy `dep-dcackdl9el5s738ulk50` is daadwerkelijk live gegaan op
**6 december 2026 om 03:38:59 CET**; onafhankelijke liveverificatie afgerond
om **03:39:15 CET**. Live SHA, `HISTORY_TEST_PASSED` en READY-invoerhashes
komen overeen met GitHub. Alle vijf dagbestanden én de vijf bijbehorende
archiefbestanden voor **4 december 2026**, samen **899 toegelaten bedrijven**,
zijn bytegetrouw geverifieerd. Daarnaast zijn **17 gewijzigde bron-, catalogus-,
contract- en codebestanden** bytegetrouw vergeleken met de exacte commit.
Live tonen Duitsland 336/276 bedrijfsactiviteiten, Wenen 51/51 en Madrid
108/108, met de resterende toelatingsblokkades onverminderd actief.
Het volledige CI-/deploy-/livebewijs staat in
`research/admission/business-selection-test-verification-2026-12-06.json`.
De daaropvolgende checkpoint-/bewijscommit is uitsluitend documentatie;
de geverifieerde live software-SHA blijft de hierboven genoemde commit.

**Eerste onafhankelijke vervolg:** actuele uitgeversbewijzen voor de 60
resterende Duitse bedrijfsgevallen en specifieke primaire MIC-bewijzen voor
Wenen (50), Madrid (108) en Duitsland (333). PEH-toelating, BayWa-selectie
uit twee gewone klassen en AGROB-hoofdnotering blijven zelfstandig open.
Milaan/Oslo-rechten blijven een afzonderlijke toelatingsvoorwaarde; de vijf
operationele registers, dagarchieven en bevroren voorspellingen zijn niet
gewijzigd. Geen tweede scheduler, publicatieketen, betaalde bron of externe
mail. Artois/Senus zijn niet opnieuw onderzocht. Herhaal de nu afgeronde
bedrijfsselectie en gedateerde wijzigingen alleen bij nieuw bronbewijs of
concrete broncorrecties.

### Actuele uitgevers bewijzen 21 activiteiten; Heid uitgesloten, aandelenomzettingen vastgelegd

**Inhoudelijk resultaat:** Duitsland blijft op **336 kandidaten**, met nu
**258 bewezen bedrijfsactiviteiten** (was 239), **78 open bedrijfsgevallen**,
**twee expliciete Xetra-hoofdmarkten** (was één) en 334 open hoofdnoteringen.
Wenen telt **52 kandidaten**, waarvan **50 met bewezen activiteit** en twee
open bedrijfsgevallen. De enige al bevestigde Weense hoofdnotering blijft
Flughafen Wien; 51 hoofdnoteringen blijven open. Geen nieuwe koersfeed is toegelaten.

Negentien actuele uitgeversdossiers zijn afgerond: **Rheinmetall, Continental,
IONOS, Vonovia, freenet, Fresenius, TUI, Jenoptik, Scout24, Enapter, Ringmetall,
PFISTERER, Singulus, Vossloh, KWS, Quirin Privatbank, GESCO, INDUS en MBB**.
Iedere bron is gekoppeld aan een individueel beoordeelde officiële
ISIN-/effectenpagina, uitgever, ticker en dezelfde uitgeversdomeinfamilie.
Alleen bronhashes, ophaaltijden, concrete activiteit en maximaal 25 woorden
bewijs per bron worden vastgelegd; geen koersprojectie of volledige bronpagina.
De 324 beursprofielen en de eerder afgeronde 239 activiteiten zijn niet opnieuw
opgehaald. Beurs- en uitgeversbewijzen blijven afzonderlijk herhaalbaar.
De bestaande uitgeversadapter heeft nu ook een herbruikbare onderzoekscollectie
met twee gelijktijdige bronaanvragen, gecontroleerde domeinen/redirects,
bronhashes, time-outs en afzonderlijke bronfouten. Al bevestigde activiteiten
worden overgeslagen. Collectie levert uitsluitend een nog te beoordelen
projectie; het resultaat kan zichzelf niet tot beoordeeld registerbewijs promoveren.

De nieuwe dossiers corrigeren onder meer de oude S&R-shellbeschrijving bij
**Enapter** en de oude groepsstructuren bij **Continental** en **Fresenius**.
Bij holdings is controle van operationele ondernemingen expliciet nagegaan:
INDUS verklaart volledige eigendom van zijn industriële bedrijven; GESCO's
actuele dochtertabel bevat 100%-eigendom en concrete productactiviteiten.
MBB beschrijft de technologieactiviteiten van zijn operationele dochters;
Fresenius onderscheidt Kabi en Helios (ieder 100%) van zijn Medical Care-investering.
Dit is bedrijfsselectie, geen oordeel over financiële gezondheid.

**Fresenius** noemt op zijn actuele effectenpagina uitdrukkelijk
"Main trading location Frankfurt/Xetra" en heeft nu `VERIFIED_PRIMARY`.
**TUI** verklaart Frankfurt Stock Exchange als hoofdnotering en noemt
Xetra afzonderlijk als handelsplatform. TUI blijft daarom
`PRIMARY_EXCHANGE_ONLY_MIC_REVIEW_REQUIRED`, naast Deutsche Bank.
Actuele webverklaringen krijgen geen verzonnen verslagperiode; SAPs al
vastgelegde 2025-verklaring blijft ongewijzigd. Geen van deze verklaringen
bewijst een uitgevoerde transactie op 4 december.

`issuer-share-class.mjs` verwerkt twee officiële gedateerde omzettingen:
**PFISTERER** naar geregistreerde aandelen zonder nominale waarde op
8 oktober 2026, met expliciete voorganger **DE000PFSE212** en huidige
**DE000PFSE253**; **Fresenius** naar gewone aandelen op naam op 13 augustus
2026, met huidige **DE000FRE5EN2**. Bij Fresenius is geen voorganger-ISIN
uit deze bron afgeleid. Beide blijven uitsluitend kandidaatmetadata:
geen samenvoeging van prijshistorie, nieuwe toelating of wijziging van
`data/instrument-events.json` of de vijf operationele registers.

In **Wenen** is Manner's oude `manner.at`-website nog onbereikbaar. De
actuele beursmodule bindt voor dezelfde exacte ISIN/ticker de door de
uitgever verstrekte IR-contactdomeinnaam **manner.com**. De aangepaste
uitgeversadapter accepteert deze afzonderlijk beoordeelde binding alleen
voor Manner; een willekeurige footerlink, bijna gelijk domein of ontbrekend
contactbewijs wordt geweigerd. De huidige uitgeverspagina bevestigt
productie en verkoop van wafels en andere zoetwaren.
**Stadlauer Malzfabrik AG** stelt volgens zijn eigen website bedrijfsruimte
beschikbaar aan STAMAG. De AG is als vastgoedexploitant beoordeeld; de
moutproductie van de afzonderlijke GmbH wordt niet aan de AG toegeschreven.

**Maschinenfabrik Heid AG** is uit de operationele kandidatenselectie
verwijderd. Het gecorrigeerde halfjaarverslag per 30 juni 2026, correctie
15 oktober, vermeldt uitsluitend financiële inkomsten, geen omzet,
geen werknemers of machineproductie en minderheidsbelangen van 7,84%,
2,13% en 10%. De pagina's 13–15 zijn ook visueel gecontroleerd.
De oude tekst over onderdelenverkoop is daardoor geen actueel
bedrijfsbewijs. `vienna-non-operating-review.mjs` bindt deze specifieke
beslissing aan de exacte oorspronkelijke PDF- en extractiehash, ISIN,
uitgever, correctiedatum en afzonderlijke minderheidsbelangen. Geen omzet
alleen volstaat nooit voor uitsluiting. Het oorspronkelijke kandidaatrecord
en bronbewijs blijven bewaard; er wordt geen delisting geclaimd.

Nieuwe bewijsbestanden staan in `research/admission/frankfurt/`:
`issuer-business-followup-2026-12-06.json`, `primary-followup-2026-12-06.json`,
`share-class-review-2026-12-06.json` en `issuer-source-access-2026-12-06.json`;
in `research/admission/vienna/`: `issuer-business-followup-2026-12-06.json`,
`non-operating-review-2026-12-06.json` en `excluded-issuer-followup-2026-12-06.json`.
Vier Duitse brontoegangen blijven geïsoleerd open: Bilfinger HTTP 503,
Uniper HTTP 403, ZEAL lege JavaScript-shell en TRATON zonder zichtbare
ISIN in de opgehaalde effectenpagina. Deze hebben geen bevestigde activiteit
gekregen. Geen herhaling van Artois/Senus zonder nieuw transactiebewijs.

**Validatie/publicatie:** de volledige lokale `npm test` en `npm run history:test`
zijn geslaagd, inclusief de nieuwe bron-, domein-, aandelenklasse- en
uitsluitingsproeven. GitHub-regressie [run 47592842298](https://github.com/maartendubois1975/Koersplein/actions/runs/47592842298)
is volledig geslaagd; `TEST_PUBLICATION_EVIDENCE READY` geldt voor exact
softwarecommit `b078c3b113ba862fb22685070eb62a0c63e94a41`.
Render-testdeploy `dep-dcabjb0u01pc73cip7a0` is live sinds **6 december 2026
02:28:26 CET**. Om **02:29:05 CET** zijn de live SHA,
`HISTORY_TEST_PASSED`, het READY-buildbewijs en alle vijf dagbestanden voor
4 december (samen 899 ondernemingen) exact tegen die commit gecontroleerd.
Dertien nieuwe register-/bron-/adapterbestanden zijn bovendien byte voor byte
tegen de schone GitHub-checkout vergeleken. De live status bevestigt de
bovenstaande Duitse en Weense aantallen, beide zonder automatische collectie
of publicatierecht. Auditbewijs: `research/admission/issuer-followup-test-verification-2026-12-06.json`.
Deze overdracht en het auditbewijs vormen een afzonderlijke documentatiecommit;
de werkelijk live software-SHA blijft de hierboven genoemde geteste commit.

**Eerste onafhankelijke vervolg:** actuele uitgeversbewijzen voor de 78
open Duitse bedrijfsgevallen; exacte primaire MIC en actuele handelsstatus
blijven afzonderlijke opdrachten (334 respectievelijk 336 open).
Wenen: Burgenland Holding (operationele zeggenschap) en Emerald Horizon
(actuele bedrijfsactiviteit); Madrid: Pescanova (huidige operationele inhoud).
PEH-toelating, BayWa-hoofdklasse en AGROB-hoofdnotering blijven onafhankelijk
uitvoerbaar. Herhaal de 21 afgeronde activiteiten, twee omzettingen en
Heid-beslissing alleen bij nieuw bronbewijs of een gerichte broncorrectie.

### Duitsland: 239 bedrijfsactiviteiten, nieuwe BKG-kandidaat en eerste expliciete Xetra-hoofdmarkt

Het onderbroken bouwblok is inhoudelijk voltooid en de reeds verzamelde
bronprojecties zijn behouden. Het Duitse onderzoek telt nu **336 unieke
ISIN/ticker/uitgever-kandidaten**, tegenover 335 in het vorige checkpoint.
**239 bedrijfsactiviteiten** zijn onderbouwd: twaalf via afzonderlijke
uitgevers-/beursbewijzen en 227 aanvullende beoordelingen van beursprofielen.
Er is geen nieuwe Duitse koersfeed toegelaten.

**BKG Property Group SE** (BKC, DE000A42MUH5) is als nieuwe kandidaat
gevoegd. De officiële eerste-noteringspagina noemt 30 november 2026,
Scale, Noteringsopname en gewone aandelen op naam. De bestaande
novemberlijst kon deze latere notering niet bevatten. GLEIFs exacte
ISIN-filter koppelt deze aandelen aan **9845008812CF9567EU11**;
actieve juridische entiteit, volledige antwoorddekking, fonds-/branche-
uitsluiting en een dubbele uitgever/ISIN/ticker worden gecontroleerd.
De officiële beursintroductie beschrijft operationeel beheer en ontwikkeling
van een eigen woningportefeuille. De al vastgelegde Xetra-instrumentenlijst
bevestigt de metadata; alleen de nog niet gecontroleerde BKG-detailpagina
is aanvullend opgehaald voor BKC/EUR. Dit blijft lijst-/identiteitsbewijs,
geen actuele handelsstatus of publicatierecht.

De nieuwe parser `frankfurt-new-company.mjs` bewaart uitsluitend relevante
identificatie-, aandelenklasse- en datumvelden. Eerste koersen en andere
prijsvelden uit de introductiepagina worden niet geprojecteerd. De
registerweergave toont nu naast 1 november de aanvulling van 30 november;
de oorspronkelijke bron- en tijdslagen blijven afzonderlijk.

**SAP** heeft een expliciete hoofdmarktverklaring in zijn officiële
Form 20-F over 2025: de belangrijkste handelsmarkt voor de gewone aandelen
is Xetra. De originele SEC-indiening is opgehaald en gehasht; de tekst is
gekoppeld aan de officiële effectenpagina met DE0007164600. SAP heeft nu
`VERIFIED_PRIMARY`. De verklaring betreft verslagperiode 31 december 2025
en wordt niet als bewijs van uitgevoerde handel op 4 december 2026 gebruikt.
**Deutsche Bank** benoemt in zijn officiële indiening Frankfurt Stock Exchange
als belangrijkste markt. Dat onderbouwt de beurs, maar is niet automatisch
een bewijs van de precieze Xetra-MIC: `PRIMARY_EXCHANGE_ONLY_MIC_REVIEW_REQUIRED`.
Er blijft dus één exact bevestigde Duitse Xetra-hoofdmarkt; 335 blijven open.
Verwerking via `german-primary-declaration.mjs`; geen afleiding uit omzet,
indexlidmaatschap of de standaard-MIC van een website.

Vier extra uitgeversdossiers bevestigen bedrijfsactiviteiten voor
**Deutsche Bank, BMW, Mercedes-Benz en Munich Re**. Samen met BKG en de
zeven eerder afgeronde dossiers maakt dit twaalf. De oude zeven
bedrijfsprofielen zijn niet opnieuw opgehaald. Voor het nieuwe SAP-
hoofdmarktonderzoek is uitsluitend de actuele effectenreferentie aanvullend
gelezen. Voor **PEH** is de officiële gedateerde noteringspagina vastgelegd:
het veld bij eerste notering noemt Quotation Board, terwijl de afzonderlijke
toelichting de overstap naar Scale op 29 juni 2026 beschrijft. Beide velden
zijn behouden; hieruit volgt geen huidige Xetra-notering.

De herbruikbare `german-exchange-profile.mjs` heeft vervolgens de **324 nog
open bedrijven** via de openbare ISIN-route van Börse Düsseldorf opgehaald.
De canonical redirect wordt vóór volgen op host, route en exacte ISIN
gecontroleerd; het instrumentheader en de zichtbare ISIN moeten overeenkomen.
295 pagina’s bevatten een Portrait, 29 niet. Er worden alleen bronhashes,
ophaaltijd, identiteiten en maximaal 25 woorden profielbewijs bewaard;
koersvelden, grafieken en volledige HTML-pagina’s worden niet gepubliceerd.
De twaalf reeds bevestigde bedrijven zijn overgeslagen. Dit is een secundaire
beursbron voor bedrijfsactiviteit, nooit voor de Duitse hoofdnotering,
Xetra-handelsstatus of koersrechten.

Alle 324 projecties zijn beoordeeld. **227** noemen voldoende concrete
producten, ontwikkeling, levering of klant-/groepsdiensten en bevestigen
de bedrijfsactiviteit. **97 blijven open**: 29 zonder profiel, 37 met
verouderde naam/structuur/cijfers of historische activiteit, 17 holdings
zonder voldoende bewezen operationele zeggenschap en 14 onvoldoende
concrete fragmenten. De beoordeling gaat over bedrijfsactiviteit, niet over
financiële gezondheid of huidige groepscijfers. Bestaand uitgeversbewijs
kan niet door een nieuw beursprofiel worden overschreven.

Bronbewijs en herhaalbare besluiten staan in `research/admission/frankfurt/`:
`new-company-review-2026-12-05.json`,
`primary-declarations-2026-12-05.json`,
`peh-first-quotation-review-2026-12-05.json`,
`issuer-business-review-2026-12-05.json`,
`exchange-profile-collection-2026-12-05.json` en
`exchange-business-review-2026-12-06.json`.
Alle acht beëindigingsbesluiten en uitsluitingen blijven geldig. De 335
lijstvermeldingen/valuta/tickers blijven metadata; alle 336 actuele
handelsstatussen blijven open. PEH houdt één open valuta-/tickercontrole.
De vijf operationele registers, dag-/prijsarchieven, bevroren voorspellingen,
de twee bestaande kandidaatcollecties en de centrale scheduler/publicatieketen
zijn niet gewijzigd. Geen betaalde bron of externe e-mail; Artois/Senus zijn
niet opnieuw bevraagd.

**Validatie/publicatie:** de volledige lokale `npm test` en `npm run history:test`
zijn geslaagd. GitHub-regressie [run 47587044176](https://github.com/maartendubois1975/Koersplein/actions/runs/47587044176)
is volledig geslaagd; `TEST_PUBLICATION_EVIDENCE READY` geldt voor exact
softwarecommit `0997762d31d5ff69144c61db09225bcd86d99774`.
Render-testdeploy `dep-dcaakumk1f9s739bc0i0` is live sinds **6 december 2026
01:23:41 CET**. Om **01:24:08 CET** zijn de live SHA,
`HISTORY_TEST_PASSED`, het READY-buildbewijs en alle vijf dagbestanden voor
4 december (samen 899 ondernemingen) exact tegen die commit gecontroleerd.
Negen register-/bron-/weergavebestanden zijn bovendien byte voor byte tegen
de schone GitHub-checkout vergeleken. De live status bevestigt 336 Duitse
kandidaten, 239 bedrijfsactiviteiten, 97 open bedrijfsgevallen, één bewezen
hoofdmarkt, 335 open hoofdnoteringen en 336 open actuele handelsstatussen.
Geen nieuwe koersfeed, automatische collectie of publicatierecht is geactiveerd.
Bewijs: `test-publication-verification-2026-12-06-expansion.json` in hetzelfde
Frankfurt-onderzoeksdossier. Dit checkpoint en dat auditbewijs vormen een
aparte documentatiecommit; de werkelijk live software-SHA blijft bovenstaande
geteste commit.

**Eerste onafhankelijke vervolg:** actuele uitgeversbronnen voor de 97
open bedrijfsgevallen, expliciete hoofdmarkt-/handelsstatusbewijzen voor
Duitsland en de precieze Deutsche Bank-MIC. PEH vraagt actuele Xetra-
toelating; een oude segmentoverstap volstaat niet. BayWa-hoofdklasse,
AGROB-hoofdnotering en de zes bedrijfsgevallen Wenen/Madrid blijven
onafhankelijk uitvoerbaar. Herhaal de 324 nu vastgelegde profielaanvragen
en 227 afgeronde classificaties alleen bij nieuw bronbewijs of gerichte
correcties; heropen beëindigde aandelen alleen met nieuwe officiële toelating.


### Duitse beëindigingsberichten krijgen voorrang; zeven bedrijfsactiviteiten bewezen

**Correctie op het vorige blok:** aanwezigheid in de officiële
instrumentenlijst bewijst niet zelfstandig dat een aandeel nog actief
verhandelbaar is. Vijf daar nog vermelde regels hadden een leeg tickerveld;
nieuwe officiële Xetra-berichten tonen een verstreken laatste handelsdag.
De eerdere bevestiging als `VERIFIED_ACTIVE` was voor die vijf te ruim.
Zij zijn nu uit de kandidaatselectie verwijderd, met behoud van het
originele lijst- en detailbewijs. Er is nooit een Duitse koersfeed op
basis van die classificatie vrijgegeven.

De nieuwe parser `xetra-listing-notices.mjs` bindt Xetra-venue, URL-datum,
letterlijke titel, laatste-handelsdagzin en de exacte ISIN-regels aan elkaar.
Het onderzoek bevat acht afzonderlijke beslissingen op zeven officiële
beëindigingsberichten. Zeven bedrijven zijn verwijderd uit het Duitse
kandidaatregister: **All for One** (laatste handelsdag 1 december 2026),
**InTiCa** (4 december 2026), **Covestro** (11 november 2026),
**Hamburger Hafen** (25 november 2026), **PSI Software** (17 november 2026),
**DATAGROUP** (20 oktober 2026) en **Coreo** (30 december 2025).
De achtste beslissing betreft **NAKIKI** (11 november 2026), dat al buiten
het register stond vanwege de ontbrekende exacte ISIN/LEI-koppeling.
Een eventuele heropname vereist nieuw officieel bewijs; een oude
instrumentenpagina of de laatst bekende ticker kan dat niet vervangen.
Dit is een venue-/instrumentbesluit, geen uitspraak dat de onderneming
wereldwijd niet meer bestaat of nergens meer verhandelbaar is.

Het Duitse kandidaatregister telt nu **335 unieke bedrijven**. Daarvan
hebben 334 een bevestigde Xetra-lijstvermelding, valuta en ticker. Alleen
**PEH Wertpapier** blijft met onbevestigde actuele notering, valuta en
ticker in het afzonderlijke onderzoek staan. De negenentwintig eerder
onderbouwde tickerwijzigingen blijven behouden. De oorspronkelijke 36
pagina’s en 334 goede detailbevestigingen zijn niet opnieuw opgehaald.
Een lijstvermelding krijgt nu alleen `VERIFIED_MEMBERSHIP_ONLY`, geen
`VERIFIED_ACTIVE`. Alle 335 actuele handelsstatussen blijven geblokkeerd
tot passend toelatings-/handelsstatusbewijs en beëindigingscontrole beschikbaar
zijn. De referentieprojectie mag een vastgelegde beëindiging niet overschrijven;
regressies bewaken de laatste handelsdag zelf, de volgende kalenderdag en
heractivering via een oudere instrumentenlijst.

Ook **zeven Duitse bedrijfsactiviteiten** zijn nu bevestigd met officiële
uitgeversdocumenten: Deutsche Telekom (telecom/ICT), SAP (bedrijfssoftware),
Siemens (industriële technologie/infrastructuur/mobiliteit), BASF (chemische
productie en oplossingen), Infineon (halfgeleiders/sensoren/microcontrollers),
DHL (logistiek) en RWE (elektriciteitsproductie en hernieuwbare energie).
De herbruikbare `german-issuer-business.mjs` bindt iedere bedrijfsbron aan
een individueel beoordeelde officiële effectenpagina met de exacte ISIN
van de bestaande LEI-uitgever. Alleen hetzelfde uitgeversdomein en diens
subdomeinen zijn toegestaan. Het verslag bewaart oorspronkelijke hashes,
ophaaltijden, identificatiebasis en maximaal 25 woorden activiteitbewijs
per bron; geen volledige koerspagina of koersvelden.

Infineons gewone aandelenpagina leverde bij de echte HTTP-aanvraag geen
ISIN in de tekst. Daarom is de actuele officiële publicatie van
bestuurderstransacties gebruikt om de effectenidentiteit te koppelen;
de bedrijfsactiviteit komt afzonderlijk van de bedrijfspagina. De
Allianz-resultatenpagina gaf HTTP 403 en heeft geen toelatingsstatus
veranderd. Noteringen op meerdere beurzen, indexlidmaatschap en een
vermelding van Frankfurt/Xetra zijn niet tot een bewezen hoofdnotering
verheven. Alle **335 hoofdnoteringen** en **328 bedrijfsactiviteiten**
blijven dus nog open. De nieuwe bedrijfsbewijzen zijn geen nieuwe koersfeed.

Bewijs staat in `research/admission/frankfurt/` onder
`listing-notice-review-2026-12-05.json`,
`issuer-selection-current-2026-12-05.json` en
`issuer-business-review-2026-12-05.json`.
De bestaande vijf registers, dag-/prijsarchieven, voorspellingen, de twee
kandidaatcollecties en de centrale scheduler/publicatieketen blijven intact.
Artois/Senus zijn niet bevraagd en er is geen externe e-mail verstuurd.

**Validatie/publicatie werkelijk afgerond:** volledige lokale `npm test`
en `npm run history:test` geslaagd. [GitHub-regressie 47570216041](https://github.com/maartendubois1975/Koersplein/actions/runs/47570216041)
geslaagd voor softwarecommit `79ef1be946252cb028e406ef328463376ca6a49a`;
`TEST_PUBLICATION_EVIDENCE READY` voor exact die SHA. Testdeploy
`dep-dca7vmflk1mc739c84n0` werd op **5 december 2026 om 22:21:41 CET**
live. De onafhankelijke livecontrole om **22:21:54 CET** bevestigde dezelfde
SHA, `HISTORY_TEST_PASSED`, volledig publicatiebewijs en alle vijf
hash-exacte dagbestanden van 4 december (899 bedrijven). Registercontracten,
Duits kandidaatregister, de drie nieuwe bedrijfs-/selectie-/beëindigingsdossiers,
bronbeschikbaarheidsbewijs en de aangepaste referentieparser zijn byte-exact
met de commit vergeleken. De live status meldt 335 kandidaten, zeven bewezen
bedrijfsactiviteiten, 328 open activiteiten, 335 open hoofdnoteringen en
actuele handelsstatussen, plus één open valuta/ticker (PEH). De 334
lijstvermeldingen zijn bewust alleen metadata, geen bewezen actieve handel.
Acht beëindigingsbesluiten staan apart; geen Duitse openbare feed of
automatische Duitse verzameling is geactiveerd.
Bewijs met CI-, deploy- en livechecksums staat in
`research/admission/frankfurt/test-publication-verification-2026-12-05-notices.json`.
Dit laatste bewijs/checkpoint wordt apart vastgelegd; de werkelijk live
software-SHA blijft de hierboven genoemde commit.

**Eerste onafhankelijke vervolg:** verdere Duitse bedrijfsprofielen en
expliciete hoofdnoteringen, actuele PEH-notering en bredere controle op
latere handelsbeëindigingen/heropnames. Alleen nieuwe officiële toelating
kan een van de acht beëindigingsbesluiten heropenen. BayWa-hoofdklasse,
AGROB-hoofdnotering en de zes bedrijfsgevallen Wenen/Madrid zijn daarnaast
onafhankelijk uitvoerbaar. Herhaal de zeven nu bevestigde bedrijfsprofielen
niet zonder nieuw bronbewijs.


### Duitsland: 339 actuele Xetra-vermeldingen en valuta bevestigd; 29 tickers gecorrigeerd

Het gedateerde novemberregister is aangevuld met de **volledige actuele
Xetra-aandelenlijst: 1.773 aandelen, 36 pagina’s**. De nieuwe herbruikbare
`xetra-tradable-reference.mjs` controleert de officiële route, pagina-aantallen,
identiteit, valuta, volledige dekking en dubbele ISIN’s. Een afgebroken,
gewijzigde, toekomstige of onvolledige verzameling kan geen registerstatus
bevestigen. De metadata bevat originele antwoordhashes en ophaaltijden;
koersvelden en volledige bronpagina’s worden niet gepubliceerd.

**339 Duitse kandidaten** hebben nu bewezen actuele Xetra-vermelding en
noteringsvaluta. Dit bewijst hun aanwezigheid in de actuele instrumentlijst,
geen uitgevoerde transactie en geen hoofdnotering. PEH Wertpapier
(DE0006201403), Coreo (DE000A40KYB8) en DATAGROUP (DE000A41YEV7) ontbreken
in deze volledige lijst. Zij blijven herkenbaar als onbevestigde
onderzoekskandidaten; afwezigheid alleen wordt niet als wereldwijde
inactiviteit of definitief delistingbesluit opgevoerd.

Ook de **339 bijbehorende officiële instrumentdetailpagina’s** zijn
opgehaald. Bij 334 zijn exacte ISIN, Xetra-MIC, valuta en ticker bevestigd.
**29 tickers uit het novemberwerkboek zijn gecorrigeerd** met behoud van
`originalReferenceSymbol` en eigen bronhash. Vijf detailpagina’s leveren
wel ISIN/valuta/MIC, maar een leeg ticker-veld: All for One, InTiCa,
Covestro, Hamburger Hafen en PSI Software. Deze vijf en de drie ontbrekende
noteringen houden een afzonderlijke tickerblokkade. Een nieuwe optionele
`symbolStatus`-poort voorkomt dat hun onbevestigde werkboekticker later
ongemerkt een koersroute opent; het beursoverzicht toont acht open tickers.
De 29 wijzigingen zijn reproduceerbaar uit
`current-xetra-identifiers-2026-12-05.json`; geen ticker is gegokt.

**Het ELB-conflict is gescheiden.** De officiële beursmetadata bindt
DE000A11Q059 aan elumeo/ELB en DE000A289B07 aan Arzneiwerk/TLIK.
Elumeo staat ook in de actuele Xetra-lijst en is toegevoegd: het Duitse
register telt nu **342 unieke ISIN/ticker/uitgever-kandidaten**.
Arzneiwerk noemt in de actuele beursmetadata alleen XFRA en blijft buiten
het Xetra-register. De SSR-parser leest uitsluitend instrumentidentiteit;
`defaultMic` wordt nadrukkelijk niet als hoofdnoteringsbewijs gebruikt.

**De aandelenklassen zijn verduidelijkt.** AGROB bevestigt
DE000A41YFV4 als Stammaktien en DE000A41YFW2 als Vorzugsaktien.
De preferente lijn is uitgesloten. De gewone lijn blijft apart omdat zij
niet in de actuele Xetra-lijst staat en haar hoofdnotering niet is bewezen.
BayWa bevestigt dat zowel DE0005194062 als DE0005194005 gewone aandelen
zijn, met respectievelijk beperkte en vrije overdraagbaarheid. Beide
staan op Xetra; het bronbewijs rechtvaardigt nog geen keuze voor één
hoofdklasse. Beide blijven afzonderlijk onderzocht. NAKIKI behoudt de
onopgeloste exacte ISIN/LEI-koppeling. Oorspronkelijke novemberselectie en
GLEIF-antwoorden blijven intact; nieuwe besluiten staan in
`identity-followup-2026-12-05.json` en `issuer-selection-followup-2026-12-05.json`.

Er is geen Duitse koersfeed toegelaten. Alle 342 bedrijfsactiviteiten en
hoofdnoteringen blijven apart te bewijzen; rechten en dagkoersadapter zijn
nog open. De vijf operationele registers, historische prijsarchieven,
bevroren voorspellingen, de twee bestaande kandidaatcollecties en de
centrale scheduler/publicatieketen zijn niet gewijzigd. Artois/Senus zijn
niet opnieuw bevraagd en er is geen externe e-mail verstuurd.

**Validatie/publicatie werkelijk afgerond:** volledige lokale `npm test`
en `npm run history:test` geslaagd. [GitHub-regressie 47564819691](https://github.com/maartendubois1975/Koersplein/actions/runs/47564819691)
geslaagd voor softwarecommit `a86700a3237a36b58fbc5458a52e3a3ee5cce4ce`;
`TEST_PUBLICATION_EVIDENCE READY` geldt voor exact die SHA. Testdeploy
`dep-dca75c2vcj2c73dlric0` werd op **5 december 2026 om 21:25:34 CET**
live. De onafhankelijke livecontrole om **21:25:52 CET** bevestigde dezelfde
SHA, `HISTORY_TEST_PASSED`, volledig publicatiebewijs en alle vijf
hash-exacte dagbestanden van 4 december (899 bedrijven). Het Duitse
kandidaatregister, beide actuele referentierapporten, identiteits- en
selectievervolg, registercontracten en statusweergave zijn byte-exact
vergeleken. De live status meldt 342 kandidaten, drie open noterings- en
valutacontroles, acht open tickers en 342 open bedrijfs-/hoofdnoteringscontroles;
automatische Duitse verzameling en publieke rechten staan uit.
Herleidbaar CI-, deploy- en livebewijs met bestandschecksums staat in
`research/admission/frankfurt/test-publication-verification-2026-12-05.json`.
Dit laatste bewijs/checkpoint wordt apart vastgelegd; de werkelijk live
software-SHA blijft de hierboven genoemde commit.

**Eerste onafhankelijke vervolg:** actuele uitgeversbedrijfsprofielen en
expliciete hoofdnoteringen voor Duitsland; primaire bronnen voor PEH,
Coreo en DATAGROUP en de vijf ontbrekende tickers; BayWa-hoofdklasse en
AGROB-hoofdnotering. De zes resterende bedrijfsgevallen Wenen/Madrid zijn
ook onafhankelijk uitvoerbaar. Herhaal de nu voltooide 36 pagina’s en 334
tickerbevestigingen alleen bij nieuwe bronversie of een gerichte afwijking.


### Vier open bedrijfsgevallen opgelost; negen uitgeverswebsites aan beursidentiteit gekoppeld

Oberbank (OBS), BTV Vier Länder Bank (BTS), Frauenthal Holding (FKA) en
Wolford (WOL) hebben nu aanvullende officiële uitgeversbewijzen voor hun
bedrijfsactiviteit. Wenen telt **48 bevestigde bedrijfsactiviteiten van 53
kandidaten**, tegenover 44 in het vorige checkpoint. De ene reeds bevestigde
primaire notering van Flughafen Wien blijft behouden; andere hoofdnoteringen
zijn niet afgeleid uit de bedrijfsactiviteit.

De nieuwe herbruikbare `scripts/history/vienna-issuer-reference.mjs` leest
het officiële beursprofiel en diens gedocumenteerde POST-bedrijfsmodule.
De exacte ISIN/ticker wordt vóór de tweede aanvraag gecontroleerd. De
projectie bewaart uitsluitend bedrijfsnaam, uitgeverswebsite, bronhashes en
het reproduceerbare aanvraagprotocol. Er zijn **negen oorspronkelijke open
gevallen** opgehaald en alle negen websites zijn gekoppeld aan hun
beursidentiteit. HTTP-fouten blijven beperkt tot het betreffende bedrijf;
een bron buiten de officiële beursroute wordt vóór een aanvraag geweigerd.
Zie `research/admission/vienna/open-issuer-reference-2026-12-05.json`.

Ook de bestaande uitgeversdocumentcontrole is aangescherpt: het expliciete
veld **Website** bepaalt het toegestane uitgeversdomein. Een link naar een
andere dienstverlener in een footer of navigatiemenu kan geen uitgeversbron
meer legitimeren. De gewijzigde parser en een regressie met een misleidende
footerlink bewaken dit onderscheid. De bronbewijzen voor Flughafen Wien en
de vier aanvullingen blijven geldig onder deze strengere controle.

De aanvullende bronnen bewijzen respectievelijk bankdiensten voor particuliere
en zakelijke klanten (Oberbank), bankdiensten voor beleggers en zakelijke
klanten (BTV), operationele groothandelsdivisies voor sanitair/verwarming/
installatietechniek (Frauenthal) en eigen kleding-/beenmodeproductie (Wolford).
Het gaat om bedrijfsactiviteit, geen beoordeling van financiële gezondheid.
Bronverwijzingen, oorspronkelijke hashes en bewijszinnen van maximaal 25
woorden staan in `issuer-document-review-2026-12-05.json`.

**Nog open binnen Wenen/Madrid: zes bedrijfsgevallen.** In Wenen blijven
Burgenland Holding, Heid, Manner, Stadlauer Malzfabrik en Emerald Horizon
in afzonderlijk onderzoek; in Madrid blijft Pescanova open. Manner heeft
een concreet domeinprobleem: de beurs verwijst naar `www.manner.at`, maar
zowel de oorspronkelijke HTTP-verwijzing als HTTPS werkte niet. De
verschillende `manner.com`-investeerderswebsite is daarom niet zonder een
geverifieerde domeinketen toegelaten. De directe CNMV-pagina voor Pescanova
antwoordde HTTP 500; secundaire persberichten veranderen de selectie niet.
De afzonderlijke uitkomsten staan in `business-review-followup-2026-12-05.json`.

De Duitse 341 kandidaten, de vijf operationele registers, de twee bestaande
kandidaatcollecties, historische prijsarchieven, voorspellingen en de centrale
scheduler/publicatieketen blijven intact. Er is geen nieuwe openbare
koersfeed, betaalde bron of externe e-mail toegevoegd.

**Validatie/publicatie daadwerkelijk afgerond:** volledige lokale `npm test`
geslaagd. [GitHub-regressie 47559296235](https://github.com/maartendubois1975/Koersplein/actions/runs/47559296235)
geslaagd voor softwarecommit `ed31922026694225b8e17d01f88c9474516ff255`;
`TEST_PUBLICATION_EVIDENCE READY` voor exact die commit. Testdeploy
`dep-dca6at8u01pc73c35v80` werd op **5 december 2026 om 20:29:05 CET**
live. Om **20:29:40 CET** zijn de live SHA, `HISTORY_TEST_PASSED`,
het volledige publicatiebewijs en alle vijf dagbestanden van 4 december
hash-exact bevestigd (`LIVE_VERIFIED`, 899 bedrijven). Het Weense
kandidaatregister en alle drie bijgewerkte bron-/vervolgdossiers zijn
byte-exact met de commit vergeleken. De live status meldt Wenen 53
kandidaten/5 open bedrijfsgevallen/52 open hoofdnoteringen, Madrid
109/1/109 en Duitsland 341 met de bestaande onderzoeksgates; voor deze
drie markten staat automatische verzameling uit. Dit checkpoint wordt
apart als documentatie vastgelegd; de werkelijk live software-SHA blijft
de hierboven genoemde commit.
**Eerste onafhankelijke vervolg:** actuele notering/valuta en operationele
bedrijfsselectie voor Duitsland, de afzonderlijke BayWa/AGROB- en ELB-
conflicten, en primaire bronnen voor de zes resterende bedrijfsgevallen.
Manner vraagt een onafhankelijke juridische/domeinkoppeling; een andere
website mag niet als geslaagde redirect worden opgevoerd. Herhaal de vier
nu opgeloste bedrijfsonderzoeken en Artois/Senus niet zonder nieuw bewijs.


### Frankfurt/Xetra gevuld met 341 unieke kandidaten; eerste Weense hoofdnotering bewezen

Het Duitse kandidaatregister is vanuit het officiële **Listed Companies**-
werkboek van Deutsche Börse opgebouwd. Het werkboek is gedateerd op
**1 november 2026** en bevat **465 regels** in Prime Standard, General
Standard, Scale en Basic Board. Dit is een gedateerde referentie, geen
verklaring dat elke notering op 5 december nog actief is. De eerdere
T7-bronversie van 7 december blijft afzonderlijk toekomstig onderzoeksbewijs;
zij is niet gebruikt om actuele notering, valuta of hoofdnotering te bewijzen.

De nieuwe parser leest het originele XLSX zonder aanvullende afhankelijkheden,
controleert ZIP-structuur, CRC, omvang, referentiedatum, kolomnamen en aantallen
per werkblad. Er zijn **117 regels apartgezet**: 39 buitenlandse uitgevers
voor apart hoofdnoteringsonderzoek, 60 uitsluitend Frankfurt-vloerregels,
14 expliciet preferente lijnen, 2 bestaande registeroverlaps en 2 regels
voor dezelfde Planethic-ISIN in verschillende segmenten.

De resterende **348 aandelenregels** zijn via GLEIFs exacte ISIN-filter
onderzocht. **347 juridische identiteiten** zijn bevestigd; één ISIN heeft
geen mapping (NAKIKI, DE000WNDL300). BayWa en AGROB hebben elk twee lijnen
met dezelfde LEI; deze vier lijnen blijven in aandelenklassenonderzoek.
Daarnaast gebruiken elumeo en Arzneiwerk AG VIDA in het bronwerkboek dezelfde
ticker ELB. Beide regels zijn apartgezet, zonder de ticker zelf te corrigeren.
Er blijven **341 unieke ISIN/ticker/uitgever-kandidaten** over.

Bronwerkboek, parseruitkomst, alle 348 GLEIF-beslissingen, oorspronkelijke
GLEIF-antwoorden en afzonderlijke uitsluitingen staan onder
`research/admission/frankfurt/`. De herhaalbare parser en selectie staan in
`scripts/history/frankfurt-company-review.mjs`.

Frankfurt/Xetra heeft nu een eigen kandidaatcontract, navigatie en
bedrijfsdetailweergave. **Geen Duitse koersfeed is geactiveerd.** Alle 341
hoofdnoteringen en operationele bedrijfsactiviteiten moeten nog worden
bewezen. De EUR-marktstandaard is expliciet als onbewezen noteringsvaluta
vastgelegd. Nieuwe controles bewaken ook actuele notering en valuta;
alleen juridische identiteit kan geen prijsverwerking toelaten. Het
beursoverzicht toont de datum van de registerbron en de afzonderlijke
open controles. De bestaande vijf registers en twee kandidaatcollecties
blijven behouden.

**Flughafen Wien (FLU, AT00000VIE62)** is aangevuld met een officiële
uitgeversbron die letterlijk de primaire notering op de Vienna Stock
Exchange benoemt en concrete luchthavenactiviteiten beschrijft. De exacte
ISIN/ticker is aan het officiële beursprofiel gekoppeld; diens AJAX-
bedrijfsmodule wijst naar de uitgeverswebsite. De projectie bewaart bronhashes,
identiteit en maximaal 25 woorden bewijs, geen volledige koerspagina.
Het aanvullende bewijs staat in
`research/admission/vienna/issuer-document-review-2026-12-05.json`; verwerking
via `issuer-document-review.mjs`. Het Weense register telt nog steeds 53
kandidaten, nu **44 bevestigde bedrijfsactiviteiten en 1 bevestigde
hoofdnotering**. Er blijven 9 Weense bedrijfsgevallen en het ene Madrid-
geval open. Eerdere bedrijfsreviews blijven als oorspronkelijk bewijs intact.

Voor **Milaan en Oslo** meldt de technische toelatingscontrole alleen nog
`UNVERIFIED_PUBLICATION_RIGHTS`. Er is geen nieuwe rechtenbevestiging
vastgelegd en geen openbare feed ingeschakeld op basis van aannames.
Artois/Senus zijn niet opnieuw bevraagd. Main, productie, Cloudflare,
bevroren voorspellingen, de bestaande vijf dagarchieven en de centrale
scheduler/publicatieketen blijven onaangetast.

**Validatie/publicatie:** volledige lokale `npm test` en GitHub-regressie
[47552741859](https://github.com/maartendubois1975/Koersplein/actions/runs/47552741859)
geslaagd. `TEST_PUBLICATION_EVIDENCE READY` geldt voor softwarecommit
`eb666ebb2af6d8d132ca4dac1f926a757ffbc702`. Render-deploy
`dep-dca5bg17lnhs73adab1g` werd live om **19:22:04 Nederlandse tijd**.
De livecontrole om **19:23:14** bevestigde dezelfde SHA,
`HISTORY_TEST_PASSED`, het publicatiebewijs en alle vijf byte-exacte
operationele dagbestanden. Het Duitse kandidaatregister, de Duitse
referentiereview en GLEIF-beslissingen, het Weense aanvullende bewijs,
het Weense register en de statusrenderer komen byte-exact met GitHub overeen.
Het live overzicht toont Duitsland 341 kandidaten op bronbasis 1 november,
341 open actuele-noterings-, valuta-, bedrijfs- en hoofdnoteringscontroles,
en Wenen 44 bevestigde bedrijfsactiviteiten en 1 bevestigde hoofdnotering.
Er is geen nieuwe openbare koersfeed of automatische collectie geactiveerd.
**Eerste onafhankelijke vervolg:** actuele notering/valuta en operationele
bedrijfsselectie voor Duitsland; BayWa/AGROB-klassen, ELB-tickerconflict en
NAKIKI-mapping afzonderlijk oplossen. Rond de resterende tien bedrijfsgevallen
en actuele hoofdnoteringsbewijzen voor Wenen/Madrid af. Rechtenvragen
blokkeren uitsluitend de daarvan afhankelijke openbare koersfeed.


### Bedrijfsactiviteit voor 151 kandidaten bevestigd; AUSTRIACARD apartgezet

De officiële bedrijfsprofielen zijn inhoudelijk beoordeeld voor **109 Madrid-
en 54 oorspronkelijke Weense kandidaten**. Het actuele kandidaatregister van
Wenen telt nu **53** regels. De vijf bestaande registers, prijzen, dagarchieven,
bevroren voorspellingen en de dagelijkse collectie/publicatieketen blijven
ongewijzigd.

| Onderdeel | Bevestigde bedrijfsactiviteit | Nog bedrijfsbewijs nodig | Hoofdnotering nog te bewijzen |
| --- | --- | --- | --- |
| Madrid | 108 van 109 | 1 | 109 |
| Wenen | 43 van 53 | 10 | 53 |

De onderbouwing staat in `research/admission/madrid/business-review-2026-12-05.json`
en `research/admission/vienna/business-review-2026-12-05.json`. De controle betreft
**bedrijfsactiviteit**, geen financiële gezondheid, levensvatbaarheid,
publicatierechten of goedkeuring van de hoofdnotering. Vermogensbeheerders en
bank-/industriële holdings met beschreven operationele dienstverlening via
dochters zijn afzonderlijk van passieve belangen behandeld.

Voor zeven Weense bedrijven ontbreekt de Engelse beschrijving maar biedt het
Duitse officiële profiel bruikbaar bewijs: BKS, Linz Textil, Andritz, Wiener
Privatbank, SW Umwelttechnik, DO & CO en Gurktaler. De headerparser controleert
ook daar de exacte ISIN, het Kürzel en de canonieke bron. De overige open
gevallen zijn zes ontbrekende Weense profielen (FLU, OBS, BTS, HED, MAN, STM),
een onbewezen operationele zeggenschap bij het 49%-belang van Burgenland Holding,
twee expliciet verouderde profielen (Frauenthal en Wolford), vroege technologie-
ontwikkeling bij Emerald Horizon en het ontbrekende Madrid-profiel van PVA.
Deze elf krijgen geen bevestigde operationele status uit alleen hun naam,
LEI of genoteerde aandeel.

**AUSTRIACARD (AT0000A325L0)** wordt niet langer als Weense hoofdnoteringskandidaat
meegenomen. De juridische uitgeversbron van 23 januari 2023 benoemde Athene
als primair en Wenen als secundair. De uitgeversaankondiging van **1 december
2026** meldt 98,2% aangemelde aandelen bij het DNP-bod en een voorgenomen squeeze-
out met daaropvolgende delisting op beide beurzen. Dit is **geen reeds effectieve
delisting** en levert geen effectieve delistingdatum op. Een actuele primaire
markt is hiermee evenmin definitief opnieuw vastgesteld. Het aandeel blijft
in afzonderlijk dubbelnoterings-/transactieonderzoek; de bestaande Athene-
uitstelbeslissing blijft gehandhaafd. Bronverwijzingen, originele bestandhashes,
korte letterlijke passages en de oorspronkelijke kandidaat staan in
`research/admission/vienna/membership-review-2026-12-05.json`. De 54 eerdere
GLEIF-identiteitsbewijzen blijven intact als oorspronkelijk onderzoeksbewijs.

Nieuw herbruikbaar onderzoekswerk:
- `company-profile-review.mjs`: brongebonden metadata, exacte identiteit,
  beoordeling van concrete activiteit, ontbrekend/verouderd bewijs gescheiden,
  ongewijzigde hoofdnoteringsstatus en maximaal 25 woorden bronpassage.
- `collect-company-profiles.mjs`: twee begrensde onderzoekswerkers, timeout en
  foutisolatie per bedrijf; Duitse fallback uitsluitend via de aangeboden
  officiële taalverwijzing met dezelfde ISIN. Uitvoer is ongereviewd, bevat
  geen ruwe koerspagina en verleent geen automatische toelating.
- `candidate-membership-review.mjs`: expliciete kandidaatuitsluiting met
  bronhashes en datumcontrole; een aangekondigde toekomstige delisting kan
  geen historische of effectieve delisting worden.

De bewaarde bedrijfsprofielen bevatten uitsluitend referentiemetadata,
originele bronhashes, een afzonderlijke hash van de bewaarde projectie en een
begrensde bewijszin. Volledige koerspagina's en lange bedrijfsbeschrijvingen
worden niet hergepubliceerd. Er is geen nieuwe scheduler, betaalde bron,
openbare koersfeed of externe e-mail toegevoegd.

**Validatie/publicatie:** volledige lokale `npm test` en GitHub-regressie
[47524444110](https://github.com/maartendubois1975/Koersplein/actions/runs/47524444110)
geslaagd. `TEST_PUBLICATION_EVIDENCE READY` geldt voor softwarecommit
`29b94a2f5e76de2a993cc0e72de95b0f2e46aadb`. Render-deploy
`dep-dca1043m8hqs739ueipg` werd live om **14:24:43 Nederlandse tijd**.
De livecontrole om **14:25:22** bevestigde dezelfde SHA,
`HISTORY_TEST_PASSED`, het publicatiebewijs en alle vijf byte-exacte
operationele dagbestanden. Beide kandidaatregisters, beide bedrijfsreviews
en het Weense uitsluitingsdossier komen byte-exact met GitHub overeen.
Het live overzicht toont Madrid 109 kandidaten met 108 bevestigde activiteiten
en 1 open bedrijfsgeval, en Wenen 53 kandidaten met 43 bevestigde activiteiten
en 10 open bedrijfsgevallen. Beide markten hebben nul ontbrekende uitgever-
identiteiten, maar alle hoofdnoteringsbewijzen staan nog open. Geen nieuwe
publieke koersfeed of automatische collectie geactiveerd.
**Eerste onafhankelijke vervolg:** actuele uitgeverdocumenten voor de elf
open bedrijfsgevallen en officiële hoofdnoteringsbewijzen voor Wenen/Madrid;
geen herhaling van de afgeronde profielen of Artois/Senus zonder nieuw bewijs.
Rechtenvragen blokkeren alleen de daarvan afhankelijke openbare koersfeed.


### Madrid: 109 kandidaten; Wenen: 54 juridische identiteiten; vaste Work-opdracht vervangen

Het volgende bouwblok heeft **122 officiële BME SIBE-regels** verwerkt.
De herhaalbare controle houdt **109 Madrid-kandidaten** over: vier bestaande
registeroverlaps, vijf buitenlandse ISINs met nog te bewijzen hoofdnotering
en vier afwijkende activiteitsvlaggen blijven buiten dit register.
De vijf buitenlandse gevallen zijn uitgesteld, niet definitief als een
buitenlandse hoofdnotering aangemerkt. Elk geselecteerd aandeel heeft een
exacte officiële `companyKey`, hoofd-aandeel-ISIN, ticker, EUR en een
momenteel genoteerde uitgevende instelling. Het gepubliceerde bronbewijs
bevat uitsluitend identificatiemetadata, oorspronkelijke bronhashes en
controleerbare hashes van de bewaarde metadata; BME-koersvelden zijn verwijderd.
Zie `research/admission/madrid/` en `scripts/history/madrid-company-review.mjs`.

Voor **alle 54 Weense kandidaten** is de juridische uitgevende instelling
vastgesteld via GLEIFs exacte ISIN-filter en een geldige unieke LEI.
Alle entiteiten hebben status ACTIVE. Ruwe GLEIF-antwoorden en afzonderlijke
beslissingen zijn bewaard onder `research/admission/vienna/gleif-*`.
De eerste inverse ISIN-pagina bij banken is niet compleet; het ontbreken
van het aandeel op die pagina ontkracht de exacte gecertificeerde mapping
niet. Drie bronfouten kregen één begrensde succesvolle herhaling.
Deze identiteit bewijst **geen hoofdnotering of operationele activiteit**.

De toelatingscontrole bewaakt nu expliciete onderzoeksstatussen voor
hoofdnotering én bedrijfsactiviteit. Het overzicht toont deze afzonderlijk
van ontbrekende uitgeveridentiteit. Voor Madrid staan 109/109 van die
inhoudelijke controles open, voor Wenen 54/54. Beide krijgen geen dagfeed
of publieke koersweergave zolang bedrijfsselectie en gebruiksrechten open
staan. De bestaande vijf registers en de twee kandidaat-archiefroutes
(Milaan/Oslo) behouden hun inrichting.

De oude centrale bouwtaak is gepauzeerd en vanuit deze Workchat vervangen
door **Koersplein grote bouwblokken**, ieder uur rond minuut 08. Er is één
actieve centrale taak. De handmatige start daarvan wordt in deze Workchat
uitgevoerd. De taakinterface geeft geen instelbare Work-runtime of minimale
uitvoeringsduur; de overgenomen omgevingsdetails zijn niet beschikbaar.
Een grote toekomstige automatische Work-run is dus nog niet bewezen.
Dit moet aan de eerstvolgende werkelijk uitgevoerde run worden vastgesteld,
niet uit de taaknaam of opdrachttekst worden afgeleid.

**Validatie en publicatie:** volledige lokale `npm test` en GitHub-regressie
[47521740573](https://github.com/maartendubois1975/Koersplein/actions/runs/47521740573)
geslaagd. `TEST_PUBLICATION_EVIDENCE READY` geldt voor exacte softwarecommit
`558330064a66753f294166b99c68516564bc53ed`. Render-deploy
`dep-dca0ia7lk1mc738m80s0` werd live om **13:55:14 Nederlandse tijd**.
De livecontrole om **13:55:47** bevestigde dezelfde SHA,
`HISTORY_TEST_PASSED`, het publicatiebewijs en alle vijf byte-exacte
dagbestanden. Beide nieuwe kandidaatregisters komen byte-exact overeen
met GitHub; het live overzicht bevestigt Madrid 109 en Wenen 54 met nul
ontbrekende uitgeveridentiteiten en afzonderlijke open bedrijfscontroles.
De bestaande vijf markten, archieven en voorspellingen zijn niet gewijzigd.
**Eerste onafhankelijke vervolg:** bewijs hoofdnotering en operationele
activiteit voor Wenen/Madrid met officiële beurs-/uitgeverdocumenten; werk
vervolgens het volgende vrije Europese register uit. Herhaal Artois/Senus
niet zonder nieuw bronbewijs. Open publicatierechten blokkeren alleen de
ervan afhankelijke openbare koersfeed. Stuur geen extra rechtenmails zonder
de nog ontbrekende toestemming.



### Vier dagarchieven herbouwd, 104 open prijsregels opgelost en Wenen gevuld

De vier ontbrekende dagarchieven voor Dublin en Lissabon op **17 en
18 november 2026** zijn opgebouwd uit reeds bewaarde gegevens. De
[prijsbasiscontrole](../research/admission/2026-12-05/dublin-lisbon-price-basis-confirmation.json)
bevestigt alle **83 bestaande handelsregels** tegen de officiële
ongecorrigeerde Euronext-reeks (`adjusted=N`), met identiteit, valuta,
bronhash en exact overeenkomende open/hoog/laag/slot/volume. Dit is
bevestiging van bestaande waarnemingen; er is geen nieuwe prijsreeks
of nieuwe historische provider toegelaten.

De nieuwe herbruikbare [reconstructieroute](../scripts/history/reconstruct-retained-sessions.mjs)
controleert elke oorspronkelijke bestandhash en elke koersregel,
verwerpt onjuiste identiteit/valuta/prijsbasis en tegenstrijdige bronprijzen,
en gebruikt de bestaande archiefschrijver. De bestaande historie bleef
byte-identiek: **nul gewijzigde geschiedenisdocumenten**, geen verschoven
vrijdagwijzers en geen archiefconflicten. Een herhaling bewaart bestaande
sessies; een veranderde koersregel wordt afgewezen.
[Uitkomst](../research/admission/2026-12-05/dublin-lisbon-session-reconstruction.json).

De bestaande begrensde intervalcontrole heeft daarna **13 dagen zonder
handel** bevestigd uit al gearchiveerd officieel bewijs van november.
De oorspronkelijke waarnemingstijd ligt binnen zeven dagen van de
doelsessie; de laatste uitgevoerde transactie ligt ervoor en er staat
geen tegensprekende transactie in de bewaarde reeksen. Oorspronkelijk
onbevestigde regels blijven als bewijs bewaard. Dit is achteraf verkregen
zekerheid en mag niet als vooraf bekende modelinformatie worden gebruikt.
[Uitkomst](../research/admission/2026-12-05/dublin-lisbon-no-trade-reconstruction.json).

**Acht afzonderlijke weergavereferenties** vullen de resterende vier
Lissabon-regels (MLFMV en MLRZE op 17/18 november) en de vier Parijse
regels van 3 december (MLGL, MLHA2, MLIME, MLSJA). De nieuwe
[controlefunctie](../scripts/history/consecutive-display-reference.mjs)
verlangt de exact voorafgaande open beursdag, een officiële nulvolume-
slotreferentie zonder OHLC, hetzelfde officiële vorige slot, dezelfde
ISIN/MIC en gecontroleerde bronidentiteit. Een vorige uitgevoerde
candle of een vorige nulvolumereferentie is toegestaan. Koersverschillen,
positief volume op de doeldag en identiteits-/valutafouten worden afgewezen.

Deze acht rijen blijven `SESSION_UNVERIFIED` met `bar:null`; uitsluitend
de weergave toont **vorige officiële slotreferentie als opening**. De
openingsreferentie wordt geen uitgevoerde opening, geen handelscandle
en geen invoer voor nieuwe voorspellingen. Bij de vier nooit verhandelde
Parijs-noteringen ontbreekt valuta in de quoteheader; dit is expliciet
vastgelegd als bestaande EUR-weergave van het goedgekeurde Parijs-register,
niet als nieuw door die header bewezen valuta. Een opgegeven afwijkende
valuta wordt geweigerd. De browser gebruikt dezelfde validator.
[Gedateerd bewijs](../research/admission/2026-12-05/consecutive-display-references.json).

Resultaat voor de **laatste 14 gesloten beursdagen (17 november–4 december)**:

| Markt | Dagarchieven | Volledige open/slot- of referentieparen per dag | Open regels |
| --- | --- | --- | --- |
| Amsterdam | 14/14 | 14/14 | 0 |
| Brussel | 14/14 | 14/14 | 0 |
| Lissabon | 14/14 | 14/14 | 0 |
| Parijs | 14/14 | 13/14 | 1 |
| Dublin | 14/14 | 13/14 | 1 |

Er zijn **104 van 106** open prijsregels opgelost. Alleen **Artois op
23 november** en **Senus op 1 december** missen een uitgevoerde opening
bij positief volume. Hun officiële slotwaarden blijven beschikbaar.
Een vorig slot of VWAP wordt daarvoor niet tot een opening omgedoopt.
De kalender- en koersdekking is geen verklaring van volledige historie
sinds beursgang, gecontroleerde aanpassingen of voorspellinggeschiktheid.

### Nieuwe bedrijfsselectie Wenen en drie extra beurskalenders

De actuele officiële Wiener Börse-bedrijventabel bevat **781 noteringen**,
waarvan **60 gereguleerde regels**. De selectie houdt **54 gewone-aandelen-
kandidaten** over. Fondsen, depository interests, preferente aandelen en
de twee extra AUSTRIACARD-regels zijn uitgesloten; voor AUSTRIACARD is
alleen de prime-marketregel behouden als kandidaat. MTF/global/direct-
markten zijn afzonderlijk uitgesloten van dit gereguleerde marktregister.
Alle 54 ISIN/tickerparen zijn tegen de officiële instrumentheader getoetst.
De selectie bevat geen overlap met de vijf actieve registers.

De herhaalbare [parser en selectieregels](../scripts/history/vienna-company-review.mjs)
zijn beproefd op de bewaarde ruwe bedrijventabel. De
[54 kandidaten](../research/admission/vienna/candidate-companies.json)
hebben een eigen cataloguscontract en staan klaar voor de bestaande
browsercatalogus en bedrijfsdetailroute. Het
[selectiebewijs](../research/admission/vienna/company-review-2026-12-05.json)
bewaart de uitgesloten regels en bronhashes. Een issuer-ID is niet
gefabriceerd: huidige hoofdnotering, uitgevende instelling, operationele
activiteit en bronrechten moeten nog per kandidaat worden afgerond.
**Wenen is een catalogusvoorbeeld, geen operationele koersfeed.**

De gedeelde kalenderroute ondersteunt nu ook **Xetra, Wenen en Madrid
voor 2026 en 2027**. Officiële beurskalenders en jaarafsluitingsberichten
zijn per jaar aan het register gekoppeld. De verschillen tussen gesloten
feestdagen en handelsdagen, Madridse halve kerstdagen en de verkorte
slotdag op 30 december 2026 in Xetra/Wenen zijn getest. De
verwerkingsgrenzen zijn conservatieve onderzoeksgrenzen: Xetra wacht
tot na de verlengde retailhandel; definitieve bronpublicatietijden blijven
bij bronintegratie te toetsen. Geen extra dagelijkse verzameling aangezet.
De bestaande matrix verzamelt alleen Milaan en Oslo automatisch.

De volledige lokale `npm test` en de gerichte nieuwe regressies slagen.
De officiële bronadapter bewaart nu ook het werkelijke requestvenster en
`adjusted`-argument; de referentiecontrole weigert een gecorrigeerd of
ongeldig request. De [volledige GitHub-regressie](https://github.com/maartendubois1975/Koersplein/actions/runs/47519312642)
slaagde met `TEST_PUBLICATION_EVIDENCE READY` voor
`c7e15b106befac2a802e72a56351c2cd526da4d3`. Render-deploy
`dep-dca05fnlk1mc738l25c0` staat sinds **5 december, 13.27 uur
Nederlandse tijd** live met exact die commit. De livecontrole bevestigt
de software-SHA, `HISTORY_TEST_PASSED`, het publicatiebewijs, de vijf
vrijdagbestanden en de openingsreferentiefile. Ook de vier nieuwe
dagarchieven en het 54-bedrijvenregister van Wenen zijn byte-voor-byte
tegen de gepubliceerde bestanden vergeleken. Het live statusbestand
bevestigt 70/70 recente dagarchieven en **12.568/12.570** toepasbare
koers-/referentieparen. De twee resterende gaten zijn uitsluitend de
hiervoor genoemde openingskoersen. Vier catalogusvoorbeelden zijn
zichtbaar: Milaan 360, Oslo 244, Athene 89 en Wenen 54.
Productie en Cloudflare zijn onaangetast.

Eerste onafhankelijke vervolgstap: de 54 Wenen-kandidaten toetsen op
issuer/hoofdnotering/operationele activiteit en de officiële gereguleerde
Madrid-bedrijfsselectie voorbereiden. Bronrechten blijven een afzonderlijk
werkspoor, zonder de bedrijfsselectie stil te leggen. Artois/Senus zijn
in dit blok nogmaals exact gedateerd gecontroleerd: de officiële bron
publiceert nog steeds geen opening. De
[hercontrole](../research/admission/2026-12-05/remaining-opening-recheck.json)
legt datum, positief volume, slot en bronhash vast. Herhaal deze twee
zelfde controles niet in iedere uurtaak; hervat dit specifieke herstel
alleen bij werkelijk nieuw transactiebewijs of een broncorrectie.
De bronvraag voor Milaan/Oslo blijft in de verstuurde Euronext-aanvraag;
er is bij de laatste inboxcontrole nog geen antwoord gevonden.
De extra e-mailtoestemming is niet ontvangen.



### Parijse slotreferenties hersteld, dagelijkse tapecontrole en recente dekking

De dagcollector verloor voorheen de officiële slotreferentie wanneer de
opening of de handelsstatus onbevestigd bleef. `euronextDailySnapshot`
geeft nu ook de hash en ophaaltijd van de bron door. De officiële
statusroute bewaart een afzonderlijke, exact gedateerde `sourceClose`.
De collector behoudt deze bij een ontbrekende handelscandle. De bestaande
browservalidator toont de slotreferentie zonder er een uitvoering of
openingskoers van te maken. Identiteitsfouten krijgen geen slotbewijs.

Acht officiële slotreferenties zijn opnieuw aan de bewaarde Parijse
regels van 3 en 4 december toegevoegd: MLSJA, MLHA2, MLIME en MLGL.
Het [herstelbewijs](../research/admission/2026-12-05/paris-closing-recovery.json)
bewaart de eerdere snapshot-hashes en de bronhash per aanvulling.
Het [officiële vrijdagtransactiebestand](../research/admission/2026-12-05/paris-friday-tape-recovery.json)
bevestigt activiteit op XMLI en geen meldingen voor deze vier ISIN's.
De slotreferenties sluiten aan op de vorige beursdag. De bestaande
strenge tapevalidator heeft daardoor alle vier vrijdagregels als
`NO_TRADES` bevestigd: Parijs heeft op 4 december **521 TRADED en
143 NO_TRADES**, nul onbevestigde regels. Openingsreferenties zijn
expliciet referenties; er zijn geen vier handelscandles gemaakt.
De eerdere onbevestigde regels blijven in het bewijs opgenomen.

De bestaande dagelijkse archiefjob voert voortaan na gewone archivering
ook een begrensde tapecontrole uit. Alleen actuele onbevestigde regels
met een hashgebonden nulvolumereferentie én een opgeslagen vorige
beursdag veroorzaken een download. Een verkeerde datum, ontbrekend
bestand of bronfout blijft een afzonderlijke melding voor die markt.
De oorspronkelijke dagarchivering en de bestaande scheduler/publicatie
blijven leidend. Ontbrekende referentiekoersen worden niet ingevuld.
De automatische controle is met tijdelijke data beproefd: geen verzoek
zonder doelregels of vorige sessie; bronuitval bewaart de dagsessie;
exacte sessie en bronhashes worden vastgelegd. De eerste nieuwe
geplande uitvoering moet de integratie nog operationeel bevestigen.

De statuspagina heeft een kalendergestuurd venster van de laatste
**14 gesloten beursdagen**, inclusief dagarchieven, volledige koersparen,
aandeel referenties en een concrete herstellijst per datum/ISIN/ticker.
Dit is apart van historische OHLCV-volledigheid en gebruikt dezelfde
prijs- en referentievalidators als de website. Op 5 december loopt het
venster van 17 november tot en met 4 december. Amsterdam en Brussel
zijn 14/14 volledig. Dublin en Lissabon missen elk de dagarchieven van
17 en 18 november. Artois 23 november en Senus 1 december missen nog
uitvoeringsbewijs voor de opening; de vier Parijse referentiedagen van
3 december hebben alleen hun slotreferentie. Die gaten worden getoond.

### Xetra: herhaalbare instrumentselectie zonder onjuiste hoofdnotering

De nieuwe T7-referentieparser verwerkt het officiële puntkommaformaat,
kolomnamen, aanhalingstekens, datum, beurs, instrument-ID en status.
Het [identiteitsdossier](../research/europe/2026-12-05/xetra-identity-review.json)
bevat 1.747 aandelenregels uit 5.585 instrumenten: 3 inactief,
132 al in een operationeel register, 304 met een Frankfurt/Xetra
IPO-beurscode en 1.308 met een andere IPO-beurscode. De 3.838 overige
instrumenten (ETF/ETN/ETC) gaan niet naar de aandelenbeoordeling.
Het oorspronkelijke [T7-bestand](../research/europe/2026-12-05/t7-xetr-reference.csv.gz)
is ook gecomprimeerd bewaard; de ongecomprimeerde SHA-256 sluit exact
aan op het parserdossier. Het is referentiemateriaal voor 7 december,
geen bewijs van de actuele selectie of een dagelijkse koersbron.
De 304 vormen een onderzoeksgroep, geen toegelaten bedrijfsregister.
Meerdere aandelenklassen, operationele activiteit, uitgevende instelling
en huidige hoofdnotering vragen afzonderlijk bewijs.

De officiële [Reference Data Guide, veld 65](https://www.cashmarket.deutsche-boerse.com/resource/blob/2760620/c30dc4599d3d756bbb6ed494bbe54862/data/Cash_Markets_Instrument_Reference_Data_Guide_v.1.0.pdf)
definieert Primary Market MIC als de markt waar de eerste IPO plaatsvond.
De eerdere eenvoudige uitleg als huidige primaire beurs is aangescherpt.
Het bronbestand draagt 7 december 2026; het blijft toekomstig bewijs.
Geen Xetra-bedrijf of koers is operationeel toegelaten. De Europese
statuslaag controleert het dossier op hash en toont de bronversie en
open hoofdnoteringsvragen. Een gewijzigde bewijsfile wordt afgewezen.

Lokale volledige `npm test` en de aanvullende gerichte regressies zijn
geslaagd. De [volledige GitHub-regressie](https://github.com/maartendubois1975/Koersplein/actions/runs/47487382771)
is geslaagd met `TEST_PUBLICATION_EVIDENCE READY` voor
`5fa99a315d54d51a4f4b90d3a9182d77d2d12bfd`. Render-deploy
`dep-dc9qlugjo6nc739af5b0` staat sinds **5 december, 07.13 uur
Nederlandse tijd** live met exact deze commit. De livecontrole bevestigt
de SHA, `HISTORY_TEST_PASSED`, het publicatiebewijs en de hashes van
alle vijf dagbestanden. Alle vijf markten hebben op vrijdag nul
`SESSION_UNVERIFIED`-regels. Het nieuwe 14-dagenoverzicht en het
Xetra-dossier met 304 te onderzoeken Frankfurt-IPO-noteringen zijn
ook uit het publieke statusbestand geverifieerd.

De [Dublin/Lissabon-broncontrole](../research/admission/2026-12-05/dublin-lisbon-retained-session-review.json)
identificeert 83 bewaarde handelsregels op de vier ontbrekende beursdagen:
15 + 15 in Dublin en 27 + 26 in Lissabon. Hun bestaande bronbestanden
hebben geen expliciet bewezen ongecorrigeerde prijsbasis. Daarom zijn
geen dagarchieven gecreëerd en geen oude koersen tot officiële dagkoers
opgewaardeerd. Identiteit, valuta, bronbestandhash en regelhash zijn per
waarneming vastgelegd, zonder nieuwe netwerkverzoeken.

Eerste onafhankelijke vervolgstap: de prijsbasis van deze 83 bewaarde
waarnemingen tegen exact bronbewijs verifiëren en de overige 17 regels
beoordelen voordat vier nieuwe dagsessies worden opgebouwd;
daarnaast de 304 Xetra-IPO-kandidaten toetsen op de huidige hoofdnotering,
aandelenklassen en operationele activiteit. Bronrechten blijven per
nieuwe beurs afzonderlijk open; de extra e-mailtoestemming is niet ontvangen.


### Europese aansluitlaag en Athene

De bestaande dagelijkse kandidaatverzameling leest haar markten nu uit
[data/europe-admission-plan.json](../data/europe-admission-plan.json).
De actieve invoer blijft via de bestaande GitHub-dagworkflow lopen.
Het gedeelde register bevat alle **26 overige Europese beursinventarissen**,
met samen **6.006 instrumentposities** uit de bewaarde catalogi.
De controle signaleert **139 posities** die al in een van de vijf
operationele registers voorkomen. Dit zijn inventarisaantallen op basis
van de bewaarde bronnen. Bedrijfsselectie, hoofdnotering en actuele
bronrechten blijven per nieuwe beurs te bewijzen.

De statuspagina toont per beurs de beoordeelde selectie, overlap,
kalenderjaren, aanwezige bestandsadapter, automatische verzameling en
open aansluitwerk. De oudere SOURCE_PREFLIGHT/APPROVED-labels in het
bronregister vormen daarbij geen bewijs van operationele toelating.
De bestaande register- en issuercontroles bepalen de open
identiteitsvragen.

**Athene** gebruikt voortaan de beoordeelde selectie van **89 kandidaten**,
82 op XATH en 7 op ENAX, in de bestaande browsercatalogus en
bedrijfsdetailpagina's. De selectie is vergeleken met de vijf
operationele registers en bevat geen overlappende ISIN.
Het registercontract bewaart de identiteitshash.
[Selectie](../research/admission/athens/candidate-companies.json).

De bestaande kalenderroute ondersteunt nu XATH en ENAX in 2026/2027
op basis van het Athene-dossier en de officiële
[kalenderpagina](https://athens.euronext.com/en/trade/trading-model/calendar).
Het cashmarktschema eindigt regulier om 17.20 uur lokale tijd.
Voor de voorbereide bestandsverwerking is 18.00 uur in Europe/Athens
als conservatieve verwerkingsgrens gekozen. Bij een officiële
publicatieroute moeten publicatiemomenten en uitzonderingen opnieuw
tegen die route worden getoetst.

De nieuwe Athene-bestandsadapter verwerkt de gereguleerde en
Growth-bestanden gezamenlijk, controleert datum en identiteit en
bewaart de output met de bestaande archiefversleuteling.
De Growth-prijzen worden uit tienduizendsten omgezet. Geen uitvoering
met een officiële referentie krijgt `NO_TRADES`, een ontbrekende
notering of onvolledige regel krijgt `SESSION_UNVERIFIED`.
De CLI verwerkt lokaal aangeleverde bestanden en schrijft een nieuw
versleuteld resultaat buiten de checkout.

```sh
node scripts/history/collect-athens-session.mjs --session YYYY-MM-DD --regulated MAIN.txt --growth GROWTH.txt --output /outside/checkout/ATHENS.json
```

De end-to-end proef gebruikt gegenereerde prijsregels voor alle
89 echte onderzoeksidentiteiten. Versleutelen en ontsleutelen,
identiteitsfouten, ontbrekende regels, referentiedagen en kalendergrenzen
zijn beproefd. De drie catalogusvoorbeelden (Milaan, Oslo en Athene)
zijn via de normale browseringangen getest. De lokale `npm test`
is geslaagd. De [volledige GitHub-regressie](https://github.com/maartendubois1975/Koersplein/actions/runs/47484580450)
slaagde voor `a4ed0d2c5d06bb9754467d8f9c29422743a05d7f` met READY.
Deze software staat sinds **5 december, 06.40 uur Nederlandse tijd**
live op de testsite, Render `dep-dc9q6gu8bjmc73801pgg`.
De exacte SHA, het publicatiebewijs, HISTORY_TEST_PASSED en de vijf
dagbestandhashes zijn live geverifieerd. De publieke status bevat
26 Europese inventarissen en drie beoordeelde catalogi. De publiek
geladen Athene-catalogus bevat 89 kandidaten. Ook de normale CLI met
twee gegenereerde invoerbestanden, uitsluitend versleutelde uitvoer,
bestandsrechten 0600 en afwijzing van een symlink naar de checkout
zijn beproefd. Werkelijke automatische Athene-invoer blijft afhankelijk
van de toegestane bronroute. De centrale marktmatrix voert voorlopig
Milaan en Oslo automatisch uit.

Xetra, Madrid, Wenen, Stockholm, Kopenhagen en Helsinki hebben
bronsporen in het centrale aansluitregister. De overige inventarissen
hebben per beurs concrete ontbrekende onderdelen. Voor de volgende
bronproef zijn de officiële Xetra-instrumentenbestanden, BME EOD,
Wiener Börse Market Data Sales en Nasdaq Nordic Reference/EOD als
afzonderlijke productroutes vastgelegd.

Een [nieuwe Xetra-bronmeting](../research/europe/2026-12-05/xetra-reference-review.json)
bevat 5.585 instrumenten in het officiële referentiebestand.
Het bronbestand is gedateerd op **7 december 2026** en daarom uitsluitend
voorbereidingsbewijs voor een volgende sessie. Er staan 1.744 actieve
gewone-aandelenregels in, waaronder 234 met XFRA als primaire MIC.
Een primaire MIC XFRA en handel op XETR moeten expliciet op
beursgroepniveau worden beoordeeld. Alleen filteren op primaire MIC
XETR levert één regel op en zou veel Duitse hoofdnoteringen missen.
ETF's, ETN's en ETC's zijn afzonderlijk geteld. De bronhash en exacte
downloadlink zijn vastgelegd.

De [broncontacten voor vijf leveranciers](../research/europe/2026-12-05/source-contacts.json)
zijn aan officiële contactpagina's of documenten gekoppeld. De vraag
om toestemming voor die extra e-mailaanvragen staat nog open.
De eerdere aanvraag voor Milaan en Oslo was al verzonden.
De volgende onafhankelijke stap is Xetra-issuerselectie op de bewezen
beursgroeptoewijzing en een toegestane Athene-bronroute vaststellen.


### Zes openings- en slotparen hersteld bij afwijkend volume

De zes vrijdagregels BPE, ENI, YAR, SALM, GJF en KID hebben bevestigde
open/hoog/laag/slotwaarden en een bevestigde laatste transactie tegen
de oorspronkelijke tape. Alleen het volume wijkt af. De collector
bewaart voortaan de gecontroleerde opening en het officiële slot in
het versleutelde archief, met een afzonderlijke verificatiemethode,
`volume: null` en `volumeStatus: UNVERIFIED`. De volledige
OHLCV-status blijft `SESSION_UNVERIFIED`. Een koersverschil,
transactiewijziging, conflict of ongeldige dagregel kan dit pad niet
gebruiken.

Voor vrijdag 4 december zijn de zes koersparen versleuteld
aanvullend opgeslagen:
[Milaan](../research/admission/daily/2026-12-04/XMIL-price-confirmations.json)
en [Oslo](../research/admission/daily/2026-12-04/XOSL-price-confirmations.json).
De controle gebruikte dezelfde CSV-hashes als het oorspronkelijke
dagarchief en opnieuw opgehaalde ongecorrigeerde beursregels.
Beide payloads zijn met tijdelijke sleutels versleuteld en
teruggelezen. Voor de permanente opslag is de bestaande archiefsleutel
gebruikt. De oorspronkelijke dagarchieven blijven als eerste opname
bewaard. De statuspagina toont de zes aanvullende bevestigingen.
Een fout in een aanvulling geeft een afzonderlijke melding bij het
oorspronkelijke archief.

De gerichte regressies bevestigen prijsbehoud bij uitsluitend
volumeverschil, afwijzing van prijsconflict, gewijzigde bronwaarden
en de statusweergave. Een aanvullende tijdelijke proef wijzigde de
tapehash van beide aanvullingen. Beide werden afgewezen en de
oorspronkelijke archiefstatus bleef geldig. De
[volledige GitHub-regressie](https://github.com/maartendubois1975/Koersplein/actions/runs/47483052384)
slaagde voor `bba331a91e3fe1327c9d9f51804fe6e11e28ea28` met READY.
Render `dep-dc9ptrflk1mc7383u8o0` ging op 5 december om **06.21 uur
Nederlandse tijd** live met deze commit. De bestaande verifier bevestigt
LIVE_VERIFIED voor de exacte SHA, HISTORY_TEST_PASSED, het
publicatiebewijs en de vijf dagbestandhashes. De live status meldt
aanvullend BPE en ENI in Milaan, YAR, SALM, GJF en KID in Oslo.
De koersparen staan in de versleutelde aanvullingen. Hun volume blijft
onbevestigd. De volgende reguliere dagcollector bewaart deze
prijsverificatie automatisch bij een uitsluitend afwijkend volume.


### Bronrechten per product beoordeeld

De [actuele voorwaarden van de vertraagde transactiebestanden](https://marketdata.euronext.com/data-reporting-service/trades-file)
behandelen kosteloos gebruik en distributie afzonderlijk. Bij
distributie gelden bronvermelding en een disclaimer. Betaalde toegang
en commercieel voordeel kunnen een overeenkomst vereisen. De oude
algemene formulering dat Euronext-data uitsluitend intern kosteloos
bruikbaar is, is daarom te ruim. Deze voorwaarden horen specifiek bij
de vertraagde pre- en post-tradebestanden. Zij bevestigen op zichzelf
geen recht voor de historische Euronext Live-dagtabellen die de
officiële slotreferenties leveren. De resterende publicatievraag gaat
over dat exacte product en blijvende openbare dagreeksen. Een
herbeoordeling van een specifieke bron heeft geen effect op de vijf
bestaande operationele broncontracten.

Met expliciete toestemming van Maarten is op **5 december 2026** een
aanvraag naar `databyeuronext@euronext.com` verzonden vanuit zijn
Gmail-account. De verzendbevestiging vermeldt SENT. De aanvraag benoemt
de gratis publieke testwebsite, automatische verzameling, officiële
opening en slotreferentie, blijvende gratis historische weergave,
de transactiebestanden en de twee Euronext Live-endpoints. Er is
gevraagd welke kosteloze bron en voorwaarden dit dekken en of een
registratie of ontheffingsprocedure nodig is. Het antwoord is nog open.
Hervat de rechtenvraag bij het antwoord op deze concrete aanvraag.


### Vrijdagverwerking en dagelijkse archiefstatus

De [geplande vrijdagrun](https://github.com/maartendubois1975/Koersplein/actions/runs/47400993719)
slaagde voor alle vijf operationele markten, de twee kandidaatcollectors,
beide archieven en beide volledige regressies. Kandidaatcollectie eindigde
om 18.46.16 UTC, archivering startte om 18.46.18 UTC. De wachttijd is
**2 seconden**, tegenover 3 minuten en 43 seconden op 3 december.

De vijf operationele dagbestanden in GitHub staan op **4 december**.
Milaan heeft 294 bevestigde transactieregels, 63 zonder handel en
3 onbevestigd. Oslo heeft 223 bevestigde transactieregels, 17 zonder
handel en 4 onbevestigd. Beide versleutelde archieven zijn aanwezig.

De [hercontrole van zes volumeverschillen](../research/admission/2026-12-05/friday-volume-review.json)
bevestigt de oorspronkelijke tape-CSV-hashes. Bij BPE en ENI in Milaan
en YAR, SALM, GJF en KID in Oslo komen alle prijsvelden overeen met
de tape. Het officiële volume wijkt af. Er zijn geen
transactiewijzigingen gerapporteerd. De regels blijven onbevestigd.
Bij KID is het verschil gelijk aan het buiten-orderboekvolume.
YAR, SALM en GJF hebben daarnaast op 4 december gepubliceerde
meldingen voor uitvoeringen van 3 december in het bestand. Die horen
niet bij de sessie van 4 december. Dit zijn gerichte vervolgvragen voor
de volumegrondslag, geen bewijs om de afwijkende dagregels toe te laten.
ESIGM betreft daarnaast de eerder bewezen beëindigde notering.

Ook de vier onbevestigde Parijs-noteringen van 4 december zijn gericht
herhaald: MLSJA, MLHA2, MLIME en MLGL. Alle vier officiële dagregels
melden nul volume, geen uitgevoerde open/hoog/laag en een slotreferentie.
De quotes hebben geen laatste uitgevoerde handelsdatum. De rijen blijven
onbevestigd en krijgen geen geconstrueerde openingskoers.

De statuspagina toont voortaan per kandidaatmarkt de laatst gesloten
sessie, controle van de versleutelde archiefstructuur, aantallen en
openstaande identiteit/statusredenen. Ontbrekend of ongeldig archief
krijgt een eigen melding. De projectie bevat geen koersinhoud of
sleutelmateriaal. De controle gebruikt de bestaande register- en
archiefvalidatie. Structuurvalidatie bewijst geen ontsleuteling van de
payload. Dezelfde bestaande Render-build genereert het statusrapport.

De [volledige regressie voor de statusuitbreiding](https://github.com/maartendubois1975/Koersplein/actions/runs/47478394942)
slaagde voor `45e1c163b4da4f368e851c1e07ef69cf7008683c` met
`TEST_PUBLICATION_EVIDENCE READY`. Ontbrekende dagarchieven en een
beschadigde envelope zijn aanvullend in een tijdelijke directory
beproefd. De onafhankelijke statusmelding en de vijf operationele
markten bleven beschikbaar.

Deze softwarecommit staat sinds **5 december, 05.28 uur Nederlandse
tijd** live op de [testsite](https://koersplein-test.onrender.com/status/),
Render `dep-dc9p4m97lnhs739b7lm0`. De exacte Render-SHA,
`HISTORY_TEST_PASSED`, het publieke publicatiebewijs, de vijf
dagbestandhashes en de twee kandidaatarchiefstatussen zijn live
geverifieerd. De vijf markten tonen vrijdag 4 december.

Hervat inhoudelijk met de zes volumeverschillen. Vraag gericht naar de
volumedefinitie van de officiële dagregel, met name buiten-orderboekhandel
bij KID en de op vrijdag gepubliceerde donderdagtransacties bij YAR,
SALM en GJF. Bewaar de oorspronkelijke archieven. De nieuwste
dagrun heeft de wachttijdverbetering in de echte geplande keten bewezen.
De volgende reguliere sessie is maandag 7 december.

## Vorig checkpoint — 4 december 2026

### Oslo: nul volume met onbruikbare latere quote

De hercontrole van 3 december voor **Arctic Bioscience** (ABS,
NO0010859580, MERK) en **Bien Sparebank** (BIEN, NO0012706763, XOSL)
liet voor beide noteringen nul officieel volume en geen uitvoering in
de Oslo-tape zien. De tape-CSV heeft dezelfde SHA-256 als de opgeslagen
dagreview: `5ae60a73708f9f3924ef659897266b2007c75572898100fea9a197483f43f552`.
De quotes bevestigen de noteringsidentiteiten, maar hun laatste
handelsdatum staat inmiddels op 4 december. Daarmee zijn ze niet
bruikbaar als gedateerd bewijs dat er op 3 december geen handel was.
De bronhashes van de nieuwe dagregels zijn
`3c6d24ab4e7d0d13a633441e23e6cf4553756d7b534b7ae187710e0d2c274312`
(ABS) en `98710786b517dc50d874ac122ab0c6a19e1b9b686384271dd5ad12f19e8a9e92`
(BIEN). Kongsberg matchte in dezelfde hercontrole op prijsvelden en volume.

De [oorspronkelijke dagreview](../research/admission/daily/2026-12-03/XOSL.json)
bevat voor beide noteringen wél de juiste gedateerde quote, met laatste
handel op **2 december**, en heeft daarom voor beide al `NO_TRADES`
vastgelegd. ABS-quotehash:
`2f6da609d43c0878c657ef3da9e527a276683111d2e5b69ba212b41df1878e34`.
BIEN-quotehash:
`aca337808e9a8d7f856d89a69d9824fe3c83897286c1f1ba81b1178045f9bdd8`.
De twee onbevestigde regels uit de latere replay zijn dus geen gaten in
de oorspronkelijke dagreview. Kongsberg is de enige onbevestigde regel
van die oorspronkelijke review. Daarvoor is onafhankelijk bronbewijs
vastgelegd in de eerdere sectie hieronder.


De kandidaatcollector benoemt dit geval voortaan met
`CANDIDATE_ZERO_VOLUME_NEEDS_DATED_TRADE_PROOF`. De rij blijft
onbevestigd en wordt niet meer meegenomen in de gerichte retry voor
prijs- of volumeverschillen. Het bestaande pad met een passende,
gedateerde quote kan nog steeds `NO_TRADES` opleveren. De regressie
toetst beide uitkomsten met echte dagbestanden en een gesimuleerde
latere handelsdatum. Het oorspronkelijke dagarchief blijft bewaard.

Op het moment van deze controle was de laatste geplande GitHub-run de
[run van 3 december](https://github.com/maartendubois1975/Koersplein/actions/runs/47178496564).
Zodra de volgende geplande run een gesloten sessie verwerkt, vergelijk
de kandidaatcollectie- en archieftijdstippen en controleer voor beide
markten de nieuwe versleutelde payload.

### Vastgelopen dagregels gericht herhalen

De bestaande kandidaatcollector voor Milaan en Oslo kan per beursdag
één extra uitvraag doen voor maximaal twaalf officiële dagregels die
niet met de transacties overeenkomen. Dezelfde tape blijft het
referentiepunt. De nieuwe bronregel wordt alleen opgenomen als die via
de bestaande controles een bevestigde transactie oplevert. De eerste
bronopname en herhaling blijven buiten de checkout beschikbaar voor
replay. Reeds gearchiveerde broninhoud wordt niet overschreven.
De aanleiding is Kongsberg op 3 december, waarvoor de latere officiële
dagregel met exact dezelfde tape wel overeenkwam. De beëindigde
ESIGM-notering komt niet in aanmerking voor de herhaling.

De gerichte lokale regressies voor beide kandidaatmarkten zijn
geslaagd. De [volledige GitHub-regressie](https://github.com/maartendubois1975/Koersplein/actions/runs/47352752515)
is geslaagd voor `f4c65253c3f371cb85825c469e18dc9f0f85727f`. Met het Oslo-transactiebestand van 3 december leverden de
online verzameling en de offline replay dezelfde payloadhash op.
ABS en BIEN weken ook na een tweede uitvraag af en bleven onbevestigd
in de hercontrole. Een tweede offline proef simuleerde een ontbrekende
eerste dagregel voor Kongsberg. Met de echte herhaalde bronregel
werd Kongsberg bevestigd zonder ABS en BIEN te promoveren.
De oorspronkelijke dagarchieven zijn behouden.

De beursdag van 4 december was bij dit onderzoek nog niet gesloten.
De timing en de nieuw verzamelde archieven worden bij de volgende
geplande run beoordeeld. De collectorwijziging draait via de
ontwikkelbranch. De huidige live testversie staat hieronder.

### Publicatiebesluit en Xetra-bronproef

- **Milaan en Oslo.** De [actuele Euronext-voorwaarden van oktober 2026](https://connect2.euronext.com/sites/default/files/documentation/data/EMDA%20General%20Terms%20and%20Conditions%20and%20Policies%20%28effective%201%20October%202026%29_3.pdf)
  maken onderscheid tussen intern gebruik, gelicentieerde distributie
  en distributie tegen vergoeding. De [uitleg van Euronext](https://www.euronext.com/en/data/pricing-specs-agreements/data-agreements-types)
  behandelt levering aan derden als afzonderlijk licentiegebruik.
  Geen concrete toestemming gevonden die de door Koersplein gebruikte
  ongecorrigeerde dagregels én een blijvend openbaar archief voor beide
  segmenten dekt. Versleutelde verzameling loopt door, publieke
  koerspublicatie wacht op die specifieke bronbevestiging.
- **Xetra.** De [voorwaarden bij de vertraagde Xetra-transactiestroom](https://mfs.deutsche-boerse.com/DETR-posttrade)
  bieden kosteloos niet-gecommercialiseerd gebruik en noemen betaalde
  verspreiding en betaalde toegevoegde diensten als licentieplichtige
  voorbeelden. De gegevensbron wordt omschreven als vertraagde
  transparantiedata. De documentatie bewijst geen veld voor het
  officiële slot van een instrument zonder uitvoering in de slotveiling.
  Het [marktmodel](https://www.xetra.com/resource/blob/4209810/f7de0c70add5281e323d151e8a53fb5e/data/T7_Release_13.1_-_Market_Model%20_Xetra.pdf#page=29)
  laat zien dat een afzonderlijke veilingreferentie zonder omzet mogelijk
  is. Zo'n referentie volgt niet uit een bestand met uitsluitend
  transacties. De bronproef blijft daarom bij de vraag welk exact product
  de officiële dagvelden levert en onder welke rechten afgeleide
  dagreeksen blijvend openbaar mogen worden aangeboden.
  De [T7 14.0 functionele specificatie, §13.3.3](https://www.cashmarket.deutsche-boerse.com/resource/blob/4591804/a3209e00271dc60f84539e042cddcda5/data/T7_Release_14.0_-_Functional_Reference_Version_3.pdf#page=216)
  plaatst het officiële slot bij de overgang naar Post-Trading of
  Late-Retail-Trading. Dat maakt een prijs uit de laatste retailtransactie
  ongeschikt als slot. De [WSS-productbijlage](https://www.mds.deutsche-boerse.com/resource/blob/1335198/de12467f774b7ef72f69d3ae8fe46317/data/WSS%20agreement%20%28schedule%20of%20services%20%E2%80%93%20WSS%20batch%29.pdf#page=2)
  noemt Xetra Daily Statistics als afzonderlijk dagbestand en de
  [tariefbijlage](https://www.mds.deutsche-boerse.com/resource/blob/1335206/407d1e73d82be81b55995bedc7730d1b/data/WSS%20agreement%20%28schedule%20of%20fees%20%E2%80%93%20WSS%20batch%29.pdf#page=2)
  vermeldt er €12.012 per jaar voor. Dit product valt buiten de
  kosteloze opdracht. De vertraagde feed blijft de bronvraag voor
  een kosteloze variant.

### Dagverwerking: Milaan en Oslo kunnen eerder archiveren

Binnen de bestaande dagworkflow start het kandidaatarchief zodra de
verzameling voor Milaan en Oslo klaar is. Voorheen wachtte deze stap ook
op de Render-publicatie van de vijf toegelaten markten. Beide
archiefstappen blijven concurrente branch-updates afhandelen via
fast-forward met herverwerking. De twee aangeroepen regressies hebben
ieder hun eigen verzameling bewijs en kunnen elkaar niet annuleren.
De bestaande Render-poort blijft de dagcontrole en regressie voor de
exacte publicatiecommit eisen.

In de geplande run van 3 december startte kandidaatarchivering 3 minuten
en 43 seconden na de laatste kandidaatcollector. De nieuwe afhankelijkheid
verwijdert de wachttijd op de toegelaten markten. Meet de gerealiseerde
doorlooptijd in de volgende geplande run. De deployjob van die vorige
run eindigde met `READY_FOR_RENDER_CONNECTOR`; de bestaande
Render-koppeling verzorgt in dat geval de publicatie.

`5f1664d38c98ebd62cbfff564475129e74b5a72f` is om 15.01 uur Nederlandse
tijd live gegaan op de [testsite](https://koersplein-test.onrender.com).
De [volledige regressie](https://github.com/maartendubois1975/Koersplein/actions/runs/47348831571)
slaagde met `TEST_PUBLICATION_EVIDENCE READY` voor deze commit. Render-deploy
`dep-dc9ceb59el5s73baijog`, `HISTORY_TEST_PASSED`, het publieke bewijs en de
hashes van alle vijf dagbestanden zijn met elkaar vergeleken. Amsterdam,
Brussel, Parijs, Dublin en Lissabon tonen de sessie van 3 december
voor hun vijf registers met samen 899 bedrijven.

Beide kandidaatarchieven voor 3 december zijn versleuteld aanwezig in
GitHub. De oorspronkelijke review telt voor Milaan 308 verhandeld,
51 zonder handel en 1 onbevestigd. Oslo telt 234 verhandeld, 9 zonder
handel en 1 onbevestigd. De opgeslagen review is het verslag van die
verzameling.

- **Milaan, ESIGM (IT0005421885).** De regel betreft een
  [beëindigde notering](../research/admission/2026-12-03/esi-identity-transition.json)
  per 1 december. De opvolger ESI heeft ISIN IT0005412298.
- **Oslo, Kongsberg (NO0013536151).** Op 4 december is de
  [ongecorrigeerde officiële dagregel](https://live.euronext.com/en/ajax/getHistoricalPricePopup/NO0013536151-XOSL)
  van 3 december opnieuw opgehaald. De transacties komen overeen op opening,
  hoog, laag, laatste transactie, slot en volume. De quote bevestigt ISIN,
  handelsplaats en NOK. De CSV-hash komt overeen met de oorspronkelijke
  Oslo-review: `5ae60a73708f9f3924ef659897266b2007c75572898100fea9a197483f43f552`.
  Hash van de opnieuw opgehaalde dagbron:
  `62bda773d5625aeb5969766dd77c116c9481af1a74a904408128b906e69f6df3`.
  De oorspronkelijke versleutelde verzameling blijft bewaard. De
  hercontrole geeft bronbewijs voor deze ene regel.

Hervat bij de eerstvolgende geplande dagrun met de tijdstippen van
`candidate-collect` en `candidate-archive`, de regresresultaten van beide
routes en het versleutelde archief per markt. Voor uitbreiding is de
onafhankelijke bronvraag welke kosteloze Xetra-stroom de officiële
dagvelden en langdurige openbare opslag dekt.

## Eerder checkpoint — 3 december 2026

### Volgende bronproef: Xetra

[Vergelijking koersrechten](../research/europe/2026-12-03/next-market-source-rights.md): Xetra geeft het beste
kosteloze aanknopingspunt voor vertraagde transacties. Voor geen van de vier
routes zijn kosteloze openbare dagkoersen én een openbaar archief bewezen.
Eerst de precieze gebruiksrechten van Xetra vaststellen, daarna de
officiële openings- en slotdefinitie toetsen vóór het bedrijfsonderzoek.
Het onderscheid tussen reguliere handel, retailhandel en officiële
prijsvelden is gedocumenteerd. De gratis feed is niet bevestigd als bron
van die velden. Geen koersdata of operationele configuratie gewijzigd.

### Athene: 89 kandidaten gescreend, publicatierechten blokkeren livegang

[Voorbereidingsdossier XATH/ENAX](../research/admission/athens/README.md):
152 regels uit de twee officiële dagbestanden van 2 december beoordeeld.
89 eerste bedrijfskandidaten (82 hoofdmarkt, 7 Growth) voldoen aan de
onderzoekscriteria; voor alle 89 werd minstens één uitvoering gevonden
in vier sessies. Geen publicatie, schedulerwijziging of prijsarchief.
Voor het kosteloze dataspoor blijft schriftelijke bevestiging nodig
dat het exacte product openbare koersweergave en historisch archief dekt.

### Milaan en Oslo: 14 historische beursdagen besloten gearchiveerd

De periode **13 november t/m 2 december 2026** is afzonderlijk ingeladen
op basis van ongecorrigeerde Euronext-reeksen, met gecontroleerde
bronidentiteit voor alle **604** kandidaatnoteringen in de twee registers.
De 28 bewezen niet-actieve notering/datumcombinaties zijn buiten de
dekking gehouden. Er zijn **8.426 paren** (uitgevoerde openings- en
slotwaarden of afzonderlijk gelabelde referenties) op 8.428 toepasselijke
regels en **8.428 slotwaarden**.

- [Milaan](../research/admission/historical-backfill/2026-11-13--2026-12-02/XMIL.json):
  5.030 paren voor 5.032 toepasselijke regels, op 13 van 14 dagen
  volledig. Voor MARK en VARV op 19 november is het slot wel beschikbaar
  maar geen uitgevoerde opening. OTO op 2 december is aantoonbaar
  buiten het orderboek verhandeld; daarom apart gelabelde vorige
  slotreferentie als opening, geen gefingeerde transactie.
- [Oslo](../research/admission/historical-backfill/2026-11-13--2026-12-02/XOSL.json):
  3.396 paren voor 3.396 toepasselijke regels, alle 14 dagen volledig
  voor de in deze terugblik aantoonbaar geldige noteringen. Oudere
  segmenten blijven afzonderlijk; nog niet toegelaten voorgangers zijn
  niet stilzwijgend in deze telling opgenomen.

De prijsinhoud is versleuteld met de bestaande archiefsleutel en niet
openbaar herpubliceerd. Het dagelijkse eigen archief vanaf 3 december
loopt via dezelfde bestaande dagtaak en is niet door deze terugblik
vervangen. [Betekenis van de labels en
replay](../research/admission/historical-backfill/2026-11-13--2026-12-02/README.md).

Voor de vijf eerder toegelaten markten staat ontwikkelcommit
`6a68d005423d88d281e11638f4c6340f79262ec0` op de testsite (Render
`dep-dc8gjenf3r2c73es63qg`). De exacte build, vijf actuele
dagbestandhashes, zes historische steekproeven, de 114 openingsreferenties
en de drie browserbestanden zijn live geverifieerd. Artois en Senus
zijn daarin nog expliciet onbevestigd.

### Laatste historische herstelronde: 60 van 62 dagbestanden compleet

Voor Glass to Power zijn dertien ontbrekende waarden aangevuld als
**vorige officiële slotreferentie als opening**. De twee opeenvolgende
gedateerde officiële rijen hebben steeds hetzelfde slot, nul volume en
geen uitgevoerde open/hoog/laag. De instrumentquote geeft geen laatste
uitgevoerde transactiedatum. Dit is een referentie, geen onafhankelijk
bewezen afwezigheid van handel en geen wijziging van de handelsstatus.

Voor Toosla 17 november is de openingsreferentie **€0,6668** vastgesteld.
De slotreferentie van het nieuwe ISIN sluit aan bij de ongecorrigeerde
vorige marktwaarde en de [door Toosla bevestigde verhouding 1 op 3.334](https://www.toosla-bourse.com/informations-financieres/informations-reglementees?ID=ACTUS-0-100453).
Hetzelfde referentiebedrag staat onder het nieuwe ISIN in
[ABC Bourse](https://www.abcbourse.com/cotation/altoop?ocid=a2hs). De oude
en nieuwe uitgevoerde koersreeksen blijven gescheiden.

Totaal tot en met 2 december: **60 van 62** bewaarde beursdagbestanden
met openings- en slotwaarden of expliciete referenties. Amsterdam
14/14, Brussel 14/14, Parijs 13/14, Dublin 9/10, Lissabon 10/10.
Er zijn uitsluitend twee ontbrekende openingskoersen: **Artois op
23 november en Senus op 1 december**. Voor beide staat de officiële
slotwaarde er wel. De handelsoverzichten melden positief volume, maar
geen uitvoeringsprijs bij opening. De openbaar gerapporteerde aankoop
bij Artois is geen bewijs van een eerste orderboektransactie; bij Senus
is het gemelde volumegewogen gemiddelde geen opening. De officiële
[Dublin-daglijst van 1 december](https://live.euronext.com/sites/default/files/statistics/dol/DOL2026-12-01.pdf)
bevestigt de exacte Senus-notering, maar vermeldt bij die regel geen
openingsprijs. De weergave laat
voor die twee de opening leeg en vermeldt de reden. De eerstvolgende
zinvolle bron is een volledig transactiebestand voor elk van die twee
datums, inclusief transactietijd en handelstype.

### Historische openingsreferenties: 100 extra waarden uit broncontrole

In het bestaande 14-daagse archief zijn 100 aanvullende openingsreferenties
beschikbaar voor de datumkiezer: Amsterdam 3, Brussel 21, Parijs 76.
[Aanvullend dagbewijs](../data/approved-opening-reference-reviews.json).
Euronext leverde voor ieder geval de bronreferentie bij sluiting, expliciet
nul volume en geen uitgevoerde open/hoog/laag, plus een gelijk officieel
slot of waarderingsslot voor de direct voorafgaande open sessie. De
identiteit is op ISIN, markt en ticker gecontroleerd. De waarden zijn
afzonderlijk vergeleken met gedateerde openbare gegevens van het FD
(Infront), Stock Analysis, ABC Bourse of Zonebourse.

Het overzicht toont **‘overgenomen openingsreferentie’**, niet een
uitgevoerde openingskoers. Geen herclassificatie van historische
handelsstatus, geen wijziging in oorspronkelijke dagbestanden,
handelscandles, grafieken of modelinvoer. De werkelijke waarden komen
uit het bestaande Euronext-spoor; losse bronlinks en hashes onderbouwen
de kruiscontrole. De gegevensreeksen van de tweede bron zijn niet
overgenomen. De exacte testpublicatiecontrole verifieert ook de hash
van het aanvullende bestand.

Met referenties zijn nu **48 van 62** beursdagbestanden volledig
weergegeven: Amsterdam 14/14, Brussel 14/14, Parijs 1/14, Dublin 9/10,
Lissabon 10/10. Er blijven **16 openingswaarden** open: 15 Parijs en
1 Dublin. In Parijs gaat het om 13 datums voor Glass to Power (XMLI),
de eerste dag bij de ISIN-wissel van Toosla en
de positieve-volumezaak Artois (23 november). Dublin betreft SENUS
(1 december, positief volume zonder beursopening). Houd de oudere
alternatieve ISIN's en de nieuwe codes per datum gescheiden.
Boursorama toont bij Glass to Power op 30 november nul als technische
placeholder, niet een bevestigde opening. Het gevonden handelsbericht
van Artois verklaart volume maar geeft geen openingsprijs of orderboek-
tijd; de externe dagkaars is daarmee onvoldoende voor invoer.

### Parijs 2 december: alle 664 openings- en slotwaarden

Vier Euronext Access-noteringen (MLSJA, MLHA2, MLIME en MLGL) hadden beide
dagen een identieke officiële waarderingsreferentie en nul volume op
2 december. De officiële Parijse tape van 2 december had 104 transactieregels
op hun segment en geen enkele regel voor de vier ISIN's, ook niet buiten
het segment. De vorige slotreferentie wordt daarom vanaf deze beoordeling
afzonderlijk als openingswaarde getoond; de bronreferentie van die dag
blijft het slot. Geen extra transacties, historische grafiekpunten of
voorspellingsgegevens toegevoegd.
[Bronhashes en replay](../research/admission/2026-12-03/approved-archive-tape-recovery.json).

Op de ontwikkelbranch zijn nu **40 van 62** opgeslagen beursdagbestanden
volledig: Amsterdam 13/14, Brussel 7/14, Parijs 1/14, Dublin 9/10 en
Lissabon 10/10. Alle actieve regels hebben een slotwaarde. Er ontbreken
**116** openingswaarden: 3 Amsterdam, 21 Brussel, 91 Parijs en 1 Dublin.
De Euronext-historie en de actuele beursquote zijn voor alle 56 betrokken
noteringen opnieuw opgehaald; geen van de oorspronkelijk open dagen
had daarin alsnog een uitgevoerde openingsprijs met positief volume.

Voor SENUS op 1 december en ARTO op 23 november meldde de historische
bron wel positief volume. De herstelroute mag dit niet als nul handel
classificeren op grond van een latere quote; voor SENUS trad dit
bronconflict aantoonbaar op. Voor de overige gaten is afzonderlijk
daggebonden transactiebewijs of een expliciete openingsreferentie nodig.
Het vrij downloadbare bestand voor 2 december is geen bewijs voor oudere
dagen. Zoek vervolgens gericht naar bewaarde volledige tapes of eigen
dagopnamen voor de overige dertien datums, beginnend bij Parijs, en naar
gedateerd uitvoeringsbewijs voor SENUS en ARTO. De vorige testpublicatie
blijft leidend tot de exacte nieuwe commit is geverifieerd.

### Gecorrigeerde noteringshistorie tot en met 2 december

Vier ontbrekende Parijse handelsparen en twee slotreferenties zijn in de
dagbestanden onder de opvolgende ISIN's opgenomen. Twaalf al bekende
Parijse handelsdagen zijn opnieuw aan de beursbron getoetst en onder hun
geldige ISIN ingedeeld. De oorspronkelijke rijen blijven in het
dagbestand als bewijs bewaard. Europlasma op 2 december kreeg het
officiële Euronext-volume, met het eerdere Yahoo-volume in het bewijs.

OCI en Irish Continental Group hebben vanaf de officiële einddatums
de status `NOT_LISTED` in twaalf bestaande dagregels. Deze vragen bij de
dagcollector geen koersen meer op. Historische koersreeksen volgen de
geldigheidsdatum van elk ISIN.

Van 62 beursdagbestanden bevatten er nu 39 beide waarden voor alle
actieve noteringen (Amsterdam 13, Brussel 7, Parijs 0, Dublin 9,
Lissabon 10). Iedere overige actieve regel heeft een slotwaarde.
De opening ontbreekt nog bij 120 regels, waarvan 95 in Parijs. Controleer
voor die openingen alleen aanvullend handel- of referentiebewijs per beursdag.
[Bronnen en telling](../research/admission/2026-12-03/approved-archive-listing-transitions.json).

### Aanvulling van opgeslagen beursdagen tot en met 2 december

Het eigen dagarchief bevat 62 beursdagbestanden over 14 verschillende datums.
Amsterdam, Brussel en Parijs hebben elk 14 bestanden over 13 november t/m
2 december. Dublin en Lissabon hebben er elk 10 over 19 november t/m
2 december. Bij 1.427 bevestigde dagen zonder transacties is de historische
Euronext-slotreferentie toegevoegd, met bron-URL, hash en ophaaltijd.
118 andere regels kregen een officiële slotwaarde, terwijl de opening nog
onbevestigd is. In totaal ontbreken nog 134 paren, gemeten tegen de
oorspronkelijke dagregisters.

Volledige beursdagen per register na aanvulling: Amsterdam 10, Brussel 7,
Parijs 0, Dublin 3, Lissabon 10. Onder de resterende regels zitten drie voor
OCI na de Amsterdamse schrapping en zeven voor Irish Continental Group na
de schrapping in Dublin. Dit zijn bevindingen voor de registercontrole.
De bron voor SENUS op 1 december en voor ARTO op 23 november meldde slot
en positief volume, maar geen opening. De historische route toont de
beursdag via de datumkiezer op de vijf marktpagina’s.
[Herstelrapport](../research/admission/2026-12-03/approved-daily-price-recovery.json).

Exacte testpublicatie `406151cf6c46ccead45d748542b3e41d75d29cd0` is live
geverifieerd. De vijf actuele bestanden, alle 62 historische beursdagen en
de vier aangepaste browserbestanden zijn gelijk aan de GitHub-checkout.
De [regressie](https://github.com/maartendubois1975/Koersplein/actions/runs/47042907479)
slaagde voor deze commit.

Voor de zes overige geheel lege regels in Parijs zijn de opvolgende
ISIN's gecontroleerd. De beurs geeft vier volledige handelsdagen onder
de nieuwe codes en twee slotreferenties. Deze zijn vastgelegd met
bronbewijs in de [opvolgingscontrole](../research/admission/2026-12-03/approved-archive-listing-transitions.json).
Verwerk bij de registercontrole de opvolgers op hun bewezen ingangsdatum
en de twee geschrapte noteringen op hun einddatum. Houd elke prijsreeks
bij haar eigen ISIN en laat een onbevestigde openingswaarde leeg.

### Opening en slot op een beursdag zonder handel

De markt- en aandeelpagina gebruiken dezelfde regel. Op een bevestigde dag
zonder handel toont Koersplein de laatst bevestigde slotkoers als overgenomen
opening. Het slot is de officiële beursreferentie voor die datum wanneer die
beschikbaar is, anders dezelfde overgenomen koers. De datum in de dagtabel
blijft die van de onderzochte sessie. De oorspronkelijke handelsstatus
blijft bewaard. Een onbevestigde sessie of een gesloten beurs krijgt geen
overgenomen dagkoersen. De grafiek en onderzoeksberekeningen gebruiken
de onzekerheidsstatus en krijgen geen gefingeerde uitgevoerde transacties.

### Start eigen beursdagarchief

Vanaf de sessie van **3 december 2026** wordt de eigen openings- en
slotreeks per afgesloten beursdag opgebouwd. Milaan en Oslo gebruiken de
bestaande beurskalenders en kandidaatcollector. De dagtaken blijven
vanuit dezelfde GitHub-workflow lopen. Wacht voor uitbreiding naar
andere Europese markten niet op volledige oude koershistorie. Beoordeel
per beurs de hoofdnoteringen, de dagroute en de rechten voor openbare
dagkoersen. Voeg oudere geschiedenis per bron toe zodra die bruikbaar is.

De kandidaatarchieven bewaren de gecontroleerde opening en slotprijs,
de beursreferentie op een bevestigde dag zonder handel, de status voor
onbevestigde gegevens en de bronhashes. Een referentie krijgt haar eigen
label en er worden geen openingen verzonnen. De actuele Milanese uitvoer
gebruikt de voortgezette ESI-notering en sluit de ingetrokken ESIGM uit.
Het onderliggende onderzoeksregister blijft beschikbaar voor eerdere replays.

De dagelijkse workflow bewaart het versleutelde archief in het passende
reviewbestand. Het openbare GitHub-project bevat alleen het versleutelde
koersarchief en de bestaande beperkte statistiek. De herstelsleutel staat
apart en gaat niet naar GitHub of Render. De bestaande vijf operationele
beurzen bewaren hun daggegevens via de bestaande route. Voor kandidaatkoersen
blijven openbare weergave en volledige historie afzonderlijke stappen.

Voor gecontroleerd herstel, met een uitvoermap buiten de checkout:

```sh
node scripts/history/candidate-forward-archive.mjs DAGBESTAND HERSTELSLEUTEL /buiten/checkout/KOERSDAG.json
```

De daadwerkelijke eerste dagcontrole volgt na het sluiten van de beurzen.
Controleer voor beide beurzen de kandidaatjobs en het veld `forwardArchive`
in `research/admission/daily/2026-12-03/{XMIL,XOSL}.json`. Meld een ontbrekende
uitvoering apart van een dag waarop een notering bevestigd geen handel had.

### Operationele gegevens en livegang

De bestaande [dagworkflow](https://github.com/maartendubois1975/Koersplein/actions/runs/46944881910)
is geslaagd. De 705 historische bronreeksen met 3.543.173 records staan in
GitHub op `abdd1e8`. De kandidaatdagreviews uit die run staan op `683eabb`.
De testsite draait sinds 05.31 uur Nederlandse tijd op exact `683eabb`.
De bestaande projectverifier heeft daarna vijf dagbestandhashes en
`HISTORY_TEST_PASSED` gecontroleerd. De live grafiekdekking bevestigde 792
historiebestanden, waarvan 705 uit het GitHub-archief. De vijf beurzen
publiceren 2 december voor 899 ondernemingen. 722 hadden handel, 171
waren bevestigd zonder handel en zes bleven onbevestigd.
[Livebewijs](../research/admission/2026-12-03/live-verification.json).

De bestaande workflow gaf zonder Render-sleutel `READY_FOR_RENDER_CONNECTOR`.
De volledige regressie was `READY` voor de exacte livecommit. De pin op de
bestaande testservice startte één build. De kandidaatwijzigingen hieronder
staan op de ontwikkelbranch. De vijf operationele bedrijvenregisters en de
bevroren voorspellingen blijven beschermd.

### Kandidaatdata en historische aansluiting

De [dagreview van Milaan](../research/admission/daily/2026-12-02/XMIL.json)
bevestigt na herbeoordeling 306 verhandelde en 52 niet-verhandelde noteringen.
Voor ISP en BAMI kwam het officiële dagvolume overeen met de gedateerde
lijst van Borsa Italiana. Die lijst toont bij elk één transactie meer dan
de vertraagde tape. OTO heeft twee transacties buiten het orderboek en
geen volledige OHLC uit uitgevoerde orderboekhandel. ESIGM is de per
1 december ingetrokken ESI-notering. De voortgezette, hernoemde notering
heeft ISIN IT0005412298. De analyse begrenst de oude historie op 30 november
en voegt de twee koersreeksen niet samen. De oude notering blijft als
expliciete beëindigde identiteit zichtbaar in de bevroren onderzoeksselectie,
zodat de eerder gearchiveerde resultaten reproduceerbaar blijven.
[Beursbewijs](../research/admission/2026-12-03/milan-session-reconciliation.json) ·
[Fusiebewijs en identiteiten](../research/admission/2026-12-03/esi-identity-transition.json).

[Oslo](../research/admission/daily/2026-12-02/XOSL.json) heeft 237 verhandelde
en zeven niet-verhandelde noteringen. De dagreviews bewaren voor alle 59
bevestigde gevallen zonder handel de noteringsidentiteit, de laatst
uitgevoerde handelsdatum en de quotehash. De historiecontrole hergebruikt
nu zulke exacte dagbewijzen. Een later gemeld handelsbericht heropent
uitsluitend de betrokken notering en uitvoeringsdag. De twee reviews zijn
via de bestaande archiveringsroute verrijkt. GitHub bewaart status en
bronhashes. Ruwe kandidaatkoersen en transacties blijven buiten de checkout.

De [volledige historiecontrole tot 2 december](../research/admission/2026-12-03/candidate-history-bridge.json)
verwerkte alle 604 onderzoeksidentiteiten. 594 hadden een oorspronkelijke
reeks en een nieuwe beursrespons. Voor 390 sluit het onderzochte venster
volledig aan, 200 hebben nog open sessies en vier hebben een afwijkende
aansluitdag. Bij 590 overeenkomende aansluitdagen zijn 14.460 volledige
OHLCV-waarnemingen beoordeeld, 189 sessies als geen handel bevestigd en
1.938 open sessies geïdentificeerd. Drie aanvullende sessies blijven
onbevestigd wegens een afzonderlijk dagonderzoek. Dit betreft technische
dekking van het vervolgvenster. Publicatierechten en volledige
noteringshistorie blijven open.

De parallelle [gerichte bronhercontrole](../research/admission/2026-12-03/README.md)
was reeds vastgelegd op `dc1efea` en is gecombineerd met dit blok. Zij
bevestigt zestien betwiste overlapdagen over vier noteringen. Voor GAIN en
CREG blijft bevestiging van 396 historische referentiesessies open. Borsa
Italiana beschrijft voor hun professionele segment een dagelijkse veiling.
Dat vormt geen bewijs van een historische handelsonderbreking of van de
uitkomst per dag. [Beursreglement](https://www.borsaitaliana.it/azioni/mercati/negoziazioni/negoziazioni/negoziazioni.en.htm).

Volgende onafhankelijke stap: zoek datumgebonden officiële controlegegevens
voor de zestien betwiste overlapdagen en voer de ESI-wijziging gedateerd
door in de actuele kandidaatselectie. Houd de oude registerversie
beschikbaar voor herhaling van de eerder vastgelegde dagcontroles.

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
