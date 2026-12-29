# Enket before the website

**Review of `a215f07` · 29 December 2026 · P0–P11e**

**Proceed with private P12a design and validation. Resolve four household decisions before building the production results page. Keep public release on hold.** The worker can reproduce the reviewed examples quickly, including on a phone. A page built directly around its current ranked list would hide most of the regional work. Some settings that can reverse an annual comparison exist only in the prototype.

This is a review. No offer, calculation, approval, release or roadmap commitment changed. Findings below distinguish observed behaviour, synthetic risks and work already planned. The dollar amounts are tests of Enket's examples, never forecasts for an address.

## Decisions in priority order

| When | Household risk | Recommendation |
| --- | --- | --- |
| First in P12a | The site assumes exports the home cannot make. | [Respect household limits](#1-respect-household-limits). Prove the zero-export reversal and reserve floor before presenting a winner. |
| First in P12a | A home outside Adelaide sees an empty list or loses a star despite having a useful comparison. | [Make every result discoverable](#2-make-every-result-discoverable). Separate available examples, eligible actions and ranked costs. |
| Before relying on switch suggestions | A household sees a possibly closed product or an option that conflicts with a refusal. | [Separate switching from inspecting](#3-separate-switching-from-inspecting). Resolve the Flow access conflict and test hard vetoes independently of filters. |
| Before presenting a preset or savings claim | An illustrative alternative looks like an instruction. A small gap looks conclusive. | [Explain the selected action and uncertainty](#4-explain-the-selected-action-and-uncertainty). Validate both $50 decisions independently. |
| Before P12b integration | A slow download prevents another attempt, or an imported profile drops a limit. | [Protect recovery and local data](#recovery-and-local-data). Test the real page, worker and file boundary. |
| Before external preview or beta | The sample has narrow coverage, time limits and no public reuse approval. | [Prove the next edition](#coverage-and-release-readiness). Make a real refresh repeatable, review rights and decide a coverage target. |

## What the earlier work established

| Work reviewed | What carries forward | Remaining boundary |
| --- | --- | --- |
| [Discovery](discovery/README.md), [supplementary search](coverage/README.md) and [interpretation](../src/interpret/README.md) | Archived captures, named unknowns, contradictory evidence and independently checked offer identities | A successful listing match cannot prove a household can sign up. A missing title cannot prove withdrawal. |
| [Eligibility](eligibility.md), [energy bounds](../src/opportunities/README.md), dispatch, billing and [report replay](../src/report/README.md) | Distinct checks on site constraints, energy conservation, prices, terminal charge and comparable scenarios | Old meter flows cannot uniquely recover demand and solar. A valid saved file cannot approve rates or grant permission. |
| [P8 design](../test/plan-comparison.md) and [P9 household engine](p9-acceptance.md) | Three-answer entry, exact references, seasonal trade-offs, reversals and reasons for held amounts | UI behaviour, household inputs and catalogue populations still differ. The prototype cannot be the production pricing source. |
| [P10 review](p10.md) and [P11a–b refresh](p11b.md) | Scope-bound evidence, expiry, failure recovery, retained history and versioned regional inputs | Approval is specific to a field. Wording groups can organise reading but cannot carry a price or consent. |
| [P11c–e](p11e.md#acceptance-review) | Local national exercise, signed release rehearsal and measured worker performance | Public reuse, actual hosted delivery, representative reach and household comprehension remain unproved. |

## 1. Respect household limits

**Observed choice reversal.** In the [prototype](../design/guide.js), use the Adelaide example, 10 kW solar, 32 kWh usable, Balanced, the default 2 kWh reserve and the general-use versions. Change only the export limit. The two annual examples move as follows.

| Export limit | SolarMax | ZEROHERO | Lower illustrative cost of this pair |
| --- | ---: | ---: | --- |
| 10 kW | $174.59 | $455.88 | SolarMax by $281.29 |
| 5 kW | $187.51 | $469.53 | SolarMax by $282.02 |
| 0 kW | $696.39 | $617.96 | ZEROHERO by $78.43 |

The [shared request](../src/home/day.ts) fixes the export limit at 10 kW and imports at 6 kW. Passing `home.exportLimitKW: 0` fails strict validation. Declining stored sales still leaves 39.04 kWh/day of summer direct exports on SolarMax and a $327.91 annual example. Those are different choices. As a cross-check, removing the joined example's $521.80 and $162.07 of annual export credits from the respective benefits reproduces the two zero-export totals. This check holds purchases and rewards fixed. Eligibility and any export requirements still need confirmation.

Other material gaps include the [prototype's](../design/README.md#explaining-the-battery-assumptions) independent free-charging switch, protected reserve, evening consumption, heating, seasonal solar and sale shares. Disabling free battery charging alone gives SolarMax $262.77 in the prototype. Declining all grid charging gives $410.45. The latter veto removes both paid and free refills. The worker also assumes a 2 kWh reserve capped at usable capacity. A 10 kWh reserve changes the prototype SolarMax example to $240.02. The user should never need to re-enter a smaller battery size to express a reserve.

**Acceptance.** Keep the three-answer start. Treat absent settings as visible examples, explicit zero as meaningful where valid and unknown site permissions as unresolved. Apply limits consistently to direct solar, stored sales, the energy retained for home use, charging, dated diversions, strategy examples, annual rankings and crossover curves. Account for otherwise curtailed solar before valuing displaced exports. Test zero, near a binding limit, full reserve, free-only refusal and grid refusal separately. Preserve the old defaults and compare the affected results to independent worked days. Adding a field to the request alone will not constrain these paths.

## 2. Make every result discoverable

**Observed contract boundary.** At 2026-12-29 04:00 UTC the joined edition returned active versions on 17 routes. On **16 of 17**, every route outside Adelaide, `comparison.displayKeys` and the automatic suggestion list were empty on the first visit with both systems. Perth still returned A1 and Midday Saver. At 2250 Ausgrid still returned two timers. [Dated](../src/home/dated-region.ts) and [strategy](../src/home/strategy-region.ts) comparisons deliberately pass an empty recurring pool to [selection](../src/home/selection.ts). This protects rankings. It leaves a gap for a common results page.

- I starred every active key outside the recurring filter pool and enabled shortlist mode. [Retention](../src/home/filters.ts) marked all **94 postcode-specific entries** unavailable while they remained in `versions`. These represent **92 of 109 distinct revisions**. Ausgrid contributes two extra postcode keys. At 6000 a pinned A1 row correctly reports a held annual reference with reason `strategy-example`, while its star says unavailable. That status currently means absent from recurring selection. It cannot explain withdrawal on its own.
- In Adelaide, 73 of 90 versions lack both a general name field (`name` or `displayName`) in facts and an entry in `explanations.byKey`. Some have specific product codes or useful family names. The endpoint and revision ID alone make poor household labels. [Lookup](../src/home/selection.ts) currently takes exact IDs. The prototype also supports name search.
- At 2250 on Ausgrid the file returns four source ages for two local versions, because 2000 shares the file. Use the source for the matching key. Counting all file observations overstates local choices.

**Acceptance.** Give the frontend a reviewed label, local scope, result kind, action, conditions, holds, comparability and saved status for every inspectable key. Supply a separate order for examples without annual bills. Preserve the smaller ranking pool and explicit exclusions. Distinguish active but unranked, filtered, expired, missing revision, missing area coverage and unloaded file. Test a Perth star, a 2250 network change, a Broome rejection, an SA dated timer and an actual removal. Keep exact pins independent of name search and show a held comparison without fabricating savings.

## 3. Separate switching from inspecting

### Happy Hour enrolment

**Current evidence conflict.** The joined 5000 first visit suggests the time-of-use Happy Hour Battery + Solar version. The recurring [access data](../src/home/pilot-access.ts) require solar, a battery and a smart meter on this pair. Neither carries an existing-customer requirement. [Related sale-only revisions](sapn/study.md#flow-sale-reviews) have their own closure checks.

I rechecked the [Flow Power SA index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) and the AER Flow Power listing and two v3 details on 29 December. The index identifies the Battery + Solar product as closed to new customers. Its linked [single-rate sheet](https://flowpower.com.au/residential/wp-content/uploads/FP11157610MRE1-Happy-Hour-Battery-_-Solar-Publicly-Available-SA-Power-Networks-Single-Rate-SR-RTOU.pdf) and [time-of-use sheet](https://flowpower.com.au/residential/wp-content/uploads/FP11157612MRE1-Happy-Hour-Battery-_-Solar-Publicly-Available-SA-Power-Networks-Time-of-Use-RTOU.pdf) identify **MRE1** on the documents. The following **MRE2** residential market revisions remained listed on SA Power Networks. Both detail digests matched the private archive. Their listed interval is 25 November 2026 00:00 UTC to 31 July 2027 00:00 UTC, end exclusive.

| AER revision | Last update UTC | Import model |
| --- | --- | --- |
| [FP11199047MRE2@EME](https://cdr.energymadeeasy.gov.au/flow-power/cds-au/v1/energy/plans/FP11199047MRE2%40EME) | 25 Nov 2026 01:00:32.378 | Single rate |
| [FP11199048MRE2@EME](https://cdr.energymadeeasy.gov.au/flow-power/cds-au/v1/energy/plans/FP11199048MRE2%40EME) | 25 Nov 2026 01:00:32.614 | Time of use |

**Recommendation.** Flag enrolment as disputed and withhold an invitation to switch until exact MRE2 access is confirmed. Retain current-plan lookup, conditional sale examples and the hold on adjusted purchases. Neither a matching title nor a current list entry settles enrolment. Do not transfer the MRE1 decision or a Plus or EV review automatically. Add a reviewed access state and test both an existing customer inspecting a pin and a new customer considering a switch.

### VPP refusal

**Synthetic regression risk.** No assumed-required recurring VPP version was present in the reviewed joined sample. In the [reduced Free 4 set](../test/fixtures/pilot.ts) I selected entries 0 and 2 and set only the latter's `electricityContract.variation` to “You must join our virtual power plant.” I used [createCatalogue](../test/fixtures/catalogue.ts) without a correction. With battery only, `vpp: 'decline'` and `noVppOnly: true`, the result classified it as assumed-required, cleared the filter and still suggested 704475 with an indicative annual amount. [The filter](../src/home/filters.ts) is intentionally hidden without both systems. [Subscription conflicts](../src/home/subscription.ts) already model refusals separately. The synthetic condition makes no claim about OVO.

A second synthetic probe added an explicit membership requirement to the [standard ZEROHERO fixture](../test/fixtures/offers/zerohero.ts). [The manual exception](../src/interpret/vpp.ts) still won without a contradiction flag. [GloBird's current guidance](https://www.globirdenergy.com.au/join-vpp/) supports the existing standard-plan decision. Preserve that exception for ordinary VPP mentions. Escalate a materially contradictory clause for scope review. A changed capture still needs a reviewed release before it reaches households.

**Acceptance.** Keep filters, willingness, contractual requirements and permission separate. For any ownership combination, declining a required action must prevent its automatic recommendation and switching verdict. Keep inspection, independent components and the reason available. Test both a compulsory synthetic case and optional self-scheduled ZEROHERO. Never infer consent from a preset.

## 4. Explain the selected action and uncertainty

**A better first close comparison.** The [historical $1.89 pair](../test/plan-comparison.md#p9-household-api-mapping) uses a supplementary AGL quote absent from the joined release. Keep it for regression. For a verified-file example use 5000 with both systems at the defaults, pin `GLO1127666MRE2@EME`, star `ORI1214874MRE1@EME` and enable shortlist only.

| Choice | Outcome for this pair |
| --- | --- |
| Balanced | Origin Battery Earner $452.09 versus ZEROHERO $455.88 per year. Origin leads by $3.79. |
| Summer on Balanced | Origin gives a net credit of about $0.99/day versus $0.36/day net cost for ZEROHERO. |
| Winter on Balanced | ZEROHERO costs $2.13/day versus $3.45/day for Origin. |
| Set and forget | ZEROHERO leads by $247.51/year. |
| Maximise earnings | Origin leads by $265.24/year. |

This is a deliberately selected pair. SolarMax leads the broader default comparison. Show how scheduling effort, reward access and export permission could change the pair's result. A seasonal advantage assumes different plans in different seasons. Do not promise a household can switch twice without cost or restriction.

**Two independent tests remain.** [Ordering](../src/home/ordering.ts) reports the best-to-runner-up gap. [Reference](../src/home/reference.ts) reports signed savings against the exact pin. These answer different questions. Apply the configurable close rule to the intended pair before rounding, including both signs, ties, just below $50, exactly $50 and just above. Separately compare simple estimates with matched detailed calculations, check the ±$50 error target and investigate every changed choice. The [trace engine](../src/comparison/README.md) can help only where tariff coverage, load, clocks, losses, initial and final charge, discounts and eligibility agree. Retain independent worked expectations where detailed settlement is unsupported.

**Regional alternatives.** On all 12 strategy routes the example day was identical for Balanced and Set and forget with both systems. [The fixed-load calculation](../src/home/strategy-day.ts) tests alternatives. At 6000, Midday Saver still shows $4.44 for a paid grid refill under Set and forget and $4.12 for moving appliances versus $6.90 unchanged. An explicit grid refusal removes the refill. Show alternatives as what-if cases or mark the actions selected by the preset. Explain inactive controls. Never promote the paid alternative as the household's selected free-only routine.

**Timeline.** Supply local start and end, date or season, applicable clock, import and export rates, allowance owner and reset, excess, access, evidence status and an explanation of unknowns in the worker. Include cross-midnight bands and partial-day gaps. The [guide](../src/home/README.md#explaining-the-comparison) already distinguishes highlights from a cost explanation. A browser should not infer hours from the family name, fill gaps with zero or add mutually exclusive sale and refill amounts.

## Recovery and local data

| Finding | Action and proof |
| --- | --- |
| A stalled request can monopolise refresh. [The static session](../src/home/snapshot.ts) sets a single pending flag until the download settles. I suspended a reader after loading SA, started a move to Sydney and requested Perth. The second call rejected with `Refresh in progress`. There is no application deadline or cancellation path. | Bound both fetch and body read. Supersede obsolete requests, preserve the last compatible pair and reject late replies after a move. Test a stuck pointer, a stuck file, recovery and rapid A → B → C changes. A UI-only timeout could leave the worker locked. |
| A gap can appear fresh to a device clock earlier than the build. A 25 December query against the 29 December build returned top-level `stale: false`. Loaded results have more information, including [per-source ages](../src/freshness.ts) and `beforeObservation`. Gaps lack those checks. | Distinguish a future build from fresh data at the envelope. Test before, exactly at and after observation and deadline. Re-evaluate on edit, return to the page and known expiry. Keep dated illustrations visibly separate from a current right. |
| The [private profile](../src/profile.ts) has watt and Wh limits, power, reserve, efficiencies, permissions and priorities. [The example](../examples/home.json) has a 5 kW export limit and a 5 kW battery charge limit. The household request uses kW and kWh and cannot represent all those fields. | Define a separate versioned household state format or an explicit mapping with unsupported fields disclosed. Test zero versus unknown, both unit conversions, disabled hardware, changed network, stale pins and untrusted files. Keep saved studies inspectable. Recalculate with trusted offers before relying on any imported result. |
| The [transport](../src/home/snapshot.ts) requests opaque objects without a referrer or credentials. The host can infer the network and sometimes a very small coverage area. Closing the worker loses its in-memory pair. | Retain the local-only design. Test production requests, redirects, failures, analytics absence and error paths from the first visit through offline edits and file imports. Keep the postcode, bills, inputs and results off the wire. State the limits of offline use and unseen withdrawals. |

The production worker still needs a small application protocol. Give each request an identity and distinguish invalid input, unsupported area, confirmation needed, file not loaded, failed update with an older result and incompatible release. Keep error messages free of household input. The [test worker](../test/region-worker.mjs) deliberately collapses exceptions to a failure flag. It is a poor production entry point.

## Coverage and release readiness

**Partial national evidence.** The [regional measures](p11c.md#regional-measures) cover 13 of 2,221 feed postcodes (0.59%) and three supplementary localities. They cover 104 of 10,845 in-date feed listings (0.96%) and five manual tariffs. These ratios measure reviewed examples. They give no household population coverage. Of 109 reviewed revisions, 107 support an example, ten have both seasonal nets and four have yearly estimates for both systems. All those costs are in Adelaide.

**First visit at 5000, joined edition.** Use these counts as the starting point for migration. The [prototype and corrected pilot](../test/plan-comparison.md#four-household-acceptance-cases) deliberately differ. A valid annual estimate may be outside the inspected group.

| Home | Suggested | Visible annual comparisons | Annual estimates across all 90 rows | Free 4 annual choice |
| --- | ---: | ---: | ---: | --- |
| Solar and battery | 8 | 4 | 4 | Held |
| Battery only | 5 | 4 | 5 | 704475 |
| Solar only | 5 | 3 | 3 | Held |
| Neither | 4 | 4 | 5 | 704473 |

**Deadlines if this edition stays unchanged.** At 5 January 2027 00:00 UTC the build is stale. At that instant the individual captures have yet to reach seven days. At 1 February 00:00 UTC all 14 strategy revisions across 12 networks lose their example day. At 1 July 00:00 UTC none of the 28 previously conditional standing windows counted across supported routes remain current in `regulation`. This last count includes separate postcode keys and covers that field only. These are offline clock probes. They say nothing about actual market withdrawals or future entitlements.

**Before distribution**

1. Keep every [rights hold](p11d.md#source-and-rights-review). The local pointer was null. Require exact clearance, attribution and an owner decision for every activation and rollback. Use synthetic data for any external demonstration without clearance. A passing local build supplies no permission.
2. Exercise a fresh, changed edition through collection, reviewed scope and candidate creation. The [CLI](../src/ingest/publish.ts) currently builds pinned examples. The [SA join](discovery/nationwide.mjs) is tied to historical snapshots and the [study driver](sapn/study.mjs) imports fixture selections. Refreshing the collector alone cannot publish a new edition. Give real release selections their own reviewed input outside test fixtures. Keep the historical join and its independent checks fixed.
3. Compare each proposal with the last activated edition across keys, dates, network choices, eligibility, held amounts and all four household results. Queue changes refer to the previous collection. [Another subset refresh](../src/ingest/snapshot.ts) can clear the last pass's withdrawal notices. Save each queue privately and test a withdrawal followed by a retry on a different endpoint.
4. Keep the [monthly review and earlier deadline checks](p11e.md#workload-and-cadence). Automate completeness, change and expiry reports first. Recheck a price reset and log human effort before scheduling. The 90 unchanged SA records over three days and a separate 346-job advisory queue are different populations. Neither predicts national operator time.
5. Before national beta, agree on minimum useful coverage per network, what to do with gaps and how to measure it from the catalogue. Validate actual hosting, cache ordering, old client compatibility, rollback, lower-powered devices and other browsers. Keep unsupported service areas distinct from a verified lack of alternatives.

## What to remove, simplify or keep

| Recommendation | Why and when |
| --- | --- |
| **Exclude from the initial website bundle** | Use [the static session](../src/home/snapshot.ts) in a production worker. Keep the broad [engine](../src/engine.ts), frozen pilot tables, prototype, test messaging and private review tools outside the first load. With current esbuild settings the snapshot entry pulls 40 source modules and measures 125,186 bytes gzip. The full engine pulls 65 and measures 147,765 bytes gzip. These are separate entry builds. Load advanced analysis only if requested. |
| **Remove misleading UI options as each screen is designed** | Hide or explain a preset that changes nothing, unavailable annual sorting and empty yearly charts. Keep useful conditional examples, controls that can restore them, exact references and hold reasons. Avoid a single universal ranking, a compulsory bill upload or a second list of hard-coded retailer exceptions. |
| **Retire after migration** | [Prototype arithmetic](../design/guide.js), [curation](../design/curation.js), embedded data and the 1,538-line [page check](../test/plan-comparison.mjs) are a second implementation. Freeze feature growth there. Port each [journey](../test/plan-comparison.md), including the winter reversal, stars, filters, manual rate differences and correction experiment. Delete duplicate logic only with replacement coverage or an agreed difference. |
| **Simplify as touched** | Split the 999-line [terms file](../src/home/terms.ts) by shared identity, recurring, dated and subscription schemas when adding timeline data. Keep wire compatibility and avoid duplicated facts. Group the 1,264-line [daily integration suite](../test/integration/home/daily.test.ts) by failure cause. Separate browser journeys so a first failure cannot hide the rest. File length alone warrants no rewrite. |
| **Retain independently** | Keep [chronological dispatch](../src/dispatch/README.md), [billing](../src/billing/README.md), [opportunity limits](../src/opportunities/README.md), [private v1 replay](../src/report/README.md), source and worker validation, exact arithmetic, timezone tests and historical audit populations. They answer different questions. Keep the independent expectations outside production calculations. |
| **Defer** | Further retailer-specific settlement, wholesale simulation, subscription pricing, weather detail, an AI bridge, scheduled publishing and speculative transport optimisation. [Fold measurements](p11e.md#physical-phone) give little reason to sacrifice checks or explanations for speed. The first shortlist in 15 seconds still needs human observation. |

## Verification and limits

Reviewed architecture, delivery criteria, production entry points, representative calculation, ingestion, review, publication and file paths, and migration evidence. Re-ran the following at `a215f07` under Node 26.15.1. This risk-based review did not independently recertify every tariff or inspect every line.

- [Portable checks](../TESTING.md#running-the-checks), coverage and readability passed. 1,405 tests, 98.91% production lines and 97.04% branches. Seed 47 passed 1,047 cases in each of eight host zones. No advisory readability warnings. Add process-level tests for the [ingestion CLI](../src/ingest/cli.ts), which had zero measured Node-suite lines despite its underlying modules being covered. Exercise isolated roots, invalid arguments, error exit status and private output. The publisher currently uses a separate fixed workspace path.
- Chromium parity, both national runs, desktop and emulated phone prototype journeys and the hypothetical correction passed. All 119 historical inner comparisons matched. The [checksum script](../test/region-results.mjs) prints a digest. Add a reviewed comparison step for behaviour-preserving changes and a readable diff for intentional changes. Preserve the independent examples.
- All eight worked example programs and CSV export ran. The CSV had 27 data rows. The original seven-offer, discovery, supplementary register, national and SA matrix comparisons matched. Interpretation, eligibility, readiness, regional, managed, study, historical, workload and national replays passed. All four candidate builds repeated and validated. The local collector verified 358 details. No approvals, publication, scheduling or live full-directory refresh.
- Additional local probes used the joined edition at 29 December 04:00 UTC and the dates above. Across four ownership patterns, three strategies, ten size combinations and two joint veto states, 240 requests produced 1,038 indicative annual row results including repeats. No negative energy fields, nonzero prohibited recurring refills or stored sales, capacity overruns or inconsistent seasonal-to-annual sums were found in those checks. Bounds used 10⁻¹⁰ kWh for displayed energy and 2 × 10⁻¹⁰ AUD for annual reconstruction from rounded daily strings. This checks consistency only. It cannot establish the ±$50 target.
- The targeted external check covered Flow Power's SA index, linked sheets, a complete 444-entry Flow listing and the two exact details. The standard ZEROHERO guidance was rechecked separately. Keep raw responses and diagnostics private. No other live tariff or reuse-rights determination. Physical phone evidence is from P11e. No new hardware run, production website, hosted-cache test, independent security assessment or usability study in this review.

**Repeat the probes.** After [private staging](p11d.md#build-and-validate) use [nationalObjects(true)](../test/static-national.mjs) with the [static session](../src/home/snapshot.ts) and an in-memory reader. Visit each advertised postcode and exact network, confirming the town condition only for the test location. Compare all four ownership patterns before adding stars or pins. For the Adelaide stress check, cross the three strategies and both default and joint-decline choices for grid charging, stored sales, VPP and retailer control with the following (solar kW, usable kWh, inverter kW) inputs. Rows for absent equipment exercise ignored sizes, so these are not 240 distinct households.

```text
(10,32,10)  (10,2,10)  (10,2.95,10)  (5,5,5)  (4,32,10)
(4.4,32,10) (10,13,2)  (10,32,1)     (0.01,0.01,0.01)  (100,100,100)
```

**Recommended next milestone.** First make the zero-export reversal, VPP refusal, disputed enrolment and active-but-unranked star reproducible as focused tests. Then deliver the P12a timeline and two independent $50 checks. Confirm the intended household behaviour before committing to the production controls. Keep the [P12b and P12c boundaries](../ROADMAP.md#p12-build-the-website).
