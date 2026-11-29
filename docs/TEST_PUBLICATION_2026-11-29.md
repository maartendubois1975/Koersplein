# Automatische testpublicatie

## Ontwerp vóór implementatie

Basis 2357741 op consolidation-20261116. De openbare testsite loopt nog op
b3e2cb2. De bestaande ochtendtaak eist de exacte SHA uit de dagworkflow.
Dat blokkeert latere softwareversies met dezelfde complete dagsessies.
De Render-sleutel ontbreekt in GitHub, terwijl de bestaande Render-koppeling
de testservice kan publiceren.

Maak één gedeelde publicatiecontrole die de centrale beurscontracten en eigen
kalenders gebruikt. Zij controleert de nieuwste afgesloten sessie per beurs,
het volledige register, tellingen, overeenstemming tussen dagpointer en archief,
prijsbestanden voor alle TRADED-rijen en afwezigheid van archiefconflicten.
Leg commit en SHA-256-hashes van de gecontroleerde bronbestanden vast.
Individueel onbevestigde koersen mogen expliciet onbevestigd blijven.

De bestaande regressieworkflow controleert na al haar tests ook deze opgeslagen
sessies en bewaart publicatiebewijs. Daardoor kan een latere softwarecommit
zelfstandig geldig publicatiebewijs krijgen. De dagworkflow gebruikt dezelfde
controle. Ontbrekende Render-inloggegevens leveren een expliciete overdracht
aan de bestaande publicatietaak op. Een overdracht is geen geslaagde deployment.

De Render-build gebruikt dezelfde controle voor en na de bestaande
historieprojectie. Hierdoor publiceert ook een tussentijdse branchwijziging
geen onvolledige of verouderde dagsessies. De controle vraagt geen marktdata op.
De bestaande ochtendtaak mag de nieuwste geslaagde onafhankelijke regressie
voor de actuele ontwikkelcommit gebruiken. Zij vergelijkt de actuele sessies
en hashes met dat bewijs en wacht begrensd op lopende controles. De bestaande
Render-service, branch en expliciete commitcontrole blijven leidend.

De Render-dashboardroute vereiste een nieuwe browseraanmelding. De beschikbare
Render-koppeling kan de gevraagde publicatie uitvoeren. Er worden geen
inloggegevens opgevraagd of naar GitHub gekopieerd.

## Acceptatie en rollback

Gebruik echte bewaarde 27-novembersessies en tijdelijke kopieën voor negatieve
proeven. Ontbrekende beurzen, verkeerde identiteit, gewijzigde OHLCV, foutieve
tellingen, een ontbrekend prijsarchief, verschil tussen pointer en archief,
veroudering en een wijziging na het bewijs moeten blokkeren. Verifieer de live
site met de echte gehashte sessies, het statusrapport en de commit van Render.
Herhaalde publicatie van dezelfde live commit start geen extra deployment.
Voer hoofdtests, historietests, codeaudit, alle onderzoekstests en Paris-selectie
uit en wacht op onafhankelijke GitHub-CI. Rollback draait de softwarewijziging
terug en herstelt het eerdere prompt van de publicatietaak. Bewaar koersdata.

## Uitgevoerde wijziging

De gedeelde controle staat in scripts/history/test-publication.mjs en wordt
gebruikt door beide bestaande workflows en de bestaande Render-build.
De vaste testservicegegevens worden door het deployprogramma hergebruikt.
De regressieworkflow schrijft pas na haar complete tests publicatiebewijs.
Een dagworkflow met geldig bewijs en zonder API-sleutel meldt
READY_FOR_RENDER_CONNECTOR en bewaart haar bewijs als artifact.

De bestaande taak Automation_ef04bac2cfbc81918af3df2f805f9add is aangepast.
Zij kan de nieuwste volledige regressie gebruiken en wacht begrensd op CI.
Haar schema blijft dinsdag t/m zaterdag om 07.30 uur Nederlandse tijd.
De service houdt automatische deploys uit. De bestaande Render-koppeling
is de publicatieroute voor deze taak.

De nieuwe regressie gebruikt de echte 27-novembersessies van alle 899 bedrijven,
inclusief zes expliciet onbevestigde rijen. Negatieve proeven bevestigen de
blokkade bij verkeerde identiteit, gewijzigde aantallen/volume, ontbrekende
prijsdag, pointer-/archiefverschil, toekomstige waarnemingen, verouderde sessies
en een wijziging van bronbytes na CI. Een subprocessproef bewaakt ook het
werkelijke CLI-entrypoint en voorkomt een circulaire import bij bewijscontrole.
Live verificatie vereist dezelfde commit, het buildbewijs en de vijf exacte
sessieresponses. De onafhankelijke CI en het live resultaat worden afzonderlijk
in de oplevering vermeld.
