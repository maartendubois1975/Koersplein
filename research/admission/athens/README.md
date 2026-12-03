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
