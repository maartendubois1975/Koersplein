# Koershistorie en browseracceptatie — 28 november 2026

Uitgangspunt aac779e, uitsluitend consolidation-20261116. De laatste geplande
run 46051751395 archiveerde alle vijf sessies van 27 november. De Render-stap
meldde BLOCKED_CREDENTIAL_ABSENT. De live testservice stond op b3e2cb2.

## Ontwerp

De Render-build vraagt in de bestaande publicatiefunctie de Worker opnieuw om
brondocumenten die inmiddels volledig en gecontroleerd in centrale opslag
staan. Gebruik uitsluitend voor expliciet herstelde of herbevestigde reeksen
de lokale projectie, na controle op listingidentiteit, valuta, bronhash,
bewijshash en dekking. Laat de overige bestaande bronroutes intact. Geen
nieuwe bronrechten, prijsaanpassingen, voorspellingen of actieve beursregisters.

Gebruik centraal vastgelegde navigatiegegevens ook voor de beursvoorvertoningen.
Oslo heeft in het oudere navigatieplan nog de status COMPLETE, die de homepage
ten onrechte een actieve stijl geeft. Behoud het bestaande blokkeren van alle
koersaanvragen op de twee previewpagina's en hun bedrijfsdetails.

Houd in grafieken exact de gekozen periode aan, ook als er maar één echte
transactie binnen valt. Teken die als punt met één datum, bind bediening één
keer per grafiek en laat de gebruiker ook met pijltoetsen door de zichtbare
handelsdagen gaan. Valideer de valuta vóór grafiekweergave, ook bij samenvoeging.

Acceptatie: de echte 54 lokale projecties replaysgewijs publiceren zonder
bronverzoek per aandeel. Een identiteits-, valuta-, hash- of volledigheidsfout
moet de bestaande publicatiemap behouden. Controleer Amsterdam, Brussel,
Parijs, Dublin, Lissabon, de Milaan/Oslo-lijsten, Parijse herstelde grafieken,
nulvolumegevallen, korte periodes en herhaalde grafiekbediening in Chromium.
Draai de bestaande tests, de volledige onderzoeksregressie en de Paris-selectie.
Rollback: draai uitsluitend deze softwarecommit terug. Laat alle bronnen,
archiefbestanden, registers en onderzoeksresultaten intact.

## Controle

De echte herpublicatieproef reconstrueert alle 54 bestaande Parijse reeksen
uit de centrale bestanden, vergelijkt iedere oorspronkelijke verhandelde
dag met het gehashte bronbewijs en telt 36.479 bronobservaties. De proef
heeft nul netwerkverzoeken. Ontbrekende bronregels, een afwijkende valuta,
een gewijzigde bronhash en een strijdig volume laten de eerder geslaagde
publicatiemap intact. Later aangevulde, onafhankelijk bewaarde handelsdagen
mogen naast de oorspronkelijke bronregels bestaan.

Chromium controleerde de bedrijvenlijst en zoekfunctie voor alle vijf actieve
beurzen. Milaan en Oslo laden hun gecontroleerde register en bedrijfsdetail
zonder koersverzoeken. AG3I toont 44 authentieke punten over de volledige
reeks en één handelsdag in het gekozen maandvenster. Ook zes wisselingen
van periode, toetsenbordbediening, een smal scherm en de drie Parijse
nulvolumegevallen zijn gecontroleerd. De statuspagina toont vijf actieve
beurzen, 664 Parijse bedrijven en het opgeslagen herstelbewijs.

De bestaande ochtendautomatisering bevestigt een tweede publicatieblokkade:
de geteste dagcommit 3bf81b7 was tijdens haar controle al niet meer de actuele
werkbranch. De reguliere code-CI valideert een softwarecommit, maar is
geen vervanging van de afgesproken dagvalidatie voor diezelfde commit.
Er is geen handmatige dagrun, deployment of wijziging aan het schema gestart.
