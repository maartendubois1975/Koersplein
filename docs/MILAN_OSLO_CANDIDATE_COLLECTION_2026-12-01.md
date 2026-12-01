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
