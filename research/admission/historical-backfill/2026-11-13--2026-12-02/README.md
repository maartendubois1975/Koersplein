# Afgeschermde inhaalreeks Milaan en Oslo

Dit dossier beslaat de veertien afgesloten beursdagen van 13 november
tot en met 2 december 2026. De tabel van 12 november is uitsluitend als
anker voor een eerdere slotreferentie gebruikt. Per kandidaatnotering
en datum blijft de herkomst en koersdefinitie expliciet:

- `EXCHANGE_REPORTED_OHLC`: de officiële ongecorrigeerde historische EOD-rij
  heeft geldige openings- en slotprijzen en positief volume. Dit is geen
  hertoetsing aan de afzonderlijke transacties.
- `REFERENCE_ONLY` of `NO_TRADES_CORROBORATED`: de beursrij toont alleen een
  slotreferentie met nul volume. Indien beschikbaar staat de vorige
  officiële slotwaarde apart als openingsreferentie, nooit als transactie.
- `OFF_BOOK_ONLY_REFERENCE`: bewezen handel buiten het orderboek met
  vorige officiële waarde als openingsreferentie; geen orderboekopening.
- `EXCHANGE_CLOSE_ONLY`: positief volume en een slot, geen bruikbare opening.
- `REVIEW_CONFLICT`, `SOURCE_UNVERIFIED`, `SESSION_UNVERIFIED` of
  `SESSION_MISSING`: geen onbewezen prijs opeisen. Bestaande, op ISIN en
  markt vastgelegde dagconflicten blijven behouden.
- `OUTSIDE_VERIFIED_LISTING`: geen prijs vóór de bewezen ingang van de
  identiteit of na bewezen beëindiging. Een eerdere segment- of
  voorgangerreeks wordt niet aan de huidige identiteit geplakt.

Het openbare dossier bewaart alleen de samenvatting, dossierbewijzen en
RSA-OAEP/AES-GCM-versleutelde pakketten. Koersen en bronhashes per instrument
staan uitsluitend in het versleutelde pakket; de bestaande publieke sleutel
en dezelfde bestaande private herstelsleutel worden gebruikt. Dit is
retrospectieve EOD-verwerking, niet het dagelijkse eigen archief dat vanaf
3 december start. Productie, de vijf actieve beursregisters en voorspellingen
blijven buiten deze verwerking. Deelnemers die de private herstelsleutel
al beheren kunnen bij geautoriseerde toegang teruglezen:

```sh
node scripts/history/candidate-historical-archive.mjs restore XMIL.json PRIVATE_KEY PRIVATE_DIR/OUTPUT.json
```

Herhaal de opbouw vanaf de identiteitsgebonden Euronext-responsen buiten
de checkout: per kandidaat `ISIN-MIC.history` (ongecorrigeerd, van
2026-11-12 tot en met 2026-12-02) en `ISIN-MIC.quote`. De historische
opbouw accepteert de bewaarde datums, kalender, lijstidentiteit en valuta;
een actuele quote is geen historisch uitvoeringsbewijs.
