# Koersplein ontwikkeloverdracht

## Actueel checkpoint — 2 december 2026

Gebouwd in het huidige blok: twee onafhankelijke kandidaatverzameljobs
binnen de bestaande dagworkflow en blijvende, beperkte dagreviews in
`research/admission/daily`. De nieuwe collector hergebruikt volledig
bevestigde dagen, controleert de catalogushash en uploadt alleen de
review. Archivering loopt na de bestaande operationele publicatiestap.
Een gewijzigde kandidaatcommit krijgt dezelfde volledige regressie met
artifact `candidate-regression-evidence`. De gewone publisher blijft
enig en behoudt zijn eigen exacte-commit-bewijs. De optionele invoer
`candidates_only` gebruikt dezelfde workflow voor alleen kandidaatwerk.
Lokaal zijn npm test, audit:codebase, history:test, alle researchtests
en de read-only Parijscontrole geslaagd. De code-audit had nul fouten.
De normale collector en archief-CLI zijn lokaal uitgevoerd met softwarecommit
226eec07de0ef182c291763a42460c30fe2ab33d. De bestaande, volledige beoordelingen
voor 1 december zijn hergebruikt en vastgelegd in de twee nieuwe dagreviews.
Alle 604 hebben een bevestigde dagstatus. Bronprijzen zijn niet opnieuw opgehaald.
De daadwerkelijke geplande uitvoering van deze uitbreiding is nog niet
bevestigd. Zie [uitvoering en gegevensgrenzen](MILAN_OSLO_CANDIDATE_COLLECTION_2026-12-01.md).

De officiële Milanese kalenders 2013–2016 zijn nu toegevoegd, samen
1.014 handelsdagen. Er is aaneengesloten kalenderdekking voor 2013–2027.
De bronhashes en exacte sluitingsdagen zijn gecontroleerd. De nieuwe
regressie beschermt ook gewone handelsdagen waarop alleen After Hours
gesloten is. De vier documenten komen rechtstreeks van Borsa Italiana.


De dagworkflow heeft 1 december voor alle vijf operationele beurzen in
bd420b3 gearchiveerd. Er zijn 718 verhandelde ondernemingen, 173 zonder
handel en acht onbevestigde gevallen, samen 899.

De nieuwe interne sessieproef controleerde alle 604 kandidaatidentiteiten.
Milaan heeft op 1 december 308 verhandelde en 52 niet-verhandelde
kandidaten. Oslo heeft 230 verhandelde en 14 niet-verhandelde kandidaten.
Beide dagproeven hebben nul onbevestigde kandidaten. De officiële
daghoogste van Credem en de daglaagste van Nordic Semiconductor sluiten
exact aan op hun RFPT-transactie in de dark pool. De vergelijking bewaart
de orderboekvelden en registreert die aanvullende bronbevestiging apart. Een exact passende annulering van een transactie
buiten het orderboek bij BOHUS wordt één keer op het volume verwerkt.
Overige tegenstrijdige transactieberichten blokkeren de betrokken notering.
De bestaande strikte auditaanroep blijft beschikbaar.

De Oslo-tape bevat ook een op 1 december gepubliceerde annulering voor
Cadeler op 30 november. De nieuwe meerdaagse replay koppelt deze exact aan
de oorspronkelijke transactie en rekent het volume opnieuw door met de
bestaande audit. Iedere aanvullende ZIP wordt op eigen publicatiedag en
CSV-schema gecontroleerd. De hashes van beide bronbestanden worden bewaard.
Het gecorrigeerde tapevolume wijkt af van het officiële historische volume,
ook na de nieuwe bronopvraag. De prijsvelden zijn daarbij gelijk gebleven.
Zie [de gerichte correctieproef](../research/admission/2026-12-02/cadeler-correction.json).
Een oude sessie kan pas weer door zodra ook de normale koers- en
volumecontroles slagen. De meerdaagse replay houdt die oudere candle
onbevestigd. Uit de drie sessies van 27 en 30 november en 1 december komen
931 Milanese en 701 Oslo-grafiekpunten. Het nieuwe bewijs bevat uitsluitend
tellingen, identiteiten en hashes, zie
[dagcontrole](../research/admission/2026-12-02/session-capture-replay.json),
[Milaan](../research/admission/2026-12-02/milan-window.json) en
[Oslo](../research/admission/2026-12-02/oslo-window.json).

Milaan is uitgebreid met de zes kalenderjaren 2017–2022, samen 1.525
handelsdagen. De dekking is in het huidige blok uitgebreid tot 2013–2027. De zes oorspronkelijke
beursdocumenten zijn inhoudelijk bekeken en op hash vastgelegd in de
[kalenderbroncontrole](../research/admission/2026-12-02/historical-calendar-review.json).
De kalender voor 2021 is een Borsa-document bij AITI, het besluit voor 2022
is een Borsa-document bij ASSIOM FOREX. De andere vier komen rechtstreeks
van Borsa Italiana. Alleen sluitingen van de gewone aandelenhandel zijn
opgenomen. Oudere ongeverifieerde jaren blijven expliciet onbekend. De vier oudere kalenderjaren zijn in het huidige blok toegevoegd aan dezelfde broncontrole.

Oslo 2020 is toegevoegd aan de bestaande kalender met 252 handelsdagen.
De tien beursvrije werkdagen komen uit het officiële noteringsschema.
De halve dag van 8 april wordt gestaafd door een bericht van die handelsdag.
Elke kalenderuitkomst verwijst naar de bijbehorende historische bron.

Hervat met een officiële verklaring of gereviseerde historische dagrij
voor het Cadeler-volumeverchil na de op 1 december gepubliceerde annulering.
Het bericht zelf is exact gereconcilieerd. De twintig oudere Orange Media-hiaten, historische
voorgangeridentiteiten en kosteloze openbare publicatierechten blijven open.
De nieuwe bronnen en tijdelijke grafieken zijn interne toelatingsproeven.
De testsite publiceerde 1293714 met de koersen van 1 december. De volledige
[GitHub-regressie 46834387268](https://github.com/maartendubois1975/Koersplein/actions/runs/46834387268)
gaf READY voor die exacte SHA. Het
[publicatiebewijs](../research/admission/2026-12-02/live-verification.json)
legt de controle van de Render-SHA, HISTORY_TEST_PASSED en de vijf exacte
dagbestandhashes vast. Deze versie omvat de dark-poolreconciliatie, de verwerking van latere
publicaties en de zes toegevoegde kalenderjaren. De kandidaatproeven
blijven onderdeel van de toelatingscontrole.
De centrale automatische opdracht is aangescherpt en gebruikt hetzelfde
uurschema met timing_mode exact_schedule. Zij leest nu ook de blijvende
kandidaatdagreviews en het candidate-regression-evidence artifact. De volgende uitvoering moet
inhoudelijk verder vanaf dit checkpoint.

## Eerder checkpoint — 1 december 2026

Testdeploy cdef53e werd live geverifieerd met de twee kandidaatproeven en
exacte dagbestanden voor de 899 actieve ondernemingen. De volgende
kandidaatsessie kan met één bron- en reviewcommando worden verzameld.
De [verzamelroute](MILAN_OSLO_CANDIDATE_COLLECTION_2026-12-01.md) bewaart ruwe
bestanden buiten GitHub, hergebruikt invoer en geeft per markt het resultaat.
Offlinereplay reproduceerde de 604 gevallen van 30 november. Nieuw quote-
bewijs wordt ook uit de ruwe respons gecontroleerd. Voor de oudere Orange
Media- en Capital Tankers-gaten is aanvullend gedateerd beursbewijs vereist.
De meerdaagse replay accepteert de bewaarde ZIP nu rechtstreeks. Met de
oude audit van 27 november en de ZIP van 30 november reproduceerde zij
623 grafiekpunten voor Milaan en 472 voor Oslo. Een verkeerd gedateerde
ZIP werd geweigerd. EuroCTP leverde een samengestelde instrumentvermelding,
zonder bevestigd segmentbewijs of kosteloze openbare herpublicatierechten.


Milaan en Oslo zijn voor 27 en 30 november door de kandidaatketen van
bron tot tijdelijke grafiek gereplayed. Op 30 november classificeert
Milaan 308 als verhandeld en 52 zonder handel. Oslo classificeert 239
als verhandeld en vijf zonder handel. Beide hebben nul onbevestigde
kandidaten op die twee dagen. De nieuwe dagbronproeven en afzonderlijke
rechtenbeslissingen staan in [de toelatingsproef](MILAN_OSLO_ADMISSION_WINDOW_2026-12-01.md).
De technische status toont beide dagproeven. Nieuwe ruwe beursbestanden
zijn uitsluitend voor de interne controle gebruikt.

Hervat met de kosteloze toestemming voor een exacte broncombinatie en
afzonderlijk historisch segmentbewijs. Nieuwe gecontroleerde sessies
kunnen met dezelfde herhaalbare kandidaatketen worden verwerkt.


De testsite publiceerde 541faef onder deployment dep-dc750us9v7es73adiu50.
De volledige regressie [46577598476](https://github.com/maartendubois1975/Koersplein/actions/runs/46577598476)
gaf voor die SHA READY. De live-controle bevestigde HISTORY_TEST_PASSED en
exacte hashes voor alle vijf dagbestanden en 899 ondernemingen op 30 november.

Vervolg kandidaatonderzoek: Borsa Italiana bevestigt het officiële volume
van UniCredit en de officiële daglaagste van Somec op 27 november. De
Milanese kandidaat-replay kan daarmee 315 handelswaarnemingen en 45
bevestigde afwezige handelswaarnemingen verwerken. De twee tapeverschillen
blijven gedocumenteerd. De primaire slotmomentopname bevestigt de laatste
EXGM-rij van Intred. Capital Tankers kreeg secundaire prijsbevestiging voor
de laatste voorgangerdatum, zonder eigen MERK-identiteit. De twintig
Orange Media-hiaten blijven onbevestigd na vergelijking met een bron die
geen volumes rapporteert. Zie [bronvergelijking](MILAN_OSLO_CANDIDATE_CROSSCHECK_2026-12-01.md).

Pak hierna bewijzen op die een historische datum en voorgangersegment in
de oorspronkelijke bron combineren, plus kosteloze archief- en
herpublicatierechten. Alleen bewezen handelsstatussen mogen gaten in
Orange Media afsluiten. De onderstaande oudere checkpointtekst is context.

De bestaande Render-testbuild vereist de vooraf gevalideerde SHA in
`KOERSPLEIN_TEST_COMMIT_SHA`. Alleen het bestaande testservice-ID wordt gebruikt.
De GitHub-deployjob stelt bij gebruik van haar Render-sleutel dezelfde waarde
in vóór haar deploy op exacte SHA. De centrale ontwikkelopdracht kan bij een
ontbrekende sleutel de waarde via de bestaande Render-koppeling samenvoegen
met de serviceomgeving en daarna de bestaande deployment starten. Bij een
gewijzigde branch-head stopt de opdracht. Bij een gewijzigde checkout-SHA stopt
de build vóór publicatie. Het bestaande markt- en hashbewijs blijft vereist.

De eerdere volledige regressie [46576895013](https://github.com/maartendubois1975/Koersplein/actions/runs/46576895013)
gaf READY voor b0bfe93. Voor iedere volgende versie geldt haar eigen CI-bewijs.

Werkbranch `consolidation-20261116`. De laatste geplande dagrun vóór dit blok,
[46487674292](https://github.com/maartendubois1975/Koersplein/actions/runs/46487674292),
archiveerde 30 november voor Amsterdam, Brussel, Parijs, Dublin en Lissabon
in 4ad48a88. Samen 736 TRADED, 157 NO_TRADES en zes SESSION_UNVERIFIED.
Die run gaf READY voor haar exacte archiefcommit en meldde
READY_FOR_RENDER_CONNECTOR. GitHub Actions startte voor die token-push geen
nieuwe pushregressie. Bij aanvang was Render live op 72ebcf19.

De geplande dagrun gebruikt nu dezelfde volledige regressieworkflow als
ontwikkelpushes. Zij selecteert de ontwikkelcommit na archivering, bewaart een
bewijsartifact voor die SHA en gebruikt diezelfde SHA en datzelfde bewijs in
de bestaande deployjob. Bij een concurrerende push speelt de bestaande
archiver dezelfde collectie-artifacts begrensd opnieuw af tegen de nieuwe
branch-head. Render-verificatie controleert de uitgegeven bestanden na livegang.
Het bestaande schema op de default branch is behouden. CI en deployment van
dit blok blijken uit de runs voor de resulterende commit.

De vijf kandidaat-voorgangerketens zijn herleid tot primaire noterings- en
overgangsbronnen. De herhaalbare audit classificeert 1.364 bruikbare
OHLCV-waarnemingen als onderzoekskandidaten en laat er nul toe als
voorgangerkoers. Voor Mondo TV France is een tweede ISIN-overgang vastgesteld.
Oslo 2021 is toegevoegd aan de bestaande handelskalender. Milaan en Oslo
blijven kandidaatmarkten. Zie [bronnen, aantallen en open werk](MILAN_OSLO_PREDECESSORS_2026-12-01.md).

Hervat met exact-commit publicatie van het eerst passende volledige bewijs
via de hierboven beschreven Render-publicatie. Voor Milaan/Oslo kan tegelijk het
volgende onafhankelijke inhoudelijke blok door: zoek voorganger-specifieke
bronidentiteit voor CAPT/ITD en gebruik Euronext sluitings- en transactieberichten
om UCG, SOM en de 20 OMG-dagen afzonderlijk te beoordelen. Laat de 899 actieve
registerregels en bevroren voorspellingen buiten de kandidaatwijzigingen.

## Eerdere overdrachten

Updated: 2026-10-30. This is a handoff, not a claim that the website is finished.

## Fixed owner instructions
- Work in the largest feasible coherent block; no one-fix-then-report pattern.
- Continue implementation, test, and repair before reporting.
- Staging branch only: `amsterdam-reset-20261027`; no production changes without approval.
- Never fabricate OHLC, corporate-action adjustments, historical constituents, or returns.
- Keep prediction publication blocked until provenance and point-in-time verification pass.
- Treat green CI as code validation, not as financial-data validation.

## Last verified evidence
- GitHub Actions run 41013085992 completed successfully on commit f8ff955d72320c9c7094960e0d3814a4af18b045.
- That run validated ingestion, browser integration, portfolio simulator and audits; research exam steps were skipped.
- This run does NOT cover subsequent commits, including changes to backfill-completeness evidence and the machine1 gate.
- Previously observed: 80 history instruments, about 361,114 daily bars; four lagging latest sessions (Almunda Pro, InPost, MotorK, Porceleyne Fles). Do not infer that a lag is a provider fault.
- Historical source and adjustment scope remain unverified; corporate actions, old constituents, delistings and issuer lineage require investigation.
- README contains older architecture/counts and should not be treated as a current verified status source.

## Next largest executable block
1. Inspect latest staging workflow and rerun complete tests on the latest staging head; repair any failures.
2. Build a date-scoped, evidence-based historical quality manifest per instrument (gaps, jumps, source, missing OHLC, adjustment status) without fabricating repairs.
3. Integrate the manifest with chart labeling and safe research-data selection; preserve separate source-price, adjusted and total-return semantics.
4. Build fixture-driven point-in-time forecasting tests for 3/6/12-month horizons and 10/20/30 percent targets, with purged chronological folds and no future leakage. Do not promote live predictions.
5. Validate Amsterdam market UI, daily opening/closing changes, charts and freshness against staging.
6. Update this file with commits, exact test run, actual blockers and next deliverable.

## Completion criteria
A block is complete only when implementation and relevant tests are verified, or an explicit external blocker prevents the remaining steps. Never call a commit or test trigger alone a complete delivery.

## Work performed in this session (pending fresh CI)
- Added date-scoped structural quality module and manifest builder: `scripts/research/amsterdam-period-quality.mjs`, `scripts/research/build-amsterdam-period-quality.mjs`.
- Added fixture tests for clean sessions, jumps, gaps, duplicates, missing high/low, invalid calendar dates.
- Integrated fixture/session tests and manifest generation into the Amsterdam staging workflow; quality manifest is uploaded with audit evidence.
- This is a diagnostic only: a clean structural observation does not prove an economically valid adjusted-return series.
- Latest changes have NOT yet been validated by a new complete workflow at the time of writing. Check latest run before marking tested.
- Next: examine CI, repair errors, then integrate conservative period warnings into the Amsterdam chart UI and build point-in-time fixture research tests.

## Session continuation — 2026-10-30
- Verified workflow run 41013786049: job succeeded; prediction exams and publication steps were skipped. This does not establish trustworthy financial returns.
- Reviewed workflow: no daily cron schedule; refresh is manually dispatched or triggered by a designated staging path. Automated daily collection is NOT operationally verified.
- Chart disclosure committed in de3f988268f1fd0fc9a690929eb0fa4951c4f8cf (share.js): Amsterdam historical charts now warn that unadjusted/uncorroborated prices are not validated returns. Optional period-specific anomaly counts depend on a published quality manifest; when absent, a conservative warning remains.
- IMPORTANT: the quality manifest currently writes to research/output, not a deployed data path. Do not claim period anomaly counts work in staging until a safe, versioned publication path is designed and tested.
- This change has not yet been independently validated in a fresh CI run. No production deployment.
- Next coherent delivery: version and safely expose diagnostic manifest for staging, add chart tests, establish a safe non-publishing scheduled ingestion plan, and validate together in one comprehensive staging run.

## Consolidated continuation — 2026-10-31
- Researched chart rendering, normalization, and the existing staging test workflow together before changing code.
- Commit 893ee400600f481bfca917f75874934d1482871f computes structural diagnostics from the exact Amsterdam chart bars rather than fetching an unavailable research/output HTTP artifact.
- Commit 0291a20904e99bfa2b5623ce9dabf38576ae3713 fixes null/undefined/empty values being coerced to zero in chart.js; missing high/low/adjusted close/volume remain missing.
- Commit a21cbea864af59627016c0b228b42a7c97c0dda2 adds fixture tests for chart-normalized missing fields and date-scoped structural diagnostics.
- Commit abdcf0dbae39e22a762b231972579157295b2506 includes share.js and chart.js syntax checks in staging CI.
- Commit 2b7aa082ba1670e4a9f41d24358e3b1c89f34a37 updates the staging-only trigger path for one comprehensive dry run. Workflow result NOT YET VERIFIED; do not claim tests passed.
- No production publication or automatic daily scheduling has been implemented. Historical source lineage, five unmapped instruments, and return adjustment evidence remain open. Forecast publication remains blocked.
- Next block: inspect triggered run results, repair failures, then investigate provider mappings and staging-only daily scheduling with explicit source freshness checks.

## Cross-market reconciliation — 2026-10-31
- Inspected all five entries previously labeled unresolved in data/amsterdam-import-status.json against the canonical catalog: AF and ENX and SGO are XPAR-primary; FAGR and ONWD are XBRU-primary. Each has displayPolicy cross-market-reference-only.
- Commit ad40d10f96c21f67b04803474452c31ff8f06c70 separates five intentional cross-market references from zero missing Amsterdam target mappings; this does NOT verify that corresponding Paris/Brussels histories exist or are licensed for public display.
- Active XAMS targets remain 80. Do not invent duplicate Amsterdam histories or report the five as repaired provider imports.
- Workflow test triggered in previous block, but its current run ID/outcome has not been retrieved through available connector actions; do not assert a green test.
- Next consolidated work: verify staging workflow outcome using GitHub Actions, test chart integration on deployed staging branch, investigate four lagging XAMS sessions and independently validate cross-market primary venue histories. No production changes.

## 2026-10-31 chart correctness continuation
- Investigated share.js and chart.js directly: the latest close-to-close percentage could be presented even when the last observation had an unverified >50% discontinuity or >30-day gap. Commit 45017cb9472b653e5191cb38e5054e1657c14e1c suppresses that percentage and displays the reason. This is a conservative structural gate, not corporate-action verification.
- Found UTC setMonth overflow at month ends. Commit afadf940ada20602bf9dfa288b1c3235a0c0cf6c adds calendar-clamped periodStartDate; commit 7a649fb034e46ea66ea35611a833caadfa641210 shares this boundary between chart and warning counts.
- Commit 26e2ed0c1023fc47d4e2aaec4fcc24ed56d9ecd0 adds month-end, leap-year and discontinuity fixture assertions.
- All commits staging only. New fixtures not yet confirmed green in GitHub Actions; no deployment, no claim of complete Amsterdam.
- Cross-market status: 80 XAMS histories and five references to XPAR/XBRU. Source lineage and actual cross-market history availability not independently verified.

## 2026-10-31 staging safety
- Inspected full Amsterdam workflow and discovered that its job predicate also permitted manual dispatch on main. Commit 5b2333ba080ea0b6964461d1ab61a7249d1c1e9e restricts the entire job and both publication steps to the approved staging branch.
- This change is committed, not independently CI-validated. No public deployment or schedule was created. Scheduling a staging-only workflow requires care because GitHub cron runs on the default branch.
- Latest chart fixes remain unverified by an observed workflow result. The next block must retrieve an actual run outcome and fix failures before claiming readiness.

## 2026-10-31 latest close return testability
- Commit 21ca3619faa238a5358e92a789f89fc52828ca54 extracts a pure latestCloseChange gate from the structural diagnostics. Returns no percentage for missing bars, invalid closes, suspicious jump/gap, missing OHLC, or duplicate latest dates. This is not a verified adjusted-return calculation.
- Commit b7a3977fc071a655c349fd7933fe16132ff59353 integrates the shared gate on the XAMS share page; other venues keep their existing logic.
- Commits f543d814a5ce47922a8cb9b5040e333b39a78c8b and d95917a9c8cfaa955fd9a37da80fccd7fd80c29d add normal, jump, gap, incomplete, insufficient-history fixtures and floating-point-safe assertion.
- Unable to run local repository tests: local runtime cannot resolve github.com. GitHub connector commit status and PR-workflow lookup for earlier staging trigger returned no runs; neither proves the push workflow failed nor passed. CI must be checked directly in Actions.
- All work is staging-only; production untouched. Next: inspect actual Actions run outcome and deployment branch, then resolve daily source freshness and schedule without allowing main publication.

## 2026-10-31 ingestion integrity continuation
- Direct code inspection found validateBars in scripts/history/engine.mjs accepted calendar-impossible dates matching YYYY-MM-DD and allowed negative/nonfinite high-low values to pass some checks. Commit 8c698ad4d45677be97d03793a861429aeaba0a2b rejects invalid dates and malformed high-low fields before storing or merging new bars.
- Commit 3df8204d98e65eb35fdecce1f932e8d59f09c437 adds invalid-date and OHLC fixtures to the Amsterdam session suite.
- Commit 07fc5c7b3ae0a401309ca9b04f696301d6b16b3e applies the same strict date validation to chart.js history normalization.
- No verified CI result yet; changes committed only to approved staging branch. No production deployment, no scheduled import. Existing historical data must still be audited independently; these checks prevent future malformed inputs but do not retroactively certify source prices.

## Consolidated Amsterdam ingestion/readiness block — 2026-10-31
Owner's no-micro-fix agreement has been strengthened in AGENTS.md (commit 881c9469a2f0900f25f74b60000541b01b3f6f9a).
- Implemented pure observed-session readiness classification for all 80 XAMS instruments (commit dda5b71057cc94ceeb664716fadb1a5d0f84346a). Distinguishes current, lagging, invalid and unavailable rather than treating a suspended instrument as automatic provider failure.
- Rebuilt latest-session check to collect errors per instrument and emit research/output/amsterdam-session-readiness.json, with explicit source date and provenance (commit 05d33b494ad27d4f03b58da0b72d9b865619a63a).
- Added deterministic fixture cases for complete, lagging, invalid, unavailable, and unexpected instrument count (commit 39d9c5212f646abfc83680ff632c7d0265330d07).
- Integrated fixtures, syntax checks, readiness artifact and failure-on-provider-refresh into the staging workflow (commit 9acf8cb5575ee0555dc0b9da811c904f9d885dab).
- Verified static module imports and workflow step wiring by re-reading all four GitHub files; all six wiring assertions passed. This is NOT an executed Node suite or CI run.
- The workflow currently has no schedule. GitHub cron executes from default branch; owner forbids main changes without approval. Do not claim automatic daily collection exists.
- Existing 80 historical series and four previously lagging sessions are the last known baseline, not freshly revalidated prices. Historical corporate actions and licensing remain unverified.
- No production changes, no forecasts, no claim that daily opening data is live. Pending: actual staging Actions run conclusion, provider freshness and official close reconciliation, Render staging branch alignment.

## Integrated Amsterdam morning/close staging block — 2026-10-31
- The owner reaffirmed: no micro-fix loops; complete coherent blocks. This instruction remains in AGENTS.md.
- Rebuilt sessionReadiness (00a54a79056544714cf897feca621eac7396bae5): rejects impossible dates, duplicate identities, rejected archived bars, missing OHLC, and an empty/invalid universe. Expanded fixture tests (445df30d82100ad76b5c4f96499317e8cb874018).
- Executed six equivalent pure-JavaScript session-readiness cases with Node 22 in the working container: all passed. This is a local functional test of the pure logic, not a checkout-wide integration test.
- Added scripts/history/amsterdam-daily-run.mjs (7c175a9ec3834470477666103615dc94646cc880, f9ae9c3401431bd4f61d8096bf844d1f1070a32b): staging-only 80-stock update, per-instrument error capture, verified-bar diagnostics, phase label morning/close, JSON evidence report. No commit or publish from script.
- Integrated workflow_dispatch phase input, full runner, syntax validation and report artifacts (efe23c408c6f87b4b2aedd792a062bc402eea0b4). A phase label is not independent proof that an official exchange close is final.
- No GitHub cron is operational: staging workflow cannot be scheduled through GitHub's default-branch-only schedule without owner-approved main change or a separate authorized scheduler. Render workspace is not selected, so its cron cannot be configured.
- Need observe actual Actions run ID and result before calling staging operational. No public website updates or live forecasts.

## Amsterdam integrated safety follow-up — 2026-10-31
- Audited the complete morning/close orchestrator, pure session readiness and staging workflow as a unit. The source catalog contains 80 XAMS provider mappings and 5 deliberate XPAR/XBRU references. Attempting to retrieve all 80 history files in one connector operation hit the tool-call limit; do not claim a fresh 80-series data audit.
- Strengthened readiness identity uniqueness and exposed observed-session age (commit 605876d1f855aa5f3cd8f8e2e2a8f587b28b754b); added missing-ISIN regression (f60b8950da853f1077ed1450345b3bda5195dfb3).
- Ran the available local Node 22 session-readiness fixtures in the working container; result: PASS, six scenarios. This local copy predates the latest added regression and is not a full repository CI result.
- Strengthened manual staging publication guard to require all 80 records current and valid for the observed date, no provider failures, and no more than four days of session age (commit 1e882910ed966a91620d5ce64466b4d77f33cc5e). This is a necessary structural gate, not proof of market-close finality or data redistribution rights.
- No daily cron is configured. No staging deployment verified; no production changes. Full CI status remains unverified because connector commit-status returns no workflow conclusion and GitHub Actions page is unavailable through web.

## Full Amsterdam acceptance gate — 2026-10-31
- Re-read current website, week renderer, share chart, data catalog, mapping and provider ingestion code together.
- Confirmed by parsing repository JSON: Amsterdam catalog contains 85 entries; history manifest has 80 XAMS series and exactly five cross-market reference-only shares.
- Added scripts/history/amsterdam-end-to-end-acceptance.mjs (0c8482f93f0e7cfdd21ff84bb099875fe4660d07). This reads all 80 actual committed history files in the Actions checkout, verifies identity, catalog, manifest, OHLC structural validity, coverage and Amsterdam page/chart integration, and writes a complete JSON acceptance report. It does not invent prices or certify source rights.
- Made this gate mandatory in the staging workflow and included its report as an audit artifact (2addc9953dc937462fa01295d22bf508a54003b6).
- Prior staging run 41013786049 was confirmed successful by reading its actual GitHub Actions jobs, but it PRECEDES the latest work and is NOT validation of this new gate.
- Current-run validation and Render staging deployment are still unverified. Render account exposes one workspace named My Workspace, but connector requires owner confirmation before selecting it; no Render mutation performed.
- Scheduling and final price publication remain blocked until an owner-authorized staging scheduler and source/legal verification are available. No production changes.

## Verified 2026-11-12 integrated staging checkpoint
- PR #216 merged at `32f0dd9`; combined CI run 43159399123 succeeded and Render deployment `dep-dbqkka56e07s73fggksg` is live.
- Build: 80/80 histories, 363439 rows, zero invalid bars and zero structural issues. Three lagging relative to newest observed session; this is not proof of missing trades.
- Detailed evidence, remaining session classification and browser blockers: `docs/AMSTERDAM_FINAL_VERIFICATION_2026-11-12.md`.
- Do not declare visual UI, official market-data correctness, licensing or prediction readiness verified.

## 2026-11-12 consolidated UI source contract (pending CI)
- Both Amsterdam market renderers now select the same latest completed Europe/Amsterdam week through `lastCompletedAmsterdamWeek` in `market-week-core.mjs`.
- Both Amsterdam market renderers use the committed local manifest and stored histories; no divergent external Worker history for the XAMS listing page.
- Official no-trade audit remains fixed to October 2026 and cannot be reused to certify another week; obsolete non-catalog candidates removed, no new NO_TRADES assertions.
- The fixed October reference fixture remains for historical regression; live rolling week is not silently treated as fully observed.
- These edits require full staging validation before declaring deployed.

## 2026-11-12 canonical single Amsterdam page (pending staging verification)
- Canonical Amsterdam page: `market.html?market=amsterdam` with `generic-market.js`.
- All homepage Amsterdam links now target the canonical URL. `amsterdam.html` is a backward-compatible redirect, not a second market page or data pipeline.
- Retire `amsterdam-week.js` entirely; the old dual-renderer fixture is replaced with a redirect assertion. Other markets retain the shared generic page.
- Rollback: revert this atomic commit on the development branch if regression fails. Production untouched.

## 2026-11-12 consolidated navigation, calendar and regression block (staging validation pending)
- Preserve the single canonical market renderer and route every Amsterdam share name directly to `share.html` with ISIN, MIC and ticker.
- Keep the exact week used for loading as part of the immutable display snapshot, avoiding a week mismatch if the date changes during loading.
- Extend regression tests for Friday/weekend/Monday Amsterdam calendar boundaries and for history-chart navigation.
- Do not change market prices, fill missing candles or assert verified no-trade without official evidence.

## 2026-11-12 full-site architecture investigation and consolidated navigation correction
- Repository tree: 638 entries, 329 JavaScript modules/scripts, 14 HTML documents. Multiple legacy country pages still use `market.js`; removing it would break non-Amsterdam pages. Do not delete it without migrating those pages.
- The production Render service `koersplein` is tied to `main`; the tested staging service is tied to `amsterdam-reset-20261027`. Production is not updated by staging deployments.
- The daily history workflow is dispatch-only and deliberately blocks publishing when source, adjustments, session completeness and provenance gates fail. Do not bypass those controls or claim fully automatic verified prices.
- Homepage now describes a rolling completed week, not the old October regression fixture; Amsterdam share breadcrumbs return to the canonical market page. Regression coverage added.
- Remaining blockers before production: complete legacy page migration/deduplication, official market-data publication evidence, live browser verification and a safe daily publishing policy. Never claim those solved by a green build.

## 2026-11-12 consolidated legacy-market page migration
- Seven old country-specific HTML market renderers replaced with lightweight backward-compatible redirects to the shared `market.html` and `generic-market.js` architecture. Amsterdam already redirected.
- Share-page breadcrumbs now always target the canonical market route. Tests verify all seven old URLs do not run `market.js`.
- The legacy `market.js` source is retained until the repository-wide reference and consumer audit proves it is safe to delete; no unsupported claims of deletion.
- No production changes, price modifications, or workflow scheduling changes. Independent market-data provenance and publication permissions remain outstanding.

## 2026-11-12 canonical-market regression alignment
- First staging build of the seven-market redirect migration failed because the previous test still expected the retired Amsterdam-only breadcrumb special case. The shared breadcrumb contract is now tested instead; the new build must pass before considering the migration deployed.

## 2026-11-12 removal of duplicate market renderer
- Following migration of seven legacy venue HTML pages to canonical redirects and a successful staging build, removed unused root `market.js`. Added regression assertion that this duplicate renderer cannot return. Canonical implementation remains `generic-market.js` via `market.html`.
- Data provenance, automatic refresh schedule and full browser validation are still separate launch gates; no fabricated data or bypass of source controls.

## 2026-11-12 scheduled diagnostic gate
- The Amsterdam daily history workflow now declares a weekday 18:15 UTC schedule for diagnostics, baseline checks, provider refresh in temporary CI workspace and downloadable audit evidence. This is NOT a publishing schedule.
- GitHub Actions scheduled workflows only run from the repository default branch; because this workflow currently lives on `amsterdam-reset-20261027`, the schedule is NOT active until an explicitly reviewed workflow is present on the default branch. No claims of automatic updates before that condition is met.
- Production remains unchanged; audited price publication continues to require explicit dispatch and independent provenance/readiness gates.

## 2026-11-15 — company-register/provider/history consolidation

- Consolidated implementation on `amsterdam-reset-20261027`, based on `dcc59552`; exact owner-approved 80 XAMS and 105 Brussels identities are protected by reviewed identity digests.
- Removed automatic directory replacement; central approved-only provider routing now serves ingestion consumers; timed/untimed response validation is shared. Status opens the database read-only, and the generic history validator has no status-write side effect.
- Historical primitives and their tests are market-neutral; retained Amsterdam-specific manifest/public-integration guards. All archived history bytes are preserved.
- All-105 Brussels read-only source comparison and the two older-history checks are documented in `docs/REGISTER_HISTORY_CONSOLIDATION_2026-11-15.md`; seven differing OHLC sessions and variable Euronext coverage prevent automatic fallback promotion.
- Local regression evidence and exact command outcomes: `research/output/consolidation-regression-summary.json`. No claim of fresh GitHub CI, Render alignment, deployment or complete market-data correctness.
- Next coherent deliverable: review the seven Brussels source discrepancies and establish a verified per-company historical mapping/backfill contract before any Brussels import or publication. Do not repeat issuer-selection research or delete archived histories.
- Rollback: revert this single consolidation commit on the development branch. No production changes or database migrations.

## 2026-11-17 — European development consolidation

- Work remains on `consolidation-20261116`, based on `43999b80`; the four preexisting consolidation changes were retained and extended.
- The central register preserves 80 XAMS, 105 XBRU and 664 XPAR companies. Daily processing is independent of prediction history eligibility.
- Retired duplicate daily writers, Amsterdam-only daily orchestration, raw-catalog universal writer, market-specific Machine 1 runners and seven historical Paris Actions wrappers. Source evidence, approved identities, stored historical files and historical research outputs are preserved.
- Universal daily collection/archive and prospective research now share identities, strict OHLC validation, immutable reference fields and bounded calendar horizons. Historical source completeness and adjustment-provenance gates remain in place.
- Evidence, exact file list, local regression results and operational limits: `docs/CONSOLIDATION_2026-11-17.md` and `research/consolidation/2026-11-17/`.
- No production write/deployment, no claim of active unattended scheduling or verified Render configuration. Existing legacy history problems are quarantined rather than rewritten.

## 2026-11-17 — completion of approved daily-session evidence

- Continued from a99377c on consolidation-20261116; exact 80/105/664 company contracts retained.
- Investigated all 152 unresolved sessions with real official header/history evidence and approved Yahoo routes. Complete evidence chain: 698 executed OHLC sessions, 138 corroborated no-trade sessions, 13 unproven session statuses.
- Added maintained exchange calendar/DST guards, official last-trade corroboration, visible daily statuses, preserved proved no-trade statuses on weaker reimports, and corporate-action quarantine for Toosla from 17 November.
- Corrected the homepage’s raw Paris count (770) to the approved catalog (664). No production Worker/CORS or main-branch scheduling changes.
- Live browser verified lists, searches and ASML graph. Brussels/Paris deep-history reads are blocked by the Worker’s production-only CORS configuration; no claim that fixture tests solve that connection.
- Full report and measured operational limits: docs/COMPLETION_2026-11-17.md and research/completion/2026-11-17/. Await recorded GitHub execution/deployment result before claiming the new build live or cron active.

## 2026-11-18 — European operating checks

- The existing collector checked the completed 17 November session against live sources across the full register. Amsterdam 78 traded, 2 no trades, 0 unverified. Brussels 98, 1, 6. Paris 509, 149, 6. A replay in disposable storage archived 685 daily bars with zero conflicts and preserved identical history bytes on repeat. Toosla's retired ISIN remained quarantined. These measurements concern 17 November; the evidence for 16 November remains unchanged.
- The archive rejects a market snapshot that still has zero confirmed rows after preserving any existing evidence for that date. A new regression demonstrates that the previous usable snapshot is retained and other markets are still archived. The existing Actions workflow independently reports the intended market dates, counts and archive failures after successful markets are saved. The exact-commit deployment step runs both regression suites before calling Render. These changes are limited to the central development pipeline and can be reversed by reverting their commit on the development branch.
- GitHub still uses main as its default branch. The Amsterdam staging cron there runs the legacy close importer and writes to amsterdam-reset-20261027. The central workflow has no active cron. A future authorized transition must replace the legacy schedule in one cutover, target only the development ref and retire the legacy test-publication automations before the first scheduled run. Verify the first unattended session in Actions and on Render.
- Render service srv-dajuqaek1f9s739gu8kg still links codex/koersplein-home-history with auto-deploy off. The observed live commit is a99377c1d1e8684a374e580ab7484901e47223f1 (dep-dbtunmp42hec73b2gi3g). The available Render connector can trigger only the linked branch, and the previous exact-commit workflow reported BLOCKED_CREDENTIAL_ABSENT. The required access is permission to change this test service's linked branch and deploy a specified commit, via the dashboard or a securely configured Render API credential.
- Browser checks on the live deploy confirmed 80, 105 and 664 distinct listings, search and share-to-market navigation, and the old Paris homepage count of 770. The last visible session is 13 November. ASML displayed 7,242 history points. The historical API returns HTTP 200 for the exact ABO and 2CRSI listing keys XBRU:BE0974278104 and ALXP:FR0013341781, with 4,648 and 2,138 bars respectively through 26 October. The test origin is missing from the API's CORS response. The production origin is permitted. Deployed charts for ABO and 2CRSI remain blocked; approved read-only access to the existing store for the test origin is required.

## 2026-11-20 — vijfbeurzenintegratie

Geïntegreerde voorbereiding voor de geautoriseerde werkbranch consolidation-20261116. Amsterdam 80, Brussel 105 en Parijs 664 blijven dezelfde identiteiten houden. Dublin 16 en Lissabon 34 komen uit hun gecontroleerde registers. De collector, archiver, browsercatalogus en chartvalidator worden gedeeld. Lokale historie blijft aanwezig voor alle 50 toegevoegde bedrijven. Voor 19 Brusselse/Parijse noteringen wordt een jaar bronhistorie toegevoegd, met behoud van alle reeds aanwezige records en bronconflicten. 28 bronreeksen en de Toosla-opvolging zijn nog onvoldoende bewezen.

De stagingpublisher leest het laatste afgesloten beursmoment per goedgekeurde markt. Het GitHub-secret voor directe Render-publicatie ontbreekt. De bestaande gekoppelde publicatietaak gebruikt de gevalideerde run en exacte commit. De eerstvolgende onbemande proef blijft nodig voordat onbemande publicatie als bewezen geldt. Zie research/completion/2026-11-20 voor testplan en herstelbewijs. Exacte commit, GitHub-runs en live acceptatie volgen in het opleveringsrapport.

## 2026-11-20 — officiële segmentroutering en live browseracceptatie

Geplande run 44795578708 heeft zonder handmatige import alle vijf markten voor 20 november verwerkt en opgeslagen; register, vijf daily-jobs, archivering en verificatie slaagden. Zeven afwijkende latere bronwaarnemingen bleven als archiefconflict gemeld, met behoud van de eerder bevestigde records. De directe publicatiestap mist nog steeds het Render-secret; de bestaande gekoppelde publicatietaak is nu in deze conversatie integraal uitgevoerd. De geteste commit a8627e0965821c10d95d9476e9aef71062b5fdb4 wordt door de bestaande testservice gebouwd (dep-dc09mum1egvs738f3kvg). Dit is nog geen bewijs van een volledig onbemande Render-publicatie.

De gedeelde officiële statusdispatcher miste ALXB en MLXB, hoewel bronprovider en quoteparser deze MICs ondersteunden. Provider en dispatcher delen nu één ondersteunde-instrumentfunctie. Replay door de daadwerkelijke dispatcher van zes opgeslagen officiële bronparen bewijst vier NO_TRADES en twee terecht SESSION_UNVERIFIED. De bestaande workflow wordt ook bij wijzigingen in deze bron- en regressiebestanden uitgevoerd, zodat een bronwijziging automatisch de hele keten test. Geen tweede importer of workflow toegevoegd. Rollback: uitsluitend deze dispatcher/provider/triggerwijziging terugdraaien; archiefrecords behouden.

Live browsercontrole bevestigt homepage-aantallen 80/105/664/16/34 en getekende grafieken voor ASML (7.247 dagen), ABO (4.653) en 2CRSI (2.143), elk tot 20 november. Periodeknoppen werken; oudere koerssprongen blijven met expliciete structurele waarschuwing zichtbaar en zijn geen bewezen totaalrendement. Bronproblemen voor 28 Parijse histories en Toosla blijven open. Een lokale verse Euronext-proef van zeven Brusselse segmenten gaf HTTP 503; dit bewijst geen ontbrekende handel en rechtvaardigt geen statuswijziging. De officiële geplande GitHub-run vormt de eerdere succesvolle bronroute. Nieuwe centrale code is lokaal met npm test en history:test gecontroleerd; verse volledige GitHub-run en Render-uitkomst worden na publicatie apart vastgesteld. Productie en main blijven ongewijzigd.

### Aanvullende acceptatie en concrete blokkade

Commit 87b05202395ac4931da4dc48d31d631e5b4f2cad bevat de gedeelde Brusselse route. Regressierun 44800564683 is geslaagd. De volledige importproef 44800564767 kreeg Euronext HTTP 503 voor Dublin en Lissabon (16/16 en 34/34 onbevestigde nieuwe bronwaarnemingen); verify-daily faalde en deploy-test werd terecht overgeslagen. Archivering en onderzoek slaagden; eerder bewezen 20-novembersessies en bars bleven bewaard. Dit is GEEN geslaagde volledige import. Een onafhankelijke lokale POST-proef bevestigde dezelfde 503. Geen herhaalde blinde workflowstart.

Render dep-dc09mum1egvs738f3kvg is live sinds 20 november 20.19.35 uur Nederlandse tijd op de laatste volledig geteste gegevenscommit a8627e0965821c10d95d9476e9aef71062b5fdb4. Alle vijf gepubliceerde sessies zijn via HTTP gecontroleerd op 20 november en de exacte aantallen 80/105/664/16/34. De latere bronroutewijziging is door de importblokkade nog niet live gepubliceerd.

De volledige vergelijking van alle 50 Dublin-/Lissabon-histories toont 37 grafiekblokkades bij strikte numerieke gelijkheid. Vier daarvan zijn uitsluitend IEEE-float32-weergaveverschillen. De gedeelde chartmerge accepteert nu alleen aantoonbaar dezelfde float32-representatie (zoals 14.8 tegenover 14.800000190734863) en behoudt de oorspronkelijke basisbar exact. Werkelijke OHLC-verschillen en ieder volumeverschil blijven blokkeren. Regressie gebruikt de echte Samba-bronregel van 26 januari en negatieve prijs-/volumetests.

Na die precisiecorrectie blijven 33 instrumenten met 434 betwiste overlappende dagen over: 31 met prijsverschillen en twee uitsluitend met volumeverschillen. Geen bron is stilzwijgend vervangen, geen conflictdag is verwijderd en geen tegenstrijdige grafiek wordt als betrouwbaar gepubliceerd. Details staan in research/completion/2026-11-20/live-chart-source-conflicts.json. De precisiecorrectie is lokaal getest; een nieuwe GitHub-regressie volgt op de samenhangende acceptatiecommit. Publicatie daarvan wacht op een geslaagde verplichte ketencontrole.

Visueel waargenomen: ASML, Aalberts, ABO, Candela, 2CRSI, MLOTT en Senus tekenen; Samba toont het precisieconflict op de live versie. De periodeknoppen, marktzoekfunctie, terugnavigatie, ontbrekende-koersstatus en afzonderlijk gedateerde laatste historische koers werken. Een mobiele viewport of echt mobiel toestel kon via de beschikbare browserbediening niet worden ingesteld; mobiel is dus nog niet visueel geaccepteerd. De hoofdoorzaak is nu naast 28 ontbrekende Parijse bronreeksen ook expliciet een bronvergelijkingsdossier voor 33 nieuwe-markt-histories. Alle vijf markten blijven volgens de strenge eindcriteria NOG NIET AFGEROND. Volgende stap: bronbeschikbaarheid herstellen/afwachten, de conflicterende reeksen onafhankelijk verifiëren en de bestaande centrale cyclus opnieuw laten slagen. Geen zesde beurs starten.

## 2026-11-21 — coherent raw-source and verified successor completion

The Euronext source recovered. Retry of 44800564767 passed collection/archive/verify and pre-publication tests; b320ae0b was deployed to test (dep-dc0i61bm8hqs73ejnp3g). Existing membership remains 899; production/main/Cloudflare are unchanged.

Official raw source review now covers all 434 disputed Dublin/Lisbon dates for 33 companies, and all 50 historical merges pass. The provider explicitly requests raw N instead of mixing adjusted Y with raw Yahoo history. Both archived inputs remain immutable; a dated identity-bound review selects the actually observed official raw row or preserves the confirmed base. Changed input observations still block. See docs/COMPLETION_2026-11-21.md and frozen source evidence.

Toosla has a verified separate successor series with three executed sessions (18–20 November). Current listing derives from the existing instrument event, with operational activation for session 20 November. Stable company membership and the old history remain intact; retired unverified identity evidence is retained. Old and new prices are never joined. The original Paris decision-derived catalog is unchanged.

Fresh raw-source checks still yielded no executed OHLC bars for the 28 missing Paris Access histories. Independent browser/mobile acceptance and first unattended scheduled publication remain to be established on the newly built test version. Local mandatory checks pass; the final report must distinguish that from the subsequent exact GitHub run and Render outcome.

### Fresh-archive acceptance checkpoint

Integrated commit b1a912e2fa21ab3a56f15b3685869133c0dcc238 passed independent regression 44869334381. Full run 44869334368 executed all five imports, archived all 899 companies without storage errors, and passed verify-daily. Stored session 20 November: XAMS 78 TRADED/2 NO_TRADES; XBRU 98/7; XPAR 516/144/4 SESSION_UNVERIFIED; XDUB 14/2; XLIS 26/8. Nine later source conflicts were preserved without replacing old records. Toosla's old unverified row is retained as retiredIdentityEvidence and the current row uses the verified new ISIN.

The final pre-deployment test exposed an outdated assumption in the new successor regression: it searched only the current rows for the predecessor evidence. The regression now verifies that the exact original evidence remains in either its pre-activation position or its retained historical field. It still fails if the evidence is lost and still blocks migrating a proved predecessor record. This is tested against the real newly archived XPAR snapshot. A single failed deployment job is retried after this correction; no collection/data policy is loosened. Final tested SHA and Render live result remain subject to the actual job outcome and are recorded in the delivery report.

## 2026-11-26 — Europees werkblok

De werkbranch bevat voor 25 november vijf sessies met de beschermde 80/105/664/16/34 ondernemingen. De testsite diende bij controle de vijf bestanden van 24 november uit. Amsterdam en Lissabon hadden op GitHub geen onbevestigde dagstatussen, Brussel één, Parijs vier en Dublin één. De eerste wijziging `7c531e0aa29aa4035e8497d89eaff6b6278795a1` is geslaagd in GitHub-regressie 45758734477. De huidige werkbranch heeft een getoetste Milaan-selectie van 360 en een Oslo-selectie van 243 in onderzoek. Beide gebruiken dezelfde Euronext-identiteitscontrole en centrale kalender. De werkbranch gebruikt de 360 Milanese bedrijven op de homepage en in de centrale beurs- en aandeelweergave. Koersdata blijven in voorbereiding. Het prijsbestand voor een nieuwe markt kan pas in de openbare importcyclus na verificatie van de herpublicatierechten. Zie [Europees werkblok](EUROPEAN_WORK_BLOCK_2026-11-26.md) voor alle bronmetingen, tests en open beslissingen.


## 2026-11-26 — technische opschaling

De bestaande 899 registeridentiteiten en de vijf dagarchieven van 25 november zijn opnieuw gecontroleerd. De gedeelde technische status, geschiedeniscontrole en toelatingsvalidatie werken op de checkout. Voor een nieuw marktregister vereist de centrale ingang bewezen gratis openbare historie- en dagbronnen naast de gecontroleerde identiteit en kalender. De geplande verwerking van 25 november archiveerde alle vijf beurzen vóór de publicatiefout `BLOCKED_CREDENTIAL_ABSENT`. De testsite wacht op de bestaande publicatieroute met geldig Render-secret. Milaan en Oslo zijn herbevestigd op 360 en 243 geselecteerde identiteiten. Verdere bronnen, resterende blokkades, verificatie en rollback staan in [Europese opschaling](EUROPEAN_SCALING_2026-11-26.md).


## 2026-11-26 — publicatie, Trade Files en ontbrekende geschiedenis

De geplande GitHub-route geeft de Render-secretnaam correct door. De publicatiejob ontving geen sleutel. Een nieuwe gratis Milanese dagbron is technisch gemeten: de Euronext Trade File heeft voor 25 november dezelfde 310 verhandelde ISIN/MIC-identiteiten als de beurscontrole. Acht van dertien koersproeven wijken af op slot of volume. De vergoeding voor bepaalde Milanese data na middernacht is volgens Euronext geschrapt. Voor automatische koerspublicatie blijven de exacte bronvoorwaarden en berekeningsmethode te verifiëren.

Alle 28 Parijse grafiekgaten zijn opnieuw gecontroleerd rond de laatst gemelde transactiedatum. Er kwamen 33 regels zonder volume en geen volledige OHLCV-dag terug. De bronbevindingen zijn beschikbaar in de aandeelpagina en het statusrapport. De lokaal opgeslagen forecast-ingang bevat 110 structureel bruikbare reeksen, met nul volledig geverifieerde kandidaten. Voor exacte metingen, bronverwijzingen, voorwaarden en herstelroute zie [Publicatie en historie](EUROPEAN_PUBLICATION_AND_HISTORY_2026-11-26.md).

## 2026-11-27 — volledige Milanese bronvergelijking en eerste verzegelde voorspelling

Op basis van b3e2cb2 zijn alle 360 Milanese identiteiten voor 26 november opnieuw aan officiële dagelijkse bronwaarnemingen getoetst. De gedeelde Trade File-parser telt nu orderboek, dark en buitenboek apart en dedupliceert transactie-ID's. Alle 309 verhandelde identiteiten hebben exact bevestigd totaalvolume, open, hoog en laag. 293 hebben volledig gelijke OHLCV zonder volgordeambiguïteit, één heeft ambigue laatste transacties en 15 een afwijkende slotreferentie. 51 officiële nulvolume-regels blijven buiten het OHLC-archief. Het bron-/rechtenbesluit blijft geblokkeerd voor publicatie; 360 is een selectie in preview en geen zesde actieve koersbeurs.

De bestaande forecastlezer ondersteunt een expliciet beoordeeld, brongebonden venster van 253 open sessies voor Adyen en Basic-Fit tot 26 november. De originele opslag blijft intact. Drie gecontroleerde hoog/laagcorrecties bestaan uitsluitend in het modelvenster. N/Y-bronvergelijking, actuele instrumentidentiteit en beschikbare bedrijfsmededelingen zijn vastgelegd. De bestaande consensusformule heeft vóór de beursopening van 27 november om 06:32 Nederlandse tijd de eerste selectie verzegeld: Basic-Fit, referentie 31,28 EUR, doel +30% binnen drie maanden. Het cohort telt twee van 80 Amsterdamse ondernemingen en de vooraf vastgelegde benchmark bevat diezelfde twee aandelen. Nul afgeronde voorspellingen betekent nog geen meetbaar slagingspercentage of bewezen modelverbetering. Beide oudere ledgerrecords zijn exact behouden.

Uitgevoerd en geslaagd: npm test, audit:codebase, history:test, alle researchtests en de Paris-selectiecontrole. De vijf registers en prijsarchieven zijn ongewijzigd. Het lokale statusrapport toont één verzegelde voorspelling en twee beoordeelde invoervensters. GitHub-CI en publicatie van de nieuwe commit worden afzonderlijk vastgesteld. De laatste waargenomen testdeploy is dep-dc47u0d9el5s73ag70d0 op b3e2cb2. Geen nieuwe handmatige import, workflowstart, deployment, main-, productie- of Cloudflare-wijziging. Details, bewijs en rollback: [Milaan en eerste voorspelling](MILAN_AND_FIRST_FORECAST_2026-11-27.md).

## 2026-11-27 — aanvullende bronafronding en cohortuitbreiding

De bestaande Milanese 360-responseproef is met de expliciete Last-kolom herhaald. Alle 309 laatste transactieprijzen zijn aangetroffen onder de transacties met de laatste tijdstempel. Zeven officiële Close-referenties verschillen van Last; dat onderscheid is nu afzonderlijk geregistreerd. De eerder gemelde vijftien verschillen en ene volgordeambiguïteit zijn als brondefinitie uitgewerkt. De standaard-OHLCV-parser en koersarchieven blijven ongewijzigd. Milaan blijft een preview van 360; publicatierechten, operationele bronroutes/navigatie en uitgever-ID's zijn nog niet toegelaten. De statuspagina gebruikt dezelfde centrale toelatingscontrole en toont de bronproef via een gehashte contractverwijzing.

Zeventig aanvullende Amsterdamse vensters zijn met verse officiële N-data vergeleken. Zestien zijn na N/Y-, valuta-, identiteit- en volledige mededelingencontrole afzonderlijk toegelaten. Met de twee bestaande zijn 18 vensters van elk 253 sessies beschikbaar voor peildatum 26 november. Vijftien hebben een eerste prijs-/volume-/sessieconflict, 38 vragen bron- of gebeurtenisbeoordeling en één quoteverzoek liep vast. De herbruikbare audit-CLI schrijft uitsluitend voorstellen. De oorspronkelijke Basic-Fit-selectie, benchmark, twee oudere records en twee eerdere vensterbeslissingen blijven exact behouden. Er is nog één verzegelde voorspelling en nul afgeronde resultaten.

De nieuwe officiële Oslo-export bevestigt dezelfde 292 identiteiten. Heder Bank heeft nu een geverifieerde eerste afgesloten XOSL/NOK-sessie. De onderzoekselectie telt 244 kandidaten, 45 uitsluitingen en drie open gevallen. Alle eerdere 243 kandidaten blijven exact behouden. Oslo is niet operationeel geactiveerd. De overige Europese rangschikking wordt hergebruikt.

Geslaagd: npm test, audit:codebase, history:test, alle 21 researchtests en de Paris-selectiecontrole. Nieuwe regressies dekken echte Last/Close-tabellen, de 16 beslissingen, bron-/gebeurtenisafwijzingen en de eerste Heder-sessie. De bestaande vijf actieve registers en koersarchieven zijn ongewijzigd. GitHub-CI en live publicatie van deze wijziging worden apart vastgesteld. Bij controle diende Render nog b3e2cb2 uit; de vorige commit 64c4f0b had een geslaagde regressie 45946816411. Geen handmatige import/deploy of wijziging aan main, productie of Cloudflare. Details en rollback: [Aanvullende bronafronding](EUROPEAN_SOURCE_COMPLETION_2026-11-27.md).

## 2026-11-27 — Milanese toelating en dagelijkse modelvoortzetting

Op basis van 178484c zijn alle 360 Milanese uitgeveridentiteiten gecontroleerd: 357 exacte GLEIF/ANNA-koppelingen en drie aanvullende primaire bevestigingen met actuele GLEIF-entiteitsrecords. De geselecteerde ISIN/symbool/MIC-identiteiten en de 899 actieve ondernemingen blijven ongewijzigd. Navigatie en technische dag-/historieroutes zijn ingevuld. De legacy COMPLETE-status is met behoud van oude metadata gecorrigeerd naar geblokkeerd. De centrale operationele controle meldt voor Milaan nu uitsluitend UNVERIFIED_PUBLICATION_RIGHTS. De actuele oktober-2026-contracten en het waiver-formulier bewijzen geen onvoorwaardelijke kosteloze publicatie of historisch archief; er is geen aanvraag, mail of overeenkomst ingediend.

Alle 51 Milanese nulvolumegevallen zijn met verse officiële quoteheaders bevestigd. De volledige 360-bedrijvenreplay doorloopt de bestaande collector, archivering, grafiekpublicatie en beursrenderer in tijdelijke opslag: 309 verhandeld, 51 geen handel, nul onbevestigd. Voor ABTG is de echte voorgaande slotkoers van 25 november behouden. De tweede archivering is bytegelijk. De publieke operationele registratie van Milaan blijft afwezig.

De bestaande geplande onderzoeksjob controleert voortaan nieuwe bronvensters voor uitsluitend de achttien eerder handmatig beoordeelde ondernemingen. Append-only besluiten, gehashte bronbestanden, ongewijzigde overlap, volledige mededelingen, primaire identiteit en valuta worden gecontroleerd. Nieuwe correcties/kapitaalgebeurtenissen, verouderde bronnen en suspensies blokkeren. Tijdelijke fouten zijn per onderneming herstelbaar zonder dubbele bronvragen. De lezer speelt opgeslagen besluiten opnieuw af. Ook gevalideerde uitkomsten en benchmarkmetingen vereisen een bevestigde broncontrole voor hun evaluatiedag. De modelrekenregels veranderen niet.

Werkelijk uitgevoerd voor 26 november: achttien dossiers hergebruikt, nul nieuwe voortzettingen, nul onbevestigd. De normale onderzoeksingang is uitgevoerd zonder nieuwe selectie. De ledger is bytegelijk aan de uitgangsversie; de eerste voorspelling en haar tweeledige benchmark zijn exact behouden. Er is geen 27-novembersessie of teruggedateerde voorspelling gemaakt. De software-replay over echte 25→26-data bevestigt 252 overlappende dagen, één echte nieuwe sessie, gedeeltelijk bronherstel en blokkering van corrupt bewijs.

Voor Oslo zijn met dezelfde gratis koppeling 222 van de 244 kandidaten aan een LEI gekoppeld. De overige 22 blijven afzonderlijk open; het register wordt niet automatisch aangepast. De statuspagina toont de opgeslagen Milanese toelatingsproef en echte dagelijkse venstercontrole. Tests, actuele GitHub-regressie en publicatie worden apart vastgesteld. Render diende bij controle nog b3e2cb2 uit. Geen handmatige import/deploy, main-, productie- of Cloudflare-wijziging. Zie [Milanese toelating en dagelijkse voortzetting](MILAN_ADMISSION_AND_DAILY_FORECAST_2026-11-27.md) voor bronbesluit, keten, controles en rollback.

## 2026-11-28 — actuele archieven behouden en voortzetting werkelijk uitgevoerd

De geplande verwerking heeft intussen de vijf 27-novembersessies opgeslagen in 23f6e97 en het onderzoeksresultaat in 3bf81b7. Deze commits zijn vóór afronding van het ontwikkelblok behouden met een fast-forward; geen opgeslagen koersen zijn vervangen. De echte dagelijkse broncontrole over 27 november heeft zeventien dossiers voortgezet en één tijdelijke Acomo-timeout apart gehouden. De gerichte herhaling heeft alleen Acomo opnieuw opgehaald en de andere zeventien lokale dossiers hergebruikt. Alle achttien modelvensters zijn nu voor 27 november bevestigd, met onveranderde oorspronkelijke handmatige beslissingen en inhoudsgebonden bronbewijs.

De normale onderzoeksingang is daarna op 28 november om 06:21:36 Nederlandse tijd uitgevoerd op basis van de afgesloten vrijdag 27 november. Zij heeft IMCD vooraf verzegeld als nieuwe onderzoeksselectie, met een cohort en benchmark van achttien ondernemingen. De oorspronkelijke Basic-Fit-selectie en haar benchmark van twee ondernemingen blijven exact behouden. Er zijn twee verzegelde open voorspellingen, twee oudere onbevestigde records en nul afgeronde gevalideerde resultaten. Er is geen koers of handelsdag voor zaterdag 28 november gemaakt. De nieuwe selectie is een prijsproef op vrijdagreferentie, geen uitvoeringsprijs of bewezen handelsrendement.

De bestaande publicatieautomatisering is gelezen en ongewijzigd behouden. Haar laatste resultaat meldde terecht dat een gewijzigde branch-head na de dagelijkse validatie publicatie blokkeert. Een geslaagde algemene regressie vervangt die exacte dagelijkse SHA-controle niet. Render stond bij controle nog op b3e2cb2. De nieuwe ontwikkelcommit, haar onafhankelijke CI en publicatiestatus worden in de eindrapportage afzonderlijk benoemd.

## 2026-11-28 — historische dekking en gericht herstel

Uitgangscommit 4749e42. De bestaande centrale archiver heeft 681 ontbrekende
raw-archiefregels van 13 november aangevuld uit al bevestigde sessiebestanden:
Amsterdam 76, Brussel 94, Parijs 511. Alle 383.741 bestaande raw regels, 47
sessiebestanden, de vijf registers met 899 ondernemingen en de volledige
voorspellingsledger zijn behouden. Nul nieuwe koersbronverzoeken. Het gehashte
plan is onder dezelfde schrijflock als de dagarchiver opnieuw gecontroleerd.
Een onderbroken verwerking en herhaling zijn met echte gegevens getest;
de tweede echte toepassing is byte-idempotent. Er is één centrale opslagroute.

Het statusrapport telt unieke complete dagen en bevestigde dagarchiefdagen apart,
met bron-/statusconflicten, kalenderbereik en onbekende noteringsstart. De lokale
build bevat 384.340 unieke complete bedrijf/dag-observaties; dit bewijst geen
volledige externe historie of totaalrendement. De onderzoekslezer hergebruikt nu
de bestaande bewezen float32-regel, zodat de herstelde overlap de eerdere
beoordeelde forecastvensters niet ten onrechte blokkeert. Werkelijke verschillen
blijven blokkeren. Twee verzegelde open voorspellingen, nul afgerond; geen
modelrekenregel, historische prijs of bevroren voorspelling gewijzigd.

De bestaande dagelijkse CLI probeert alleen tijdelijke transportfouten één keer
gericht opnieuw; bevestigde/no-trade- en identiteits-/valutaproblemen worden niet
blind herhaald. Op echte bars met geïnjecteerde storingen getest, nog geen echte
nieuwe geplande hersteluitvoering geclaimd. De statuspagina toont ook de concrete
voorspellingen, de echte herstelmeting en bronrechten voor nieuwe aanvulling.

Oslo: 22 actuele GLEIF-entiteiten onderzocht, 21 aanvullende primaire bruggen,
243/244 uitgevervoorstellen, nul dubbele uitgevers. RomReal blijft open wegens
ontbrekende primaire ISIN-LEI-brug. Geen goedgekeurd register automatisch gewijzigd.
Milaan blijft uitsluitend wegens onbevestigde gratis herpublicatierechten niet
operationeel. Nieuwe historische netwerkrequests blijven eveneens afhankelijk
van expliciete gratis archiefrechten; bestaande vijf bronregisters ongewijzigd.

Alle bestaande hoofdtests, codeaudit, historietests, Paris-selectie en 22
researchtests zijn lokaal geslaagd; aanvullende status- en Oslo-tests ook.
Render stond bij read-only eindcontrole nog op b3e2cb2. Commit/CI en uitgestelde
geplande publicatie worden apart in de oplevering vermeld. Main, productie en
Cloudflare zijn ongemoeid gelaten; geen handmatige import/deploy of extra dienst.
Ontwerp, bewijs, beperkingen en rollback:
[Historische dekking en herstel](HISTORY_RECOVERY_BLOCK_2026-11-28.md).

## 2026-11-28 — Parijse bronnen, begrensde sessiereviews en volledige Oslo-identiteiten

Basis ae1c736. De bestaande opslag is read-only onderzocht voor 85 ontbrekende
Parijse lokale reeksen. 57 exacte manifestkoppelingen, 54 met 36.479 complete
positieve OHLCV-regels, drie uitsluitend nulvolume, 28 eerder onderzochte
brongevallen. De 54 zijn werkelijk in de centrale historie hersteld; alle 896
vooraf aanwezige JSON-archiefbestanden zijn bytegelijk gebleven. De volledige
oorspronkelijke bronwaarnemingen zijn in gehasht bewijs bewaard. Nieuwe reeksen
blijven ongeschikt voor modeltoelating totdat prijsbasis en corporate actions
afzonderlijk zijn bewezen. Grafieken tekenen geen nulvolume-/onvolledige
referenties als handelsdagen. Beursweergave heeft 55 extra echte oudere
lastConfirmedBar-velden gekregen, zonder nieuwe handel te verzinnen.

126 oudere onbevestigde sessies zijn door de bestaande archiver verbeterd met
later opgeslagen officieel bewijs binnen zeven dagen: XAMS 1, XBRU 11, XPAR 114.
Alle oorspronkelijke onbevestigde records en alle 9.449 bevestigde besluiten
blijven bewaard. knownAt/beoordelingsdatum voorkomt vooraf bekende schijnkennis;
de gedeelde as-of-projectie gebruikt vóór die datum het oorspronkelijke record.
Koersen en de gehele voorspellingsledger zijn onveranderd. Herhaling en negatieve
bewijsproeven slagen. 111 opgeslagen sessies en zes gevallen op de laatste
sessie blijven onbevestigd. De zes verse bronproeven zijn expliciet geen bewijs
voor afsluiting. Geen handmatige workflow of collector gestart.

Parijs heeft nu 633/664 lokale reeksen; actieve vijf samen 420.819 complete
unieke bedrijf/dagen. Geen volledige-historie- of totaalrendementclaim.
De 31 resterende gevallen zijn 28 bestaande brongevallen plus AROCA DEL PINAR,
IGIS NEPTUNE en STUDENT PROPERTY met alleen referenties zonder volume.

Oslo: de actuele officiële 292-regellijst matcht alle 244 geselecteerde
identiteiten. Het RomReal-prospectus verbindt het met spaties gedrukte ISIN
deterministisch aan registratie 37382 en daarmee de actuele GLEIF-LEI.
244 unieke uitgevers, nul dubbele LEI's. Nieuwe cataloguspreview gebruikt de
bestaande centrale toelatingscontrole. Geen actieve registertoelating: dagelijkse
bronroute en gratis openbare rechten blijven onvolledig. Milaan blijft op de
bestaande rechtenblokkade. Alpha Vantage/Twelve Data/Stooq/Borsa-alternatieven
leveren geen bewezen onvoorwaardelijke gratis route op; geen betaalde verplichting.

Hoofdtests, codeaudit, historietests, Paris-selectie en 22 researchtests geslaagd;
aanvullende echte bron-/opslag-/grafiek-/statusketen en temporele tests ook.
Render stond bij controle nog op b3e2cb2. GitHub-commit, onafhankelijke CI en
nog niet uitgevoerde geplande publicatie worden in de oplevering apart benoemd.
Actieve registers 899, prijsbronnen, modelregels, main, productie en Cloudflare
ongewijzigd. Geen handmatige deployment of nieuwe dienst. Ontwerp, grenzen,
bronbesluit en rollback: [Parijs en Oslo](PARIS_OSLO_EVIDENCE_BLOCK_2026-11-28.md).

## 2026-11-28 — Parijse testpublicatie en browseracceptatie

Uitgangspunt aac779e. De bestaande Render-build kan 54 gecontroleerd herstelde
Parijse reeksen uit de centrale historie projecteren. Aanwezige ruwe koersdagen
zijn vergeleken met bewaard bronbewijs. De replay van 36.479 werkelijke
observaties deed nul koersbronverzoeken. Een ontbrekende rij, verkeerde valuta,
gewijzigde bronhash of prijs-/volumeconflict laat de eerdere publicatiemap intact.

Oslo en Milaan gebruiken hun centrale voorvertoningsstatus voor navigatie.
Chromium controleerde de vijf actieve beurslijsten, beide voorvertoningen zonder
koersaanvragen, de herstelde AG3I-grafiek en drie Parijse nulvolumegevallen.
De grafiek houdt de gekozen periode aan en ondersteunt toetsenbordnavigatie.
De 899 actieve registeridentiteiten, bestaande koersbestanden en bevroren
voorspellingen zijn behouden.

Dagrun 46051751395 archiveerde alle vijf sessies van 27 november. De Render-job
miste de Render-sleutel. De bestaande publicatieautomatisering bevestigde
vervolgens dat de geteste SHA 3bf81b7 achterliep op de werkbranch. Render
diende bij controle nog b3e2cb2 uit. Geen handmatige dagrun of deployment.
Zie [testpublicatie en browseracceptatie](TEST_HISTORY_BROWSER_BLOCK_2026-11-28.md).

## 2026-11-29 — testpublicatie los van de eerdere dagcommit

Basis 2357741. Eén gedeelde controle valideert alle contractmarkten, de nieuwste
afgesloten sessies volgens hun eigen kalender, identiteiten, tellingen,
dagpointer versus archief en de opgeslagen prijzen voor alle verhandelde rijen.
Zij legt commit en bronhashes vast. Beide bestaande workflows gebruiken dit
bewijs. Een latere softwarecommit kan na de volledige regressie zelfstandig
publicatiebewijs krijgen. De Render-build controleert dezelfde voorwaarden
vóór en na de historische projectie.

De bestaande publicatietaak gebruikt voortaan het bewijs van de actuele
geslaagde regressie en volgt één gecontroleerde Render-deployment. Bij een
ontbrekende GitHub-sleutel geeft de dagworkflow haar gecontroleerde versie
expliciet over aan deze taak. De bestaande planning blijft dinsdag t/m zaterdag
om 07.30 uur Nederlandse tijd. Er is geen sleutel uit de koppeling gehaald.
De Render-dashboardroute vroeg om aanmelding; de bestaande koppeling kan de
publicatie uitvoeren. Automatische Render-deploys blijven uit.

De echte 899-bedrijvenreplay en negatieve controles zijn uitgevoerd. De zes
onbevestigde dagkoersen blijven expliciet onbevestigd. De volledige regressie,
uiteindelijke GitHub-CI en live acceptatie worden in de oplevering afzonderlijk
vastgesteld. Zie [testpublicatie](TEST_PUBLICATION_2026-11-29.md).

## Milaan/Oslo verbindingsblok — 2026-11-29

Approved branch remains `consolidation-20261116`. Baseline d727df1 was verified
live on the existing test service. Main, production and Cloudflare are excluded.

Implemented complete 27-Nov source review for 604 candidate companies. Oslo:
233 actual traded sessions and 11 corroborated no-trade sessions, no unresolved
source comparisons. Milan: 313 accepted traded sessions, 45 confirmed no-trade,
two explicitly withheld comparisons (UCG volume and SOM dark/book low).
Preserved official reference-close differences without replacement by last trade.
The shared CSV auditor now supports Oslo, without Milan closing/VWAP rules.
Selected Oslo source routing replaces obsolete 294-symbol technical evidence.

Audited existing retained history read-only: Oslo 238/244 identities and 690893
complete observed days, Milan 356/360 and 1080014 days. Ten identities remain
unmapped. No claim of first-listing completeness or new bulk public import.
Source evidence, hashes, per-company coverage and replay outputs are retained
in `research/connection/2026-11-29`. Reusable fetch/review/audit commands and
network-free 604-company source→collector→archive→chart acceptance are included.

Catalog previews now show a searchable three-column company register. Operational
status reports show new source comparisons and retained coverage. The MARKET_DATA
phase skips scheduled prediction processing while daily prices/archive/test
publication continue. Frozen predictions and all five 899-company operational
contracts remain unchanged.

Local validation passed: npm test, history:test including posthistory:test,
codebase audit (zero errors, one source-diversity legacy-evidence warning for
Oslo), all research test programs, Paris selection check (664 included).
New acceptance covers source integrity rejection, exact currencies, malformed
quote times, immutable/idempotent archives, one-point charts and all three Oslo
trade-file segments. Updated renderer tests verify three preview columns.
CI and deployment of this block must be recorded from their actual results.

Remaining admission: scope of free publication for historical AJAX/retained
provider data, first-listing dates and uncovered history, Milan's two remaining
session differences. MiFID delayed trade files have their own conditional free
reuse rules and must not be conflated with historical AJAX terms. See
`docs/MILAN_OSLO_CONNECTION_2026-11-29.md` for primary sources and exact results.
Rollback software to d727df1 does not alter append-only price archives.

## Huidige noteringshistorie van tien ontbrekende koppelingen — 2026-11-29

Baseline 188772b was verified live on test deployment dep-dc5rliei0phs73esj61g,
with successful regression 46229974427. The automatic task's latest recorded
result only rechecked that version and made no new code changes. This interactive
block resumes its first missing-history work item on consolidation-20261116.

Recovered and replayed official current-identity history for all ten previously
unmapped candidates: 196 complete candles, nine fully covered current listing
windows. Orange Media has 19 candles, four independently corroborated recent
no-trade dates and twenty older unresolved sessions. No inference from zero volume
or missing candles alone. Full issuer lifetime is not certified.

Primary notices distinguish five new listings, two segment transfers, two
ISIN changes on split/consolidation and Cadeler's new parent. Sealed reviewed
boundaries protect against accepting 1649 returned source rows before the current
identity began. Source bytes, parsings and official primary notices are retained
in research/connection/2026-11-29/listing-history. No predecessor adjustment or
price concatenation is admitted. The shared candidate daily review rejects a
session before a reviewed identity start. Ten histories replay through the
central archive and chart projection in temporary storage, idempotently.

The status report separately exposes this additional research coverage. Existing
594 retained identity mappings remain an inventory of unchanged original storage;
the recovered ten are not silently counted as canonical public imports. Five
active markets/899 companies, frozen predictions, main, production and Cloudflare
remain unchanged. Remaining work: five predecessor chains, twenty OMG dates,
pre-2026 Milan/Oslo calendars, full lifetime coverage, historical publication
scope and two Milan execution comparisons. See LISTING_HISTORY_BOUNDARIES_2026-11-29.md.

Local npm test, history:test, all research tests and Paris selection check passed.
Code audit passed with zero errors and one existing Oslo source-diversity warning.
After adding optional raw quote retention, targeted provider/history and both
candidate source-chain regressions passed. CI and deployment must still be
verified for the resulting exact commit before calling this block published. Rollback of this software to 188772b does not
alter existing append-only operational histories.
