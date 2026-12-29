# Regional comparison before the national worker

At `a215f07` on 29 December 2026 the regional worker loaded useful examples on 17 routes. Only Adelaide had a recurring shortlist. These are regression inputs for the historical worker and prototype. See [measured gaps](../national/draw.md#household-discrepancies-at-p11f), [national results](../national/validation.md#acceptance-review) and [annual checks](../national/annual.md) for the later implementation.

## Household gaps at the regional baseline

| Historical observation | Where to check the decision now |
| --- | --- |
| [A zero export limit reversed the choice](#1-respect-household-limits) | [Physical limits and consent](../../src/national/README.md#can-i-refill-or-export) |
| [Active plans appeared unavailable](#2-make-every-result-discoverable) | [Saved plans and coverage](../national/validation.md#acceptance-review) |
| [Enrolment was disputed or refused](#3-separate-switching-from-inspecting) | [Inspection and switching](../../src/national/README.md#can-i-inspect-this-option-or-switch) |
| [A small gap hid seasonal reversals](#4-explain-the-selected-action-and-uncertainty) | [Exact gaps and annual accuracy](../national/annual.md#financial-comparisons) |
| [A stalled request prevented recovery](#recovery-and-local-data) | [Worker recovery](../../TESTING.md#worker-recovery) and [remaining UI checks](../findings.md#remaining-work-for-p12b) |
| [Coverage was narrow and time-limited](#coverage-and-release-readiness) | [National update evidence](../national/editions.md#regional-measures) |

## 1. Respect household limits

**Observed choice reversal.** In the [prototype](../../design/guide.js), use the Adelaide example, 10 kW solar, 32 kWh usable, Balanced, the default 2 kWh reserve and the general-use versions. Change only the export limit. The two annual examples move as follows.

| Export limit | SolarMax | ZEROHERO | Lower illustrative cost of this pair |
| --- | ---: | ---: | --- |
| 10 kW | $174.59 | $455.88 | SolarMax by $281.29 |
| 5 kW | $187.51 | $469.53 | SolarMax by $282.02 |
| 0 kW | $696.39 | $617.96 | ZEROHERO by $78.43 |

The [shared request](../../src/home/day.ts) fixes the export limit at 10 kW and imports at 6 kW. Passing `home.exportLimitKW: 0` fails strict validation. Declining stored sales still leaves 39.04 kWh/day of summer direct exports on SolarMax and a $327.91 annual example. Those are different choices. As a cross-check, removing the joined example's $521.80 and $162.07 of annual export credits from the respective benefits reproduces the two zero-export totals. This check holds purchases and rewards fixed. Eligibility and any export requirements still need confirmation.

Other material gaps include the [prototype's](../../design/README.md#explaining-the-battery-assumptions) independent free-charging switch, protected reserve, evening consumption, heating, seasonal solar and sale shares. Disabling free battery charging alone gives SolarMax $262.77 in the prototype. Declining all grid charging gives $410.45. The latter veto removes both paid and free refills. The worker also assumes a 2 kWh reserve capped at usable capacity. A 10 kWh reserve changes the prototype SolarMax example to $240.02. The user should never need to re-enter a smaller battery size to express a reserve.

**Regression boundary.** Keep the three-answer start. Treat absent settings as visible examples, explicit zero as meaningful where valid and unknown site permissions as unresolved. Apply limits consistently to direct solar, stored sales, the energy retained for home use, charging, dated diversions, strategy examples, annual rankings and crossover curves. Account for otherwise curtailed solar before valuing displaced exports. Test zero, near a binding limit, full reserve, free-only refusal and grid refusal separately. Preserve the old defaults and compare the affected results to independent worked days. Adding a field to the request alone will not constrain these paths.

## 2. Make every result discoverable

**Observed contract boundary.** At 2026-12-29 04:00 UTC the joined edition returned active versions on 17 routes. On **16 of 17**, every route outside Adelaide, `comparison.displayKeys` and the automatic suggestion list were empty on the first visit with both systems. Perth still returned A1 and Midday Saver. At 2250 Ausgrid still returned two timers. [Dated](../../src/home/dated-region.ts) and [strategy](../../src/home/strategy-region.ts) comparisons deliberately pass an empty recurring pool to [selection](../../src/home/selection.ts). This protects rankings. It leaves a gap for a common results page.

- I starred every active key outside the recurring filter pool and enabled shortlist mode. [Retention](../../src/home/filters.ts) marked all **94 postcode-specific entries** unavailable while they remained in `versions`. These represent **92 of 109 distinct revisions**. Ausgrid contributes two extra postcode keys. At 6000 a pinned A1 row correctly reports a held annual reference with reason `strategy-example`, while its star says unavailable. That status currently means absent from recurring selection. It cannot explain withdrawal on its own.
- In Adelaide, 73 of 90 versions lack both a general name field (`name` or `displayName`) in facts and an entry in `explanations.byKey`. Some have specific product codes or useful family names. The endpoint and revision ID alone make poor household labels. [Lookup](../../src/home/selection.ts) currently takes exact IDs. The prototype also supports name search.
- At 2250 on Ausgrid the file returns four source ages for two local versions, because 2000 shares the file. Use the source for the matching key. Counting all file observations overstates local choices.

**Regression boundary.** Give the frontend a reviewed label, local scope, result kind, action, conditions, holds, comparability and saved status for every inspectable key. Supply a separate order for examples without annual bills. Preserve the smaller ranking pool and explicit exclusions. Distinguish active but unranked, filtered, expired, missing revision, missing area coverage and unloaded file. Test a Perth star, a 2250 network change, a Broome rejection, an SA dated timer and an actual removal. Keep exact pins independent of name search and show a held comparison without fabricating savings.

## 3. Separate switching from inspecting

### Happy Hour enrolment

**Evidence conflict at review.** The joined 5000 first visit suggests the time-of-use Happy Hour Battery + Solar version. The recurring [access data](../../src/home/pilot-access.ts) require solar, a battery and a smart meter on this pair. Neither carries an existing-customer requirement. [Related sale-only revisions](../sapn/sales.md#flow-sale-reviews) have their own closure checks.

I rechecked the [Flow Power SA index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) and the AER Flow Power listing and two v3 details on 29 December. The index identifies the Battery + Solar product as closed to new customers. Its linked [single-rate sheet](https://flowpower.com.au/residential/wp-content/uploads/FP11157610MRE1-Happy-Hour-Battery-_-Solar-Publicly-Available-SA-Power-Networks-Single-Rate-SR-RTOU.pdf) and [time-of-use sheet](https://flowpower.com.au/residential/wp-content/uploads/FP11157612MRE1-Happy-Hour-Battery-_-Solar-Publicly-Available-SA-Power-Networks-Time-of-Use-RTOU.pdf) identify **MRE1** on the documents. The following **MRE2** residential market revisions remained listed on SA Power Networks. Both detail digests matched the private archive. Their listed interval is 25 November 2026 00:00 UTC to 31 July 2027 00:00 UTC, end exclusive.

| AER revision | Last update UTC | Import model |
| --- | --- | --- |
| [FP11199047MRE2@EME](https://cdr.energymadeeasy.gov.au/flow-power/cds-au/v1/energy/plans/FP11199047MRE2%40EME) | 25 Nov 2026 01:00:32.378 | Single rate |
| [FP11199048MRE2@EME](https://cdr.energymadeeasy.gov.au/flow-power/cds-au/v1/energy/plans/FP11199048MRE2%40EME) | 25 Nov 2026 01:00:32.614 | Time of use |

**[National decision](../national/validation.md#real-alternatives).** Flag enrolment as disputed and withhold an invitation to switch until exact MRE2 access is confirmed. Retain current-plan lookup, conditional sale examples and the hold on adjusted purchases. Neither a matching title nor a current list entry settles enrolment. Do not transfer the MRE1 decision or a Plus or EV review automatically. Add a reviewed access state and test both an existing customer inspecting a pin and a new customer considering a switch.

### VPP refusal

**Synthetic regression risk.** No assumed-required recurring VPP version was present in the reviewed joined sample. In the [reduced Free 4 set](../../test/fixtures/pilot.ts) I selected entries 0 and 2 and set only the latter's `electricityContract.variation` to “You must join our virtual power plant.” I used [createCatalogue](../../test/fixtures/catalogue.ts) without a correction. With battery only, `vpp: 'decline'` and `noVppOnly: true`, the result classified it as assumed-required, cleared the filter and still suggested 704475 with an indicative annual amount. [The filter](../../src/home/filters.ts) is intentionally hidden without both systems. [Subscription conflicts](../../src/home/subscription.ts) already model refusals separately. The synthetic condition makes no claim about OVO.

A second synthetic probe added an explicit membership requirement to the [standard ZEROHERO fixture](../../test/fixtures/offers/zerohero.ts). [The manual exception](../../src/interpret/vpp.ts) still won without a contradiction flag. [GloBird's current guidance](https://www.globirdenergy.com.au/join-vpp/) supports the existing standard-plan decision. Preserve that exception for ordinary VPP mentions. Escalate a materially contradictory clause for scope review. A changed capture still needs a reviewed release before it reaches households.

**Regression boundary.** Keep filters, willingness, contractual requirements and permission separate. For any ownership combination, declining a required action must prevent its automatic recommendation and switching verdict. Keep inspection, independent components and the reason available. Test both a compulsory synthetic case and optional self-scheduled ZEROHERO. Never infer consent from a preset.

## 4. Explain the selected action and uncertainty

**A better first close comparison.** The [historical $1.89 pair](../../test/plan-comparison.md#p9-household-api-mapping) uses a supplementary AGL quote absent from the joined release. Keep it for regression. For a verified-file example use 5000 with both systems at the defaults, pin `GLO1127666MRE2@EME`, star `ORI1214874MRE1@EME` and enable shortlist only.

| Choice | Outcome for this pair |
| --- | --- |
| Balanced | Origin Battery Earner $452.09 versus ZEROHERO $455.88 per year. Origin leads by $3.79. |
| Summer on Balanced | Origin gives a net credit of about $0.99/day versus $0.36/day net cost for ZEROHERO. |
| Winter on Balanced | ZEROHERO costs $2.13/day versus $3.45/day for Origin. |
| Set and forget | ZEROHERO leads by $247.51/year. |
| Maximise earnings | Origin leads by $265.24/year. |

This is a deliberately selected pair. SolarMax leads the broader default comparison. Show how scheduling effort, reward access and export permission could change the pair's result. A seasonal advantage assumes different plans in different seasons. Do not promise a household can switch twice without cost or restriction.

**Two independent checks.** [Ordering](../../src/home/ordering.ts) reports the best-to-runner-up gap. [Reference](../../src/home/reference.ts) reports signed savings against the exact pin. These answer different questions. Apply the configurable close rule to the intended pair before rounding, including both signs, ties, just below $50, exactly $50 and just above. Separately compare simple estimates with matched detailed calculations, check the ±$50 error target and investigate every changed choice. The [trace engine](../../src/comparison/README.md) can help only where tariff coverage, load, clocks, losses, initial and final charge, discounts and eligibility agree. Retain independent worked expectations where detailed settlement is unsupported.

**Regional alternatives.** On all 12 strategy routes the example day was identical for Balanced and Set and forget with both systems. [The fixed-load calculation](../../src/home/strategy-day.ts) tests alternatives. At 6000, Midday Saver still shows $4.44 for a paid grid refill under Set and forget and $4.12 for moving appliances versus $6.90 unchanged. An explicit grid refusal removes the refill. Show alternatives as what-if cases or mark the actions selected by the preset. Explain inactive controls. Never promote the paid alternative as the household's selected free-only routine.

**Timeline.** Supply local start and end, date or season, applicable clock, import and export rates, allowance owner and reset, excess, access, evidence status and an explanation of unknowns in the worker. Include cross-midnight bands and partial-day gaps. The [guide](../../src/home/README.md#explaining-the-comparison) already distinguishes highlights from a cost explanation. A browser should not infer hours from the family name, fill gaps with zero or add mutually exclusive sale and refill amounts.

## Recovery and local data

| Finding | Action and proof |
| --- | --- |
| A stalled request can monopolise refresh. [The static session](../../src/home/snapshot.ts) sets a single pending flag until the download settles. I suspended a reader after loading SA, started a move to Sydney and requested Perth. The second call rejected with `Refresh in progress`. There is no application deadline or cancellation path. | Bound both fetch and body read. Supersede obsolete requests, preserve the last compatible pair and reject late replies after a move. Test a stuck pointer, a stuck file, recovery and rapid A → B → C changes. A UI-only timeout could leave the worker locked. |
| A gap can appear fresh to a device clock earlier than the build. A 25 December query against the 29 December build returned top-level `stale: false`. Loaded results have more information, including [per-source ages](../../src/freshness.ts) and `beforeObservation`. Gaps lack those checks. | Distinguish a future build from fresh data at the envelope. Test before, exactly at and after observation and deadline. Re-evaluate on edit, return to the page and known expiry. Keep dated illustrations visibly separate from a current right. |
| The [private profile](../../src/profile.ts) has watt and Wh limits, power, reserve, efficiencies, permissions and priorities. [The example](../../examples/home.json) has a 5 kW export limit and a 5 kW battery charge limit. The household request uses kW and kWh and cannot represent all those fields. | Define a separate versioned household state format or an explicit mapping with unsupported fields disclosed. Test zero versus unknown, both unit conversions, disabled hardware, changed network, stale pins and untrusted files. Keep saved studies inspectable. Recalculate with trusted offers before relying on any imported result. |
| The [transport](../../src/home/snapshot.ts) requests opaque objects without a referrer or credentials. The host can infer the network and sometimes a very small coverage area. Closing the worker loses its in-memory pair. | Retain the local-only design. Test production requests, redirects, failures, analytics absence and error paths from the first visit through offline edits and file imports. Keep the postcode, bills, inputs and results off the wire. State the limits of offline use and unseen withdrawals. |

For the [production frontend](../findings.md#remaining-work-for-p12b), preserve these protocol requirements. Give each request an identity and distinguish invalid input, unsupported area, confirmation needed, file not loaded, failed update with an older result and incompatible release. Keep error messages free of household input. The [test worker](../../test/region-worker.mjs) deliberately collapses exceptions to a failure flag. It is a poor production entry point.

## Coverage and release readiness

**Partial national evidence.** The [regional measures](tariffs.md#regional-measures) cover 13 of 2,221 feed postcodes (0.59%) and three supplementary localities. They cover 104 of 10,845 in-date feed listings (0.96%) and five manual tariffs. These ratios measure reviewed examples. They give no household population coverage. Of 109 reviewed revisions, 107 support an example, ten have both seasonal nets and four have yearly estimates for both systems. All those costs are in Adelaide.

**First visit at 5000, joined edition.** Use these counts only for the historical regional worker. The [prototype and corrected pilot](../../test/plan-comparison.md#four-household-acceptance-cases) deliberately differ. A valid annual estimate may be outside the inspected group.

| Home | Suggested | Visible annual comparisons | Annual estimates across all 90 rows | Free 4 annual choice |
| --- | ---: | ---: | ---: | --- |
| Solar and battery | 8 | 4 | 4 | Held |
| Battery only | 5 | 4 | 5 | 704475 |
| Solar only | 5 | 3 | 3 | Held |
| Neither | 4 | 4 | 5 | 704473 |

**Deadlines if this edition stays unchanged.** At 5 January 2027 00:00 UTC the build is stale. At that instant the individual captures have yet to reach seven days. At 1 February 00:00 UTC all 14 strategy revisions across 12 networks lose their example day. At 1 July 00:00 UTC none of the 28 previously conditional standing windows counted across supported routes remain current in `regulation`. This last count includes separate postcode keys and covers that field only. These are offline clock probes. They say nothing about actual market withdrawals or future entitlements.

Keep the [distribution holds](publication.md#source-and-rights-review). Current national edition evidence, deadlines and proposed coverage thresholds are [separate](../national/editions.md#sources-and-dates).

## Verification and limits

- Additional local probes used the joined edition at 29 December 04:00 UTC and the dates above. Across four ownership patterns, three strategies, ten size combinations and two joint veto states, 240 requests produced 1,038 indicative annual row results including repeats. No negative energy fields, nonzero prohibited recurring refills or stored sales, capacity overruns or inconsistent seasonal-to-annual sums were found in those checks. Bounds used 10⁻¹⁰ kWh for displayed energy and 2 × 10⁻¹⁰ AUD for annual reconstruction from rounded daily strings. This checks consistency only. It cannot establish the ±$50 target.
- The targeted external check covered Flow Power's SA index, linked sheets, a complete 444-entry Flow listing and the two exact details. The standard ZEROHERO guidance was rechecked separately. Keep raw responses and diagnostics private. No other live tariff or reuse-rights determination. Physical phone evidence is from P11e. No new hardware run, production website, hosted-cache test, independent security assessment or usability study in this review.

**Repeat the probes at `a215f07`.** After [private staging](publication.md#build-and-validate) use [nationalObjects(true)](../../test/static-national.mjs) with the [static session](../../src/home/snapshot.ts) and an in-memory reader. Visit each advertised postcode and exact network, confirming the town condition only for the test location. Compare all four ownership patterns before adding stars or pins. For the Adelaide stress check, cross the three strategies and both default and joint-decline choices for grid charging, stored sales, VPP and retailer control with the following (solar kW, usable kWh, inverter kW) inputs. Rows for absent equipment exercise ignored sizes, so these are not 240 distinct households.

```text
(10,32,10)  (10,2,10)  (10,2.95,10)  (5,5,5)  (4,32,10)
(4.4,32,10) (10,13,2)  (10,32,1)     (0.01,0.01,0.01)  (100,100,100)
```
