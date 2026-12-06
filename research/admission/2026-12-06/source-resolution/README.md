# Milaan en Oslo: kosteloze bronroute concreet onderzocht

Peildatum: 6 december 2026. **Nog geen nieuwe openbare koersfeed toegelaten.**
Dit onderzoek wijzigt geen rechten, overeenkomsten, vijf operationele registers,
voorspellingen, dagelijkse scheduler of bestaande versleutelde kandidaatarchieven.
De werkelijke live softwareversie blijft `4ded827371ca702c75539c9e2c25d57e045c7982`.

## Uitgevoerd

Dertien gerichte bronaanvragen zijn daadwerkelijk uitgevoerd: tien voorwaarden-/
productdocumenten, één transparantiepagina en twee Cboe-referentiedownloads.
Bron-URL, ophalen-tijd, bytegrootte en SHA-256 zijn vastgelegd. De volledige
voorwaarden/documenten en HTML blijven buiten de publieke checkout; alleen
korte relevante uittreksels en beslissingen worden behouden. De twee ontvangen
Cboe-CSV's zijn bewaard: zij bevatten uitsluitend een datumregel en kolomkoppen,
geen effectenregels en geen koersrecords.

| Route | Werkelijk resultaat | Besluit voor Koersplein |
| --- | --- | --- |
| Euronext-vertraagde transactiebestanden | Gratis toegang; eigen voorwaarden regelen distributie, bronvermelding, disclaimer en commerciële toepassing. | Geen automatisch recht afgeleid voor Euronext Live AJAX-historie of ons blijvende publieke historische product. |
| Euronext-vrijstelling | Actueel formulier v3.0 noemt Milan AFF, Oslo Børs Cash en website/app. Vereist een ondertekende EMDA; beoordeling geeft nog geen vrijstelling van lopende verplichtingen. | Gerichte aanvullende informatievraag werkelijk verstuurd in de bestaande mailthread. Geen formulier ingediend, overeenkomst getekend of kosten geaccepteerd. |
| Cboe Europa | De op de actuele documentatiepagina gelinkte Europese policy van augustus 2026 noemt een specifieke uitzondering voor EOD-distributie zonder vergoeding of Data Agreement. | Reëel kosteloos EOD-spoor. Dit bewijst geen levering van officiële openings-/slotprijzen op de Milanese/Oslose hoofdmarkt, en geen volledig veertiendaags historisch product. Vertraagde/historische distributie heeft eigen voorwaarden. |
| Cboe CXE/DXE-referenties | Twee HTTP-200-antwoorden met alleen kolomkoppen. | Alle 360 Milanese en 244 Oslose bedrijven blijven in deze alternatieve proef **niet beoordeelbaar**. Geen claim dat ze ontbreken; geen dekking van 0% of 100% verzonnen. Referentieprijs is geen bewijs van een dagelijkse opening/slot. |
| Twelve Data | Italië/MTAA en Noorwegen/XOSL staan expliciet op de lijst met licentieplichtige of niet ondersteunde EOD-markten; externe distributie vereist apart recht. | Geen kant-en-klare gratis vervanging voor beide beurzen vastgesteld. |
| EODHD | Openbare websiteweergave wordt als commercieel gebruik aangemerkt. | Geen gratis openbare distributie-/archiefrechten vastgesteld. |
| Marketstack | Gratis pakket: 100 aanvragen per maand, één jaar historie, niet-commercieel gebruik. | Vermelding van beursinformatie is geen bewijs van volledige prijsdekking; geen gratis publieke archiefroute aangetoond. |
| Yahoo | Actuele IE/EN-voorwaarden verbieden automatische verzameling zonder voorafgaande toestemming. | Geen brede automatische proef of publieke Yahoo-feed aangezet. Publiek leesbare historie geeft op zichzelf geen overnamerecht. |
| Stooq | Voorwaardenaanvraag HTTP 403. | Geen browsercontrole omzeild, geen gebruiksrecht of volledige dekking geconcludeerd. |
| Borsa Italiana website | Servicevoorwaarden opgehaald. | Geen afzonderlijke toestemming vastgesteld voor onze automatische publieke koersfeed en blijvende historie. |

## Informatieaanvraag werkelijk verstuurd

De bestaande Euronext-aanvraag is gericht aangevuld met:

- Alle geselecteerde deelmarkten: Milaan inclusief Growth; Oslo inclusief Expand en Growth.
- Officiële opening en slot/referentie, minimaal veertien afgesloten beursdagen
  terug, blijvende opslag en gratis publieke historische weergave.
- Afzonderlijke bevestiging voor transactiebestanden en historische/quote-AJAX.
- Eventueel publiceren na middernacht als kosteloze variant.
- Beoordeling van afgeleide referentieprijzen, historische reeksen,
  bedrijfsinformatie en analyses; gratis toegang alleen is geen verklaring
  dat er geen commerciële toepassing is.
- Alle kosten, eventuele rapportageplichten, precieze markt-/bronscope en
  ingangsdatum; geen ondertekening of betaald product zonder aparte beoordeling.

`euronext-information-request.json` bevat de werkelijk bevestigde verzendstatus.
Een aanvraag of uitgaand bericht is geen licentieverlening. Het actuele formulier
is niet namens de gebruiker ondertekend en niet als formele aanvraag ingediend.

## Technische uitvoering

`cboe-reference-review.mjs` beoordeelt een daadwerkelijk ontvangen Cboe-CSV
tegen de volledige geselecteerde catalogus. Het verifieert bron-URL en bytes,
datering, CSV-schema en unieke identiteit. Een leeg antwoord blijft onbekende
dekking. Een exact ISIN en zelfs een overeenkomende referentie-MIC maken
`reference_price` of `bats_prev_close` nooit tot een officieel openings-/slotpaar.
Er wordt geen prijs overgenomen en geen bron geactiveerd. De proef is herhaalbaar
vanuit de twee bewaarde ongewijzigde CSV's en de bestaande catalogi.

## Concrete vervolgstap zonder herhaling

1. Beoordeel een daadwerkelijk nieuw Euronext-antwoord op de exact gevraagde
   markt-, bron-, publicatie- en permanente-historiescope en totale kosten nul.
   Een melding dat het formulier beschikbaar is of de aanvraag ontvangen is,
   is onvoldoende. Geen EMDA tekenen om alleen een antwoord te verkrijgen.
2. Ga met Cboe verder zodra een bruikbare officiële referentie of EOD-bestandsroute
   nieuwe inhoud levert. De twee huidige lege snapshots niet telkens opnieuw
   als dezelfde bronproef uitvoeren. Toets dan eerst officiële primaire venue,
   ongecorrigeerde opening/slotdefinitie, veertiendaagse dekking en historische
   herpublicatie; geen Cboe-uitvoering als Euronext-hoofdmarktkoers presenteren.
3. Bij een passende kosteloze toestemming: behoud de bestaande collectie en
   publicatieketen, toets de zeven beursregisters en werk de bestaande
   toelatingsconfiguratie bij. Publiceer uitsluitend na volledige regressie en
   READY voor exact die commit. Tot die tijd blijven Milaan en Oslo afgeschermde
   onderzoeksarchieven, met de bestaande dekking 5.030/5.032 en 3.401/3.402.

De drie kandidaatprijsgevallen MARK/VARV/KOG zijn in dit bronrechtenblok niet
opnieuw onderzocht of aangevuld. Artois/Senus en hun reeds toegestane berekende
openingen blijven onaangetast.
