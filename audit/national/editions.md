# P11h · Repeatable catalogue updates

**Historical identifiers.** The [development format](../../ARCHITECTURE.md#scheduled-regional-terms-and-household-rates) has changed. Use the [current reset identifiers](../../review/editions.md#national-edition-pass) for reproduction. The [private inventory check](editions.mjs) also verifies the original snapshot hashes by substituting the historical headers on a separate copy in memory. This grants no approval.

## Baseline and price reset

At `31e724b` the [national builder](../../src/national/build.ts) reopened single mixed editions. The [historical commands](../../src/ingest/publish.ts) required four regional-5 pins. A concurrent request failed immediately and an unanswered body could keep the session busy indefinitely. The four [P11g journeys](validation.md#acceptance-review) and historical consumer and operator checks passed again (128 tests). All [distribution holds](../regional/publication.md#source-and-rights-review) remain.

The [portable reset](../../examples/reset.ts) contains invented terms and independently fixed projection digests. Review the schedules against the following arithmetic in Australian dollars including tax. This isolates a price change from a withdrawal. It establishes no real access, annual estimate or coverage.

- Every home has the same illustrative residual purchases. At 2, 8 and 4 kWh in the three bands, flat costs 1 + 14 × 0.30 = 5.20. Timed costs 1 + 2 × 0.10 + 8 × 0.50 + 4 × 0.30 = 6.40. The 4 January reset adds 60¢. Flat wins both times.
- Move 6 kWh out of the evening. Timed falls to 4.00 before the reset. The 30¢ rise on eight units adds 2.40, reversing that choice. Flat stays at 5.20. The third schedule charges more than flat in both daytime bands and leaves the selection.
- The reviewed 29 December and 4 January snapshots hash respectively to `24eddffd4995bf21c94dfabfbdcfc6a27f45db9028391e4625176996bf4a7856` and `247a322f4d7e05bb4132a02ca182e75dfc52e3348122b4fc0f0f7ff20584a6a1`. [Edition tests](../../src/ingest/edition.test.ts) rebuild in independent stores, reopening all files. A flat re-observation keeps its key. A replacement has a new key. Both old notices must survive subsequent partial retries. No missing detail can create a withdrawal. Keep the last verified edition while a partial change is held.

## Operator rehearsal

[Isolated commands](../../src/ingest/update.test.ts) exercised the [manual pass](../../review/editions.md#national-edition-pass) with temporary Ed25519 keys and dummy evidence only. A rehearsal baseline produced a private diff. The active baseline produced the same decisions. A separately signed but incomplete selection and a failed collection flag both held the pointer. A signed rollback that would resurrect the withdrawal failed. After a third edition changed the deadline, damage to that edition still allowed rollback to the second with its original dates at sequence four. Old signatures failed.

At the monthly fallback on 29 January the rebuilt 4 January edition still missed its 11 January deadline. On the separate failed-update path the 29 December observation remained 31 days old. The conditional day disappeared at review expiry on 1 February. The [collector tests](../../test/integration/ingest/snapshot.test.ts) cover actual failure and last-success retention separately. Human review still connects collected evidence to a new projection.

The reset presented three decisions for review, one unchanged observation refresh, one revised tariff and one withdrawal. The owner estimates about a minute for an LLM-assisted arithmetic check. No human elapsed time for evidence review, permissions or signing was observed. Keep that measurement open and separate from software timings. No cadence decision follows.

## Recovery and household outcomes

The [Chromium and Node rehearsal](../../test/worker/reset.mjs) loaded the exact staged bytes. Interrupt the second download after its index arrives. At the seven-day boundary the first edition still supports a local grid veto and reports 604,800,000 ms. Retry successfully and the previous pin is replaced, the retired star withdrawn. The daily shift now favours flat in all four homes. The [session tests](../../src/static.test.ts) also bound stalled bodies, reject oversize or malformed bytes, supersede ignored cancellations, withhold a future build and expire old reviews. [Limits and caller responsibilities](../../src/national/README.md#what-happens-if-an-update-stalls) include a separate source clock.

| First visit | What else changes on Timed, before → after |
| --- | --- |
| Neither system | Moving appliances costs $4.00 → $6.40. No storage example. |
| Solar only | Same residual purchase comparison. Generation alone cannot store the surplus. |
| Battery only | Moving 6 kWh through storage delivers 5.415 kWh. Day purchases after grid refill rise from $4.2925 to $6.6925. |
| Solar and battery | Same grid option. With six otherwise curtailed solar kWh the purchases are $3.6925 → $4.2925. No forgone credit assumed in this illustration. |

For the battery cases, subtract 5.415 × 50¢ from the unchanged day. For a grid refill add 6 × the applicable midday price. These mutually exclusive examples assume sufficient power and room. Meter, access, actual surplus and household settings could change the choice. No annual ranking or permission.

## Regional measures

The [private replay](editions.mjs) uses the [same reviewed facts](reviewed.mjs) and independent [P11g targets](validation.md#reserved-answers). Two private builds at 06:00 and 06:05 UTC on 29 December 2026 exercise an expansion from ten revisions to twelve. Both reproduce independently. The second adds only the two disputed SA sale examples, leaving the candidate networks unchanged. Both editions use the existing observations. No new live collection or price change is implied here. The separate synthetic reset exercises price changes and withdrawal.

**How to read the counts** · Mapped is the number of postcodes whose complete candidate set was checked and included, over distinct in-date postcode mentions after exclusions. A mapped neighbour can lack a file. Collected is in-date residential electricity listings over all such listings returned. Reviewed is exact revisions admitted to this regional-6 exercise over in-date listings. Last three columns are each over reviewed revisions for the 10 kW and 32 kWh first visit. A dash means no reviewed denominator. A conditional decision can be a same-price timing check, an isolated component or a sale to inspect. It does not imply switching. Both seasons require two net costs. Year requires an indicative annual cost.

| Network | Mapped | Collected | Reviewed | Action | Both seasons | Year |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| ACT · Evoenergy | 0/26 | 575/689 | 0/575 | — | — | — |
| NSW · Ausgrid | 1/228 | 1549/1670 | 0/1549 | — | — | — |
| NSW · Endeavour | 1/155 | 1432/1584 | 1/1432 | 1/1 | 0/1 | 0/1 |
| NSW · Essential Energy | 0/300 | 1383/1539 | 0/1383 | — | — | — |
| NSW · Essential Energy Standard | 0/300 | 1583/1739 | 0/1583 | — | — | — |
| NSW · Essential Energy Far West | 0/300 | 1375/1531 | 0/1375 | — | — | — |
| QLD · Energex | 1/201 | 1423/1652 | 1/1423 | 1/1 | 0/1 | 0/1 |
| QLD · Ergon | 0/242 | 74/74 | 0/74 | — | — | — |
| SA · SA Power Networks | 1/333 | 624/681 | 2/624 | 2/2 | 0/2 | 0/2 |
| TAS · TasNetworks | 0/112 | 75/75 | 0/75 | — | — | — |
| VIC · AusNet Services (electricity) | 0/262 | 692/692 | 0/692 | — | — | — |
| VIC · Citipower | 3/47 | 694/694 | 0/694 | — | — | — |
| VIC · Jemena | 1/62 | 683/683 | 1/683 | 1/1 | 0/1 | 0/1 |
| VIC · Powercor | 1/314 | 691/691 | 1/691 | 1/1 | 0/1 | 0/1 |
| VIC · United Energy | 1/99 | 690/690 | 1/690 | 1/1 | 0/1 | 0/1 |
| Feed, unique | 6/2221 | 10845/11674 | 7/10845 | 7/7 | 0/7 | 0/7 |
| WA · Western Power | 1/1 | 2/3 | 2/2 | 2/2 | 0/2 | 0/2 |
| WA · Horizon Power | 1/1 | 1/2 | 1/1 | 1/1 | 0/1 | 0/1 |
| NT · Power and Water | 1/1 | 2/3 | 2/2 | 2/2 | 0/2 | 0/2 |

Feed labels overlap. Count a revision once by endpoint, ID and update in the unique total. Essential's three labels share listings. None establishes all postcode pairs. The 6 feed postcodes are 2113, 3008, 3011, 3104, 4005 and 5000. The [historical join](../regional/tariffs.md#regional-measures) has different membership. Its 109 reviews and four annual results cannot fill these gaps. WA and NT use one selected locality each per network and collected schedules over the [eight-decision manual frame](draw.md#separate-manual-frame). No state-wide denominator or address coverage estimate. No synthetic examples count.

### Sources and dates

Every row remains **held for distribution**. The [rights register](../regional/publication.md#source-and-rights-review) applies to the exact material, adapted files, locality evidence, attribution and retained copies. The two private indexes propose credits for Energy Made Easy, AER, Commonwealth and retailers, Victoria and Victorian Energy Compare, Synergy, WA Government, Horizon Power, NT order, Jacana Energy and Australia Post. These credits need verification. No fresh licence determination or publisher approval. Recheck before every edition.

- **Before 5 January 2027 UTC** review both private editions and the historical join. Repeat the [76-endpoint listing check](../discovery/current.mjs) and verify the five selected feed details, two disputed SA revisions, manual documents and every changed route. Include unmapped networks in the gap review. Reconfirm units for Endeavour, Jemena, Powercor and United Energy. Energex needs demand terms and clock confirmation. SA needs exact enrolment and adjusted imports. Two Aurora brand mismatches remain excluded. Check Essential labels independently. Hold unverified circuits and remote or embedded supplies.
- **Weekly in active use, earlier on change or expiry** check age and missed withdrawals. For the next monthly pass by 29 January recheck all outstanding sources even after successful weekly checks. Before **1 February 2027 UTC** renew or remove the reviewed examples. WA still lacks the four-band EV case and reliable closure evidence for the capacity example. Broome requires town confirmation. NT prepayment and remote supply remain unsupported. Recheck regulated successors before the local 1 July boundary. A new file date cannot renew evidence.

### Proposed minimum for owner agreement

Apply the following to **each** network separately before beta. These are proposals, with no approval inferred.

- Report every known candidate at every advertised postcode, including unserved neighbours. Require complete, current source checks and rights for every published route and output. Test all four homes on every supported route. For each network include at least two independently checked locations where available, including a shared or boundary case and regional supply where relevant. Identify remote gaps separately. Publish the denominator and any single-town restriction.
- On competitive supply require at least two independently reviewed, accessible alternatives from distinct retailers with comparable costs for each advertised battery household and a specific action it can compare. Require both seasonal comparisons where claiming seasonal value and two verified annual amounts before showing an annual winner. Exclude disputes and unavailable offers from the minimum.
- Where switching is limited, require at least one verified available tariff and a like-for-like comparison of two feasible routines or tariff options per supported battery household. Show the effect of losses and required access. Test a no-benefit case and a refusal. Do not use a shortage of alternatives to excuse missing evidence. Classify supply locally before applying this exception.

No network clears all proposed gates. Perth and Darwin demonstrate conditional alternatives. The selected towns, disputed access and partial hourly checks cannot establish national readiness.

## Acceptance review

At `3872f2a` plus the private replay extraction and report, the [P11h exit checks](../../ROADMAP.md#p11h-repeatable-catalogue-updates) pass locally. Both pairs of editions reproduce exactly. An identical refresh reports zero changed revisions. A same-instant conflict and malformed UTF-8 are rejected. All four homes recover a comparison with its age, then see the price reversal and exact notices. Per-network minimums await agreement. Release holds stand.

- Node 26.15.1 `check` and `test:coverage` passed 1,574 tests, 98.96% lines and 96.49% branches. Readability clean. Eight host zones with seed 47 passed 1,224 cases each. Chromium passed including rapid moves, stale edits and recovery. The command tests exercise diagnostics in a child process. Shared signing, object persistence and worker message handling are checked through their actual workflows. The session tests separately check cancellation, streams and clocks.
- An isolated locked install with only the required production sources bundled both national entries and ran the operator with two supplied JSON inputs. The diff hash was `7ab9e26f3d9dae27f375fe2cb9769a08083ab1e4cc950597cbc3e1cc25002d29`. The clean worker repeated the reset and portable journeys. Across eleven local temporary stores, staging and reopening both reset editions and computing the change report in process took a median 21 ms, range 16–72 ms. Machine work only, excluding startup, collection, signing and human review. The [review workload](#operator-rehearsal) remains separate. A timed human source review through a real reset remains outstanding.
- Ran [private replays](../../TESTING.md#private-replays), discovery and managed collection, both historical diffs, study populations, workload, current listing and strategy checks, joined staging and validation, repeated regional build hashes, regional benchmark, draw and all twelve reserved or manual and disputed examples. The 119-result [historical checksum](validation.md#acceptance-review) is unchanged. Chromium matched the private 17-route join and 82 independent import components or holds. The historical join still suggests the disputed revision. Both disputed revisions are inspection-only in the national worker.
- No live rights check, approval, scheduling, deployment, hosted or hardware performance run, website or prototype change. A real review must confirm current evidence, permissions and deadlines before activation. The local exercise does not establish annual accuracy, availability to an address or permission to distribute.
