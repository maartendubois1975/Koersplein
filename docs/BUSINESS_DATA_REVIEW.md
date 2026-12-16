# Besloten zakelijke koershistorie

Deze controle op de ontwikkeltak geeft per markt, gegevensproduct en
handelsdatum aan welke toestemmingen ontbreken. De bestaande dagrun,
de website en de bevroren voorspellingen gebruiken deze nieuwe route niet.

## Uitvoeren

Gebruik vanuit de projectmap voor alle producten of voor één bron

```sh
node scripts/research/business-rights.mjs 2026-12-15
node scripts/research/business-rights.mjs 2026-12-15 XMIL DELAYED_EQUITIES
node scripts/research/test-business-rights.mjs
```

De lijst volgt de bestaande marktregisters. Dag-, historie- en
vertraagde transactiebestanden zijn aparte producten. Een vermelding kan
ook een zoekdienst of een betaalde kandidaat zijn. De controle doet geen
netwerkverzoeken. Een lege lijst bij een handeling betekent uitsluitend
dat voor die handeling alle velden van de rechtencontrole aanwezig zijn.
De broncontrole en archiefvalidatie blijven apart verplicht.

## Volgorde voor de eerste opslag

1. Controleer eerst de zeven vertraagde Euronext-aandelenbestanden.
   Artikel 1 biedt een ruime grondslag voor kosteloos gebruik. Leg vast
   of de precieze toegangsroute, verwerking in de cloud en bewaartermijn
   binnen de voorwaarden vallen. Beoordeel daarna Malta en GPW, vervolgens
   SIX met schriftelijke toestemming. Gebruik de [concepten](BUSINESS_DATA_REQUESTS.md)
   alleen na toestemming van de eigenaar.
2. Bewaar originelen van overeenkomsten en antwoorden buiten Git, met
   juridische naam, product, territorium, duur, eventuele opzegging,
   attribuering, toegestane cloudverwerkers en verwijderverplichtingen.
   Controleer bij een overname ook de overdracht van licenties, back-ups,
   afgeleide gegevens en sleutels. Alleen de bewijsreferentie en SHA256
   van het gecontroleerde document horen in het register. Een hash
   bewijst geen toestemming. Een beoordelaar moet het origineel controleren.
3. Leg uitsluitend beoordeelde rechten vast in
   `research/admission/business-rights.json`. Gebruik één regel in grants
   per exacte combinatie mic, product en source. Leveranciersnamen zonder
   specifieke HTTPS-bron blijven geblokkeerd. Gebruik holder Koersplein
   alleen na verificatie van de juridische rechthebbende, decision APPROVED,
   free true, evidenceId, sha256, reviewed, from en until voor de looptijd,
   dataFrom en dataUntil voor de gedekte handelsdatums. Datums zijn ISO
   kalenderdagen, inclusief grenzen. Registreer afzonderlijke booleans in
   rights. Alleen expliciet true telt. Behoud eerdere besluiten in Git,
   vervang een ingetrokken toestemming direct door REVOKED en beoordeel
   bestaande kopieën en verwijdertermijnen opnieuw.
4. Houd automatedAccess en businessRetention gescheiden van internalResearch,
   modelUse en commercialDerivedOutput. publicDisplay en commercialRedistribution
   zijn onafhankelijke vereisten voor koersweergave en betaalde verspreiding.
   Voor verkoop van de database zijn archiveTransfer en licenceAssignment nodig.
   Een koper moet ook de eigen gebruiksrechten opnieuw aantonen.
5. Activeer geen opslag vanuit dit rapport. De bestaande versleutelde
   kandidaatroute heeft een aparte marktbegrenzing. Vereis een gecontroleerd
   register met echte ondernemingen, noteringsidentiteit en valuta per datum,
   bronbewijs, sessiecontrole, officiële opening en slot, onderscheid tussen
   ontbrekend, nulhandel en onbevestigd volume en de bestaande schrijfbeveiliging.
   De aanvullende inspectie leest uitsluitend een reeds versleutelde envelop
   met exact product en bron in de geauthenticeerde provenance. Oudere
   enveloppen zonder die velden blijven voor deze inspectie dicht.
   Alleen metadata mag terugkomen. Geen decryptiesleutel in Git of op TEST.
   Maak voor de eerste zakelijke opslag ook herstel, dubbele invoer,
   bewaartermijnen en intrekking aantoonbaar in de goedgekeurde archiefroute.

De vier bronbeoordelingen zijn startpunten. Openstaande routes hebben geen
impliciete licentie. De controle kent geen toestemming toe voor een website,
model of overdracht op basis van bestaande technische toelating.
