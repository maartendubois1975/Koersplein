# Milaan en Oslo: gerichte hercontrole, 3 december 2026

Alle zes oorspronkelijke archiefresponsen zijn opnieuw opgehaald via de
bestaande eigenaar-API; hun hashes zijn byte voor byte identiek aan de
eerder geregistreerde responsen. De Euronext-reeks is ongecorrigeerd
opgevraagd vanaf veertien kalenderdagen vóór het laatst opgeslagen
handelspunt tot en met 2 december. De Euronext-quote is op ISIN, MIC,
valuta en waarderingsdatum gecontroleerd. De [uitvoer](candidate-direct-overlap-recheck.json)
legt alleen identiteit, datums, bronhashes, aantallen en afwijkende velden
vast. De oorspronkelijke koersvelden zijn niet opgenomen.

| Notering | Eerdere overlappende dagen | Afwijkende dagen, inclusief aansluitdag | Complete beursrijen na aansluitdag |
| --- | ---: | ---: | ---: |
| CGF | 0 | 1 | 12 |
| UBA | 8 | 1 | 21 |
| NOD | 10 | 9 | 27 |
| SCATC | 10 | 5 | 27 |
| GAIN | 0 | 0 | 0 |
| CREG | 1 | 0 | 0 |

De 87 complete beursrijen ná de vier betwiste aansluitdagen zijn bruikbaar
voor vervolgonderzoek maar niet aan de bestaande historie gekoppeld.
Bij UBA zijn acht eerdere dagen gelijk en is het verschil gelokaliseerd
op de aansluitdag. Bij NOD en SCATC komen meerdere eerdere verschillen
voor, ook in prijsvelden. Een nieuwe, oudere aansluitdag kiezen zonder
de tussenliggende afwijkingen op te lossen is daarom onvoldoende.
Vergelijk per conflictdag een afzonderlijke officiële daglijst, transactietape
of gedateerde beurscorrectie. Voor CGF is binnen de proef geen tweede
overlappende handelsdag gevonden.

Voor GAIN en CREG toont de beursquote exact de laatste positieve
archiefdag (respectievelijk 3 en 27 februari). De later weergegeven
waarderingsrijen hebben nul volume en geen OHLC-uitvoeringsvelden: 213
respectievelijk 195 in het rechtstreeks opgevraagde venster. Dit zijn
referentierijen, geen 408 nieuwe dagkoersen en geen onafhankelijk bewijs
voor een historische schorsing of handelstatus per dag. De eerder open
396 sessies blijven open; de twee aantallen hebben verschillende
vensters en bewijsregels. De [officiële noteringspagina van GAIN](https://live.euronext.com/en/ipo-showcase/gain360)
en de [Milanese introductie van CREG](https://www.creactives.com/2023/03/07/creactives-group-successfully-debuts-on-euronext-growth-milan-professional-segment-the-first-day-of-trading-closes-with-a-final-price-of-euro-219-per-share-a-performance-of-251-from-the/)
bevestigen de relevante noteringen. Voor CREG is 22 december 2023
[de door de uitgevende instelling opgegeven laatste handelsdag in Wenen](https://www.creactives.com/it/2023/11/29/conclusi-gli-adempimenti-per-il-delisting-dalla-borsa-vienna/).
Meng het Weense spoor niet met de Milanese historie, ook niet bij gelijk ISIN.

## Verwerking en publicatie

De historiebrug kan nu een echt ontbrekende dag aanvullen uit een reeds
geverifieerde dagsnapshot, mits datum en koersvelden geldig zijn. Een
referentierij of corrupte rij die een afzonderlijk bevestigde handel
tegenspreekt, blijft een conflict. De brug telt een uit het dagarchief
herstelde rij niet dubbel als overeenstemming tussen twee bronnen.
Een tegenstrijdige dubbele observatie op de aansluitdag blijft expliciet
geblokkeerd.

[Euronext Trades Files](https://marketdata.euronext.com/data-reporting-service/trades-file)
vermeldt afzonderlijke voorwaarden voor gratis vertraagde transactie-
bestanden, waaronder bronvermelding en disclaimer bij distributie, en een
overeenkomst bij betaalde of commercieel voordelige distributie. Het
[actuele ontheffingsformulier voor vertraagde marktdata](https://connect.euronext.com/en/data/market-data-agreements)
is een andere route: het is bedoeld voor cliënten met een getekende
overeenkomst en noemt zowel Milaan als Oslo. Geen van beide documenten
bevestigt het kosteloos publiek weergeven van Koerspleins volledige
historische, afgeleide OHLCV-reeksen. Euronext biedt historische brondata
ook afzonderlijk aan via [NextHistory](https://www.euronext.com/en/products-services/nexthistory).
Publicatie blijft geblokkeerd; er is geen overeenkomst aangegaan, geen
externe partij benaderd en geen kandidaatkoers gepubliceerd.

## Replay

Bewaar de bytes buiten de checkout als `SYMBOL.old`, `SYMBOL.hist` en
`SYMBOL.quote`. De `.old` is de originele eigenaarrespons volgens de
bron-URL en checksum uit de registercontrole. Haal `.hist` op via de
historie-POST met `adjusted=N`, `startdate` veertien dagen voor de
aansluitdag, `enddate=2026-12-02` en `nbSession=100000`. Gebruik voor
`.quote` de instrumentrespons met waarderingsdatum 2 december. Een later
opnieuw opgehaalde quote is niet hetzelfde bewijs.

```sh
node scripts/history/recheck-candidate-overlap.mjs /private/input 2026-12-02 GAIN CREG CGF UBA NOD SCATC
```
