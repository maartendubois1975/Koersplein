# Volgende Europese beurs: eerst de koersrechten

Peildatum: 3 december 2026. **Xetra (XETR)** is de eerstvolgende bronproef,
niet een reeds toegelaten beurs. Geen van de vier onderzochte routes voldoet
aantoonbaar aan beide Koersplein-eisen: kosteloos openbaar publiceren én
blijvend openbaar archiveren. Geen koersdata overgenomen of live gezet.

| Markt | Gecontroleerde route | Besluit |
| --- | --- | --- |
| Frankfurt / Xetra | [Officiële vertraagde Xetra-transactiestroom en gebruiksvoorwaarden](https://mfs.deutsche-boerse.com/DETR-posttrade); [beschikbaarheid en retentie](https://www.mds.deutsche-boerse.com/mds-en/real-time-data/Delayed-data). | Sterkste kosteloze spoor: voorwaarden onderscheiden kosteloos gebruik van betaalde verspreiding en betaalde toegevoegde diensten. Geen expliciete bevestiging gevonden voor het permanent publiek aanbieden van zelf opgebouwde, uit deze feed afgeleide dagreeksen. Het is een transactiestroom, niet automatisch de officiële opening en slotkoers. |
| Wenen | [Actueel Market Data Agreement](https://www.wienerborse.at/uploads/u/cms/files/market-data/en-market-data-agreement-102026.pdf) en [product- en prijsbijlage](https://www.wienerborse.at/uploads/u/cms/files/market-data/en-annex1-market-data-agreement-102026.pdf). | De openbare distributieroute vraagt voorafgaande toestemming. Vrijstelling van bepaalde non-displaykosten betekent niet dat openbare weergave en archivering vrij zijn. |
| Madrid | [BME EOD/historie](https://www.bolsasymercados.es/en/bme-exchange/prices-and-markets/market-data-services/end-of-day-and-historical-services.html) en [licentiedocumentatie](https://www.bolsasymercados.es/en/bme-exchange/prices-and-markets/market-data-services/documentation/data-feeds.html). | BME biedt EOD/historie als product en heeft een aparte displaylicentieroute. Geen vrij recht op Koersplein-publicatie en archivering gevonden. |
| Stockholm, Kopenhagen en Helsinki | [Nasdaq Nordic EOD Reports](https://www.nasdaq.com/products/data/nordic-baltic/nordic-end-of-day-reports) en [actuele prijzen en voorwaarden](https://www.nasdaq.com/products/data/european-pricing-policies). | Expliciete Nordic EOD-licentie voor verdere verspreiding van inhoud, niet van het originele bestand. Geen verifieerbare kosteloze variant gevonden die het volledige gebruik dekt. |

[MiFIR artikel 13](https://eur-lex.europa.eu/eli/reg/2014/600/2025-11-23/eng) regelt kosteloze toegang tot vertraagde transparantiegegevens; een publiek historisch
product vergt een afzonderlijke beoordeling. Bij Xetra moet ook duidelijk zijn
of het beoogde gebruik (inclusief eventueel verdienmodel) onder de kosteloze
voorwaarden valt. Neem geen oude richtsnoeren over als actuele toestemming.

## Hervatting bij Xetra

1. Bevestig eerst de precieze scope: kosteloze verwerking van de officiële
   XETR-post-tradefeed, dagelijkse publieke publicatie van afgeleide
   openings- en slotwaarden en blijvend publiek archief, eventueel ook
   testomgeving, bronvermelding, toegestane automatische opvraging, en
   eventuele beperkingen rond commercieel gebruik. Geen overeenkomst aangaan.
2. Bij bevestiging: proef over één afgeronde sessie met een liquide notering,
   een dun verhandelde notering en een geval zonder uitvoering. Gebruik het
   [Xetra-marktmodel](https://www.xetra.com/resource/blob/4209810/f7de0c70add5281e323d151e8a53fb5e/data/T7_Release_13.1_-_Market_Model%20_Xetra.pdf)
   om de officiële opening en het slot te scheiden van losse prints of
   verlengde handel. Alleen uitbouwen wanneer die velden controleerbaar zijn.
3. Pas daarna de operationele ondernemingen op hun hoofdnotering selecteren.
   Laat de bestaande vijf beurzen, de Milaan/Oslo-dagtaak en Athene ongemoeid.

## Xetra: officiële velden en acceptatieproef

- De beurs onderscheidt [de reguliere Xetra-sessie en de vroege/late retailhandel](https://live.deutsche-boerse.com/equity/sap-se?lang=en).
  De [retail-FAQ, sectie Close & settlement prices](https://www.xetra.com/resource/blob/4570890/ab7e47bd1392f8ecd9c7c92e5546e826/data/Xetra-Retail-Trading-Hours-Extension-FAQs.pdf#page=5)
  zegt dat retailhandel de dagelijkse OHLC-statistieken niet bijwerkt.
  Gebruik dus niet simpelweg de eerste en laatste transactie uit het gehele dagbestand.
- In de [CEF Cloud Stream-specificatie](https://www.mds.deutsche-boerse.com/resource/blob/3404652/0a8944ad250282051219361caf7fcc19/data/Cloud%20Stream%20User%20Manual_V3_4.pdf#page=15)
  zijn opening en officieel slot gescheiden van de laatste transactie
  (`TrdCond`: 1 = opening, 2 = officieel slot, 0 = exchange last).
  De specificatie geldt niet automatisch voor de gratis MiFIR-bestanden.
  De juiste vervolgvraag is welk exact product de officiële velden levert én
  kosteloze websiteweergave en blijvende archivering toestaat.
- De [historische prijzenpagina van SAP](https://live.deutsche-boerse.com/equity/sap-se/price-history/historical-prices-and-volumes)
  is een onafhankelijke bron voor een slot-steekproef; selecteer expliciet Xetra
  en [ongecorrigeerde historische slotprijzen](https://live.deutsche-boerse.com/en/adjusted-prices).
  Historische websiteweergave is geen toestemming om die data te importeren.
- Start na bevestiging met één gedateerde XETR-sessie: SAP (DE0007164600),
  Siemens (DE0007236101) en één dun verhandelde operationele hoofdnotering met
  onafhankelijk bewijs. Vergelijk officiële opening en slot, documenteer
  ook een ontbrekende uitvoeringsopening en houd een referentie daarvan
  gescheiden. Verwerp XFRA-prijzen, verlengde retailhandel en prijsregels
  zonder bewezen bronidentiteit. Geen invoer op basis van alleen tijdstempels.
- Rechtstreeks aanspreekpunt: [Deutsche Börse Market Data + Services](https://mds.deutsche-boerse.com/mds-en/real-time-data/how-to-order-data),
  `data.services@deutsche-boerse.com`. Geen aanvraag verstuurd en niets
  gepubliceerd.
