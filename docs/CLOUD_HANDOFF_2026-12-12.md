# Koersplein · overdracht naar de permanente cloud-bouwomgeving

**Peildatum:** 12 december 2026, Europe/Amsterdam. **Status:** overdracht gereed voor gebruik. De inrichting van de cloudomgeving en het overzetten van de planning vallen buiten deze overdracht.

## Startpunt voor de volgende bouwchat

1. Open [maartendubois1975/Koersplein](https://github.com/maartendubois1975/Koersplein) op **`consolidation-20261116`**. Haal de actuele GitHub-head op. De geverifieerde inhoudelijke basis vóór dit document is `10bba47bf1b77ab075caaf352ca8f7968d8fdcde`. [Voorafgaande regressie](https://github.com/maartendubois1975/Koersplein/actions/runs/48944408789).
2. Lees [AGENTS.md](../AGENTS.md), de bovenste sectie van [de ontwikkeloverdracht](AMSTERDAM_EXECUTION_STATE.md) en [de overdracht van de lokale bestanden](../research/handoff/2026-12-12/README.md). De doorlopende ontwikkeloverdracht bevat bewijs en eerdere per-beursbesluiten. Gebruik gitgeschiedenis om de ontwikkeling van die besluiten terug te lezen.
3. Controleer de laatste [dagrun](https://github.com/maartendubois1975/Koersplein/actions/workflows/amsterdam-staging-schedule.yml), de actuele [TEST-status](https://koersplein-test.onrender.com/data/operations-status.json), de ontwikkelfase en eventuele lopende regressies of uitrol. Werk vanaf de actuele toestand, ook als die afwijkt van deze momentopname.
4. Hervat het eerstvolgende uitvoerbare bouwblok zodra de eigenaar het bouwen hervat. Gedurende de overdracht staan de bestaande chat, planning en hosting zoals ze waren. Houd één centrale bouwopdracht, één dagelijkse koersworkflow en de bestaande TEST-publicatieroute.

De twee lokale auditbestanden, drie onderzoeksuitvoeren en het hervattingsdossier zijn gecontroleerd op GitHub. De oude Windows-checkout kon 1.543 bestandsnamen met een dubbele punt niet uitpakken. De bestanden stonden wel op GitHub. Gebruik in de cloud een schone Linux-checkout van de ontwikkeltak. De repository bewaart code, gegevens en overdrachtsdocumentatie. De volledige chatgeschiedenis blijft in de originele chat. Codex ondersteunt geen overdracht van die lokale chat naar een beheerde Codex Cloud-omgeving. [OpenAI-documentatie](https://learn.chatgpt.com/docs/remote-connections#hand-off-a-chat-between-hosts).

## Visie en waarde

- **Einddoel:** alle aandelenbeurzen wereldwijd aansluiten met gecontroleerde registers van echte, operationele bedrijven, dagelijkse koersopbouw en betrouwbare historische dekking. Eerst Europa, vervolgens de Amerikaanse beurzen en daarna de overige regio’s. De Europese werkvoorraad van 31 markten is een projectinventaris. Controleer bij uitbreiding ook of het markten- en segmentenuniversum volledig is.
- **Onderscheid:** maak het eerste beursjaar van kleine, jonge of pas genoteerde ondernemingen onderzoekbaar. Leg bedrijfsleeftijd en noteringsleeftijd afzonderlijk vast. Volg de eerste handelsdagen, belangrijke bedrijfsgebeurtenissen en de omstandigheden rond uitzonderlijke stijgingen. Behoud ook achterblijvers, overgenomen bedrijven en beëindigde noteringen als historische vergelijkingsgroep.
- **Grote bedrijven als leidraad:** vergelijk kleine ondernemingen met gevestigde sectorgenoten en met brede markt-, sector-, regio- en wereldbewegingen. Onderzoek via welke route veranderingen in de wereld kunnen doorwerken, bijvoorbeeld via financieringskosten, omzet, inputprijzen of marges.
- **Bedrijfsdoel:** bouw in circa twee tot vijf jaar commerciële waarde op voor een mogelijke verkoop. Waarde zit in een duurzaam en controleerbaar gegevensarchief, reproduceerbare modelresultaten, terugkerend gebruik en overdraagbare techniek en rechten. Leg per bron vast welke opslag, publicatie, commerciële toepassing en overdracht zijn toegestaan. Meet later vraag naar bijvoorbeeld volglijsten voor jonge noteringen, signalen en export/API. Dat zijn producthypothesen, geen huidige toezeggingen.

## Werkwijze en technische architectuur

**Werk zelfstandig in het grootste samenhangende bouwblok dat uitvoerbaar is.** Neem een wijziging mee van bronbewijs tot code, regressie en waar passend de bestaande TEST-route. Bundel controles, bescherm gelijktijdige wijzigingen met fast-forward of een gecontroleerde branch-head en geef één concrete hervattingsstap. Als rechten, bronbewijs of een externe reactie werk blokkeren, ga door met onafhankelijk beurswerk. Verstuur externe berichten uitsluitend met uitdrukkelijke toestemming. Doe geen wijzigingen op `main`, productie of Cloudflare.

| Laag | Implementatie en afspraken |
|---|---|
| Bedrijvenregister | [Contracten](../data/company-register-contracts.json) en [validatie](../scripts/history/company-register.mjs). Gebruik beurs/segment-MIC, ISIN, ticker, valuta en waar mogelijk uitgeveridentiteit. Toets hoofdnotering, actieve status en bedrijfsactiviteit. Vervang een goedgekeurd register alleen met onderbouwde toelatingsbesluiten. Vermijd dubbeltelling van bedrijven en het samenvoegen van verschillende effectenlijnen. |
| Toelating en collectie | [Europees toelatingsplan](../data/europe-admission-plan.json), [bronregister](../data/market-source-registry.json), [kalender](../scripts/history/trading-calendar.mjs). Controleer eerst de officiële aandelenpopulatie en een passende kosteloze bron. Beoordeel gebruiksrechten afzonderlijk voor onderzoek, interne opslag en publicatie. Behandel beurskalenders, tijdzones, feestdagen en verkorte sessies expliciet. |
| Dagverwerking | [Centrale dagworkflow](../.github/workflows/approved-daily-session.yml), [collector](../scripts/cloudflare/approved-daily-session.mjs) en [archiver](../scripts/cloudflare/archive-approved-session.mjs). Gebruik de laatste volledig gesloten sessie per beurs. Bewaar succesvolle markten afzonderlijk, ook bij uitval elders. Bewaar bronherkomst, bewijs, koersbasis en officiële slotdefinitie. |
| Opslag | Goedgekeurde snapshots staan onder `data/daily-sessions/{MIC}/{datum}.json`, met marktwijzers `data/daily-session-{MIC}.json` en series onder `data/history/`. De kandidaatarchieven staan onder `research/admission/daily/`. Voor kandidaatprijzen gebruikt de bestaande route versleutelde archieven en prijsloze metadata. GitHub bewaart append-only bewijs. Laat terugwerkende correcties herleidbaar. |
| Historie en grafieken | De bestaande publicatie valideert identiteit, valuta, datum en OHLCV. Render genereert `data/test-history/` voor de goedgekeurde markten buiten Amsterdam. Amsterdam gebruikt zijn bestaande lokale manifest. De website voegt reeksen samen met dezelfde controles. De [historische Cloudflare-architectuur](CLOUDFLARE_FACTORY.md) en SQLite-testadapter blijven referenties. De oude openbare Cloudflare-dagworkflow is op 27 oktober verwijderd. Gebruik die oude opslag voor audit en bestaande historie binnen het toegestane gebruik. |
| TEST | [Operationele afspraken](STAGING_DAILY_OPERATIONS.md) en [uitrolscript](../scripts/cloudflare/deploy-approved-test.mjs). De bestaande Render-static site `koersplein-test` gebruikt `consolidation-20261116`, met automatische Render-builds uit. Uitrol vereist volledige regressie en `TEST_PUBLICATION_EVIDENCE READY` voor de exacte commit. Zet via de bestaande route `KOERSPLEIN_TEST_COMMIT_SHA` op die commit. Verifieer na uitrol Render-SHA, `HISTORY_TEST_PASSED`, status en vijf dagbestanden. Bewaar referenties naar de verificatie. |
| Toegang en overdraagbaarheid | Inrichten met de bestaande GitHub- en Render-toegang, zonder geheimen in GitHub of dit document te bewaren. GitHub Actions en Render hebben eigen toegangscontext. Controleer bronlicenties op bewaartermijn, herverdeling en overdraagbaarheid. De oudere beschrijving van Render-credentials is historisch. De laatste geplande run gaf daadwerkelijk `READY_FOR_RENDER_CONNECTOR` en is via de bestaande connector uitgezet. |

Begin voor aanvullende details bij [REGIE](REGIE.md), [gratis-bronnenbeleid](FREE_MARKET_DATA_POLICY.md), [bronontdekking](MARKET_SOURCE_DISCOVERY_GATE.md), [architectuurbesluiten](CLEAN_ARCHITECTURE.md) en [historieconsolidatie](REGISTER_HISTORY_CONSOLIDATION_2026-11-15.md).

## Actuele werking per beurs

**Laatste geverifieerde TEST-deployment:** Render meldde op 12 december om 07.01 uur Nederlandse tijd live commit `d23c1abf5e97bf7f4f612a4a4d8752bdb4bc86c2`. Die bevat sessies van **11 december 2026**. De [dagrun](https://github.com/maartendubois1975/Koersplein/actions/runs/48850898599) heeft de vijf actieve markten en de twee kandidaatmarkten verwerkt en de regressies voor TEST doorstaan. De tabel gebruikt het publicatiebewijs van die run. De directe live-JSON-opvraag kon tijdens het samenstellen van dit document niet via de lokale shell worden herhaald.

| Beurs | Registerregels | Verhandeld | Bevestigd geen handel | Buiten notering | Sessie onbevestigd |
|---|---:|---:|---:|---:|---:|
| Lissabon (XLIS) | 34 | 26 | 8 | 0 | 0 |
| Dublin (XDUB) | 16 | 14 | 1 | 1 | 0 |
| Amsterdam (XAMS) | 80 | 78 | 1 | 1 | 0 |
| Brussel (XBRU) | 105 | 98 | 7 | 0 | 0 |
| Parijs (XPAR) | 664 | 518 | 140 | 0 | 6 |

- **Milaan (XMIL):** besloten dagarchief t/m 11 december en 360 registerregels. Die dag zijn 301 verhandeld, 57 hebben bevestigde afwezige handel met referentie, ESIGM is uitgeschreven en TFIN blijft open. Onderzoek ook **IDNTT en TFIN van 10 december**. Controleer zowel de officiële ongecorrigeerde koersen als de afwijkende transactiedefinities. Oude historie, eerste-noteringsgrenzen en publieke rechten blijven open. [Dagreview 11 december](../research/admission/daily/2026-12-11/XMIL.json).
- **Oslo (XOSL):** besloten dagarchief t/m 11 december. Van de 244 registerregels hebben die dag **242 actieve noteringen** dekking, waaronder 231 verhandelde en 11 met bevestigde afwezige handel plus referentie. NORSE/XOAS is per 7 december geschrapt en HYPRO/XOSL per 9 december. De replay t/m 10 december kwam uit op **14/14 beursdagen en 3.405/3.405 koersparen**. Bevestigde prijsparen met onbevestigd volume blijven apart. Oudere historie en openbare rechten blijven open. [Dagreview 11 december](../research/admission/daily/2026-12-11/XOSL.json).
- **Athene (XATH/ENAX):** 89 beoordeelde ondernemingen, 82 hoofdmarkt en 7 Growth. De lokale collector en beide officiële bestandsformaten zijn getest. Onderbouw hoofdnotering per bedrijf en bevestig de toegestane automatische bronroute en publieke rechten vóór opname. [Athene-dossier](../research/admission/athens/README.md).
- **Frankfurt/Xetra, Madrid en Wenen:** respectievelijk 336, 108 en 51 kandidaatregels. Het Duitse laatste bedrijfscheckpoint telt 325 van 336 onderbouwde bedrijfsactiviteiten. Per beurs blijven toelatingsbewijs, hoofdnotering, geschikte dagbron, automatische collectie en publieke rechten open. Gebruik de actuele dossiers voor de precieze gaten en voorkom dat een referentielijst wordt aangezien voor actuele handel.

### Alle 31 markten in de huidige Europese inventaris

De aantal- en datumkolommen komen uit de [openbare indexaudit van 11 december](../research/handoff/2026-12-12/koersplein-europa-dekking.json). De **oude openbare index** bevatte 6.984 van 7.104 noteringen met een bruikbare historie-indexvermelding, met 120 ontbrekende vermeldingen. De jongste datum daarin was 26 oktober. Deze kolommen bewijzen geen volledige historie, individuele koerskwaliteit of actuele TEST-collectie. Catalogusaantallen bevatten bredere inventarisregels en verschillen bewust van de kleinere gecontroleerde bedrijfsregisters.

| MIC | Beurs | Inventaris | Historie-index | Zonder indexvermelding | Laatst gemeld in oude index | Huidige Koersplein-status |
|---|---|---:|---:|---:|---|---|
| XBRU | Brussel | 133 | 124 | 9 | 2026-10-26 | TEST actief · 105 registerregels |
| XAMS | Amsterdam | 124 | 114 | 10 | 2026-10-23 | TEST actief · 80 registerregels |
| XPAR | Parijs | 770 | 717 | 53 | 2026-10-26 | TEST actief · 664 registerregels |
| XMIL | Milaan | 401 | 401 | 0 | 2026-10-26 | Besloten dagarchief · 360 registerregels · publicatierechten open |
| XOSL | Oslo | 294 | 294 | 0 | 2026-10-26 | Besloten dagarchief · 244 registerregels · publicatierechten open |
| XDUB | Dublin | 23 | 22 | 1 | 2026-10-26 | TEST actief · 16 registerregels |
| XLIS | Lissabon | 48 | 43 | 5 | 2026-10-26 | TEST actief · 34 registerregels |
| XLON | Londen | 1498 | 1479 | 19 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XETR | Frankfurt / Xetra | 1417 | 1416 | 1 | 2026-10-26 | 336 kandidaatregels · nadere bedrijfs- en noteringstoets, dagbron en rechten open |
| XSWX | Zürich | 445 | 443 | 2 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XMAD | Madrid | 121 | 121 | 0 | 2026-10-26 | 108 kandidaatregels · nadere bedrijfs- en noteringstoets, dagbron en rechten open |
| XSTO | Stockholm | 398 | 398 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XCSE | Kopenhagen | 115 | 115 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XHEL | Helsinki | 144 | 144 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XICE | Reykjavik | 27 | 27 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XATH | Athene | 146 | 146 | 0 | 2026-10-26 | 89 beoordeeld · lokale dagbestandsproef · bronroute en hoofdnotering open |
| XWAR | Warschau | 394 | 394 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XWBO | Wenen | 35 | 35 | 0 | 2026-10-23 | 51 kandidaatregels · nadere bedrijfs- en noteringstoets, dagbron en rechten open |
| XPRA | Praag | 30 | 30 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XBUD | Boedapest | 29 | 29 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XBSE | Boekarest | 89 | 89 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XBUL | Sofia | 158 | 158 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XZAG | Zagreb | 73 | 70 | 3 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XLJU | Ljubljana | 17 | 16 | 1 | 2026-10-22 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XBRA | Bratislava | 9 | 8 | 1 | 2026-10-22 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XLUX | Luxemburg | 14 | 14 | 0 | 2026-10-22 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XMAL | Malta | 33 | 31 | 2 | 2026-10-23 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XCYS | Cyprus | 49 | 38 | 11 | 2026-10-22 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XTAL | Tallinn | 30 | 29 | 1 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XRIS | Riga | 15 | 14 | 1 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |
| XLIT | Vilnius | 25 | 25 | 0 | 2026-10-26 | Geïnventariseerd · bedrijfsselectie, kalender, dagbron en rechten open |

## Historische koersopbouw en eerste beursjaar

- Start vanaf de bewezen eerste handelsdag van de exacte notering. Onderscheid echte beursdebuten, ticker- of segmentwissels, verhuisde hoofdnoteringen, fusies, nieuwe moedermaatschappijen en splitsingen. Koppel voorloperhistorie pas wanneer identiteit, datumreeks en koersbasis onderbouwd zijn. Bewaar beëindigde reeksen.
- Combineer bewijs uit de officiële bron, dagelijkse snapshots en bestaande historie. Valideer onbewerkte en aangepaste prijsbasis, OHLCV, valuta, listinggrens en handelssessie. Scheid werkelijke handel, referentieprijzen bij afwezige handel, onbekend volume en ontbrekende data. Alleen expliciet goedgekeurde berekende referenties komen als zodanig in beeld en horen buiten de modelinput.
- Zoek oudere historie per beurs en bedrijf zodra haalbaar. Een betrouwbaar dagarchief kan intussen doorgroeien. Leg per notering bron, vroegste en laatste dag, aantoonbare gaten, correcties en de datum van aanvang van eigen opbouw vast. Zie [historische grenzen](LISTING_HISTORY_BOUNDARIES_2026-11-29.md) en [Milaan/Oslo](MILAN_OSLO_CONNECTION_2026-11-29.md).
- De lokale audit is veiliggesteld in `scripts/cloudflare/audit-live.mjs` en `scripts/cloudflare/test.mjs`. Het auditrapport controleert alle 31 markten inclusief Amsterdam. Raadpleeg de actuele TEST-status en afzonderlijke koersarchieven voor actualiteit.

## Voorspelling en wereldsignalen

De ontwikkelfase is [MARKET_DATA](../data/development-phase.json) met `researchEnabled: false`. **Nieuwe voorspellingen blijven uitgeschakeld.** De bevroren voorspellingen en het grootboek blijven intact, inclusief fouten en uitkomsten. De toekomstvisie staat in [onderzoek voorspelmachine](VOORSPELMACHINE-ONDERZOEK.md), [onderzoeksregister](RESEARCH_REGISTER.md), [protocol](../RESEARCH_PROTOCOL.md) en [Machine 2-runcontract](MACHINE2-RUN-CONTRACT.md).

1. **Machine 1** legt een bevinding of voorspelling vast met de informatie die op peildatum T beschikbaar was. Het doel is de kans op bijvoorbeeld +20% binnen zes maanden, bereikt door een waargenomen slotkoers vóór het einde van die termijn. Het vaste protocol bevat +10%, +20%, +30%, +50% en +100%, met de daar vastgelegde horizons.
2. **De scorer** vergelijkt pas daarna met echte koersuitkomsten. Bewaar tussentijdse dalingen, tijd tot doel, trefkans, omvang van de steekproef en onzekerheid. Vergelijk met de ongefilterde trefkans en eenvoudig momentum.
3. **Machine 2** gebruikt achterafonderzoek om toetsbare hypotheses te formuleren. Bekende uitkomsten mogen de bevroren voorspelling niet wijzigen. Toets chronologisch, corrigeer meervoudig toetsen en houd overlappende horizons en marktregimes apart. Het vaste protocol noemt Amsterdam voor ontdekking, Brussel voor validatie en Parijs als blind examen. Het onderzoeksregister beschrijft ook een technische Parijs-gate. Bewaar bij hervatting een werkelijk ongeziene markt of periode en leg de gekozen volgorde vast vóór een modeltest.
4. **Wereldinformatie** omvat rente, inflatie, valuta, grondstoffen, krediet, macrocijfers, handel, sancties, beleid, geopolitiek, sector- en ketengebeurtenissen en bedrijfsberichten. Bewaar per gebeurtenis datum van de gebeurtenis, oorspronkelijke publicatie- en beschikbaarheidstijd, bron, bronversie en revisies. Leg de mogelijke blootstelling per bedrijf vast als hypothese, bijvoorbeeld via rentegevoelige financiering, omzetvaluta of grondstofkosten. Toets waar mogelijk het effect op marges en op koersgedrag ten opzichte van markt en grote sectorgenoten. Een gebeurtenis bij een koerssprong bewijst nog geen oorzakelijk of voorspellend verband.
5. **Huidige proef:** [bronregister voor wereldgebeurtenissen](../data/research/world-events-v1.json), [eerstejaarskoppeling](../scripts/research/listing-world-context.mjs) en [test](../scripts/research/test-listing-world-context.mjs). Vijf echte nieuwe noteringen, 116 gecontroleerde koersdagen en twee officiële Amerikaanse publicaties. De precieze publicatiegrens voorkomt gebruik vóór beschikbaarheid. De proef levert context en herleidbaar bewijs. Bedrijfsblootstellingen, margereacties, een grote wereldhistorie en voorspelkracht zijn nog niet empirisch vastgesteld.
6. **Later productgebruik:** een Kanszoeker met historisch vergelijkingsmateriaal, onzekerheid, liquiditeit en positieve én negatieve signalen. Voor één tot vijf aandelen is ook werkelijke spreiding en gezamenlijke kans op het doel relevant. Beoordeel pas na blinde tests hoe deze resultaten publiek kunnen verschijnen.

## Openstaande werkzaamheden en prioriteiten

1. Rond de **Milaan/Oslo**-broncontroles af, houd hun volgende handelsdagen in het archief, verleng oudere historie en bevestig rechten voor het exacte product, het beoogde gebruik en de bewaartermijn. Voor Milaan: IDNTT en TFIN op 10 december en TFIN op 11 december. Bekijk eerst de actuele nieuwste dagreviews. Voor Oslo: bewaak schrappingsgrenzen, volumes en oudere historie. Het bestaande overleg over rechten is in de ontwikkeloverdracht beschreven. Het lokale concept in de overdrachtsmap is bewaard. Verstuur geen nieuwe of dubbele aanvraag zonder toestemming.
2. **Athene** is het eerstvolgende onafhankelijke aansluitblok. Bevestig hoofdnotering voor het geselecteerde universum, toets de toegestane dagbron voor beide segmenten en begin met historievulling of toegestane dagelijkse opbouw. Gebruik de lokale parser en kalender.
3. Werk de andere Europese markten af op basis van aantoonbare gereedheid. Xetra, Madrid en Wenen hebben eerdere bedrijfsreviews. De grootste oude indexgaten zitten onder meer bij Parijs, Londen, Cyprus en Amsterdam. Onderzoek die gaten los van de toelating en publicatie van nieuwe markten.
4. Breid het **eerstejaarsregister** en de **wereldgebeurtenissen** uit naast de beursdekking, zonder het actieve voorspellingsproces te openen. Begin met bronvaste, officieel gedateerde publicaties en nieuwe noteringen met gedocumenteerde identiteit. Leg vast wat uit bestaande historie komt en welke dagelijkse opbouw nieuw is.
5. Na Europa volgen de Amerikaanse beurzen en daarna de overige wereldregio's. Modelleer pas volgens de afgesproken projectvolgorde en het vastgelegde onderzoeksprotocol.

## Bestaande automatische processen en planning

**GitHub Actions:** de bestaande [planner op main](https://github.com/maartendubois1975/Koersplein/blob/main/.github/workflows/amsterdam-staging-schedule.yml) roept de ontwikkeltak aan op werkdagen om **18.40 UTC**, dus **19.40 uur in de winter en 20.40 uur in de zomer** in Nederland. GitHub kan later starten. De workflow verwerkt de vijf goedgekeurde markten en de twee kandidaatcollecties, archiveert, valideert en beslist over TEST. Pushes naar de ontwikkeltak starten de afzonderlijke [regressieworkflow](../.github/workflows/approved-regression-check.yml). De laatste bruikbare regressies en de TEST-uitrol staan hierboven. De geplande dagrun kan onafhankelijk van de laptop draaien.

**Codex-bouwopdracht:** naam **Koersplein versneld afbouwen**. Actieve lokale heartbeat, gekoppeld aan de bestaande chat **Bouw verder aan Koersplein** op het Windows-apparaat. **Twaalf momenten per dag**, dagelijks om **00.00, 02.00, 04.00, 06.00, 08.00, 10.00, 12.00, 14.00, 16.00, 18.00, 20.00 en 22.00 uur Nederlandse tijd** volgens de ingestelde cadans. Een geplande start is geen garantie dat er elke twee uur een zelfstandig resultaat klaar is. Bij overlap hervat de opdracht het lopende werk zodra dat kan. De lokale opdracht draait niet met dat apparaat uit. Dit document maakt geen extra taak en geeft geen toestemming om de huidige planning om te zetten. Bij een latere migratie moet de uitvoeringslocatie en continuïteit van de planning afzonderlijk worden bevestigd voordat een opvolger dezelfde werkzaamheden oppakt.

### Volledige tekst van de bestaande bouwopdracht

> Werk in deze Codex-chat zelfstandig verder aan Koersplein. Gebruik de bestaande GitHub-repository maartendubois1975/Koersplein en controleer bij iedere start de actuele ontwikkeltak, werkafspraken en laatste TEST-status. Maak ruimte voor één substantieel, samenhangend bouwblok per uitvoering. Bouw de wijziging, draai de relevante tests en verifieer op TEST wanneer de bestaande uitrolroute daarvoor geschikt is. Hervat onafgemaakt werk en voorkom overlap met een lopende uitvoering of uitrol.
> 
> Het einddoel is volledige dekking van alle aandelenbeurzen wereldwijd. Rond eerst de Europese beursdekking af. Gebruik uitsluitend echte operationele beursbedrijven met gecontroleerde noteringsidentiteit. Prioriteer Milaan en Oslo, daarna Athene en vervolgens de overige Europese beurzen op grond van gereedheid en databeschikbaarheid. Controleer de dagelijkse keten van bron tot archief en TEST. Herstel aantoonbare koersgaten, zoek betrouwbare oudere historie en begin waar nodig met dagelijkse opslag zodra de toegestane bron beschikbaar is. Houd ontbrekende gegevens, bevestigde dagen zonder handel en onbevestigd volume afzonderlijk zichtbaar. Gebruik de bestaande archief-, bron- en publicatiecontroles. Wanneer externe toestemming of bronbewijs ontbreekt, leg de concrete blokkade vast en ga door met het eerstvolgende onafhankelijke bouwblok. Verstuur geen externe berichten zonder mijn expliciete toestemming.
> 
> Meld per afgerond bouwblok de concrete wijzigingen, testresultaten, dekking en resterende blokkades. Een losse statuscontrole is geen bouwresultaat. Als Europa is aangesloten, vervolg de bestaande projectvolgorde naar de Amerikaanse beurzen en daarna de overige regio’s. Houd per beurs bij welke operationele bedrijven zijn opgenomen, of dagelijkse verwerking aantoonbaar draait en welke historie beschikbaar is of vanaf wanneer die wordt opgebouwd. Besteed bijzondere aandacht aan kleine en jonge beursbedrijven en recent genoteerde ondernemingen, inclusief vergelijkbare bedrijven die zijn verdwenen. Gebruik grote gevestigde bedrijven en brede markt- en sectorbewegingen als referentie voor later onderzoek naar uitzonderlijke stijgingen. Rond deze vaste opdracht pas af bij aantoonbare wereldwijde dekking en pauzeer haar dan als die bediening beschikbaar is. Verdere ontwikkeling van de voorspelmachine volgt de afgesproken projectvolgorde.
> 
> Koersplein wordt opgebouwd als een zelfstandig bedrijfsmiddel dat de eigenaar over circa twee tot vijf jaar mogelijk kan verkopen, zodra voldoende historie en testbewijs zijn opgebouwd. Laat dit meewegen in bouwbeslissingen: documenteer herkomst en kwaliteitscontroles van data, leg licenties en eventuele beperkingen op commercieel gebruik en overdracht vast, houd de code en operationele processen overdraagbaar en bewaar reproduceerbare onderzoeks- en testresultaten. Noteer afhankelijkheden en rechten die bij een eventuele verkoop opgehelderd moeten worden. Gebruik alleen de bestaande bevoegdheden en breng het lopende beurswerk hiermee vooruit.
> 
> Bouw tegelijk met de beursaansluitingen het register van het eerste beursjaar en het archief van wereldsignalen verder uit. Bewaar bij officiële rente-, inflatie-, valuta-, grondstoffen-, handels- en geopolitieke gebeurtenissen de originele bron, publicatietijd, eventueel revisiemoment en relevante markt of sector. Leg mogelijke blootstelling per bedrijf vast als toetsbare hypothese, bijvoorbeeld via financieringskosten, omzet, kostprijs of marges. Voeg grote sectorgenoten en marktbrede referenties toe voor vergelijking. Koppel alleen informatie die op dat moment daadwerkelijk beschikbaar was. Houd de Europese aansluiting als huidige bouwprioriteit.
