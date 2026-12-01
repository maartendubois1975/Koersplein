# Toelatingsproef Milaan en Oslo

| Markt | Sessie | Verhandeld | Bewezen zonder handel | Onbevestigd |
| --- | --- | ---: | ---: | ---: |
| Milaan | 27 november 2026 | 315 | 45 | 0 |
| Milaan | 30 november 2026 | 308 | 52 | 0 |
| Oslo | 27 november 2026 | 233 | 11 | 0 |
| Oslo | 30 november 2026 | 239 | 5 | 0 |

Milaan heeft daarnaast de bewaarde afzonderlijke proef van 26 november met
309 verhandelde en 51 niet-verhandelde noteringen. De twee nieuwe
meerdaagse replays gebruikten echte quote- en koersresponsen en twee
volledige MiFIR-transactiebestanden voor 30 november. Alle 360 en 244
quote-identiteiten matchten. Open, hoog, laag, volume en officiële
slotreferentie bleven in de bestaande kandidaatdefinitie. Op 30 november
had Milaan drie officiële slotreferenties die verschilden van de laatste
transactie. Verder hadden zeven Milanese en twee Oslo-noteringen meer
dan één mogelijke laatste prijs door gelijke tijdstempels. De officiële
laatste prijs was telkens een kandidaat uit de tape.

De replays schreven 623 en 472 echte koersdagen naar grafiekbestanden in
tijdelijke opslag. Het bestaande statusrapport toont de daguitkomsten per
beurs. De gecontroleerde samenvattingen bevatten de aantallen en hashes
van de onderzochte bronnen. De nieuw gedownloade koers- en transactiebestanden
bleven buiten de openbare repository. [Bewaarde Milanese proef van 26 november](../research/admission/2026-11-27/milan-session-readiness.json)

## Bronrechten

De MiFIR-route is voor vertraagde transactiedata toegankelijk. De
Euronext-voorwaarden behandelen kosteloze doorgifte onder voorwaarden,
waaronder bronvermelding en een disclaimer. Bij betaalde toegang of ander
commercieel voordeel verwijzen zij naar een overeenkomst. ESMA beschrijft
eigen voorwaarden voor kosteloze vertraagde verspreiding en maakt een
afzonderlijk voorbehoud voor historische data als dienst. Het EU-RTS
beschrijft de beschikbaarheid van de dagbestanden ten minste tot en met
de volgende werkdag. Het verschaft geen archief vanaf de eerste notering.
De tapeproef toont bovendien dat het officiële slot in de dagkoersbron
een andere waarde kan zijn dan de laatste transactie.
[Euronext MiFIR](https://marketdata.euronext.com/data-reporting-service/trades-file) · [ESMA Q&A](https://www.esma.europa.eu/print/pdf/node/203825) · [EU-verordening 2025/1156](https://eur-lex.europa.eu/legal-content/NL/TXT/?uri=CELEX%3A32025R1156)

Voor de Live-endpoints en het NextHistory-product is voor beide markten
geen kosteloze toestemming voor de beoogde openbare dagkoersen én
historische opslag vastgesteld. De bronnen en hun toepassingsgebied
staan in het [bronbesluit](../research/admission/2026-12-01/publication-source-review.json).
Beide markten blijven kandidaten. De bestaande vijf markten draaien via hun
huidige route.

## Gerichte historie

Orange Media had op 30 november aantoonbaar geen handel. De twintig
oudere dagen blijven onbevestigd. De eerdere quote en de huidige Borsa
EOD-pagina geven geen gedateerd handelsbewijs voor die twintig dagen.
De laatste Capital Tankers-sessie vóór de transfer wordt inmiddels
op vijf OHLCV-velden gesteund door een tweede bron. De Euronext-pagina
legt het oude MERK-segment en de transfer vast, maar bevat geen afzonderlijk
gedateerd MERK-koersbewijs voor die rij. Voor Intred blijft de primaire
bevestiging van de laatste EXGM-sessie gelden. Voor eerdere datums
blijft afzonderlijk segment- en prijsbewijs nodig.
[Orange Media bij Borsa Italiana](https://www.borsaitaliana.it/borsa/azioni/euronext-growth-milan/listino-ufficiale.html?isin=IT0005733040&lang=it&mic=EXGM) · [Capital Tankers oude notering](https://live.euronext.com/en/product/equities/MHY1096C1093-MERK/company-information) · [Capital Tankers prijsvergelijking](https://stockanalysis.com/quote/osl/CAPT/history/)
