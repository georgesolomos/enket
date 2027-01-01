# Regional refresh and evidence expiry

## P10 private review · 29 December 2026

**Which decisions survive a refresh?** The [private commands](../../review/collector.md#managed-decisions) separate a proposed interpretation from a human decision and from the effective catalogue. An earlier receipt identifies the source snapshot, decision revision, build time, selections and outcome. The trusted local operator can reject an interpretation, correct it before approving, replace one scope, set an expiry or revoke it. No live correction was authorised. The optional [wording review](../../review/collector.md#what-survives-a-rate-change) remains advisory.

### Evidence and household outcomes

| Evidence | Worked decision | What could change it |
| --- | --- | --- |
| [Free 4 retailer credit](../sapn/workload.mjs) | With hypothetical 1¢ revision applicability the comparison favours 704473 for solar alone. Expiry restores the stale dates and holds that choice. Battery only still favours 704475 for Balanced and 704473 for Set and forget. | An in-scope contradiction raises an alert. Changed eligibility or an ambiguous slot holds the credit. A new revision needs fresh approval. No inference about selling stored energy. |
| [CovaU Ausgrid clock](../discovery/regional.md#ausgrid) | For the battery-only example in January, starting at 11 am local leaves 3.9 kWh of room versus 2.6 at noon. | Confirm the AEST discrepancy, meter, opt-in and access. |
| [ENGIE AusNet standing allowance](../discovery/regional.md#ausnet-services-electricity) | Use one regulated 24 kWh allowance for the three local hours. | Recheck after June 2027. No verified fourth hour or excess price. |
| [GloBird AusNet market claim](../discovery/regional.md#ausnet-services-electricity) | A reviewer can accept the claim for display. The 3.9 kWh physical limit survives. | The listed positive amount, missing unit and conflicting promotion leave the split and price unknown. Neither eligibility nor charging rights follow. |

The three regional v1 listings, update instants and v3 detail digests matched the discovery archive on 29 December. The [AER explanation](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Solar%20Sharer%20Offer%20fact%20sheet%20-%20DMO%208%20final%20determination.pdf#page=3), [CovaU terms](https://www.covau.com.au/wp-content/uploads/2026/10/CovaU_NonFixed_PricePlan_Onboarding_SSO26-NSWQLDSA.pdf), [Victorian Order](https://www.energy.vic.gov.au/__data/assets/pdf_file/0035/802979/Victoria-Government-Gazette_8-September-2026.pdf) and [GloBird promotion](https://www.globirdenergy.com.au/product-explorer/) support keeping the previous boundaries. [ENGIE's FAQ](https://engie.com.au/help-centre/understanding-the-victorian-midday-power-saver-offer) confirms a daily 24 kWh cap and describes four hours from October through April. It does not specify a tariff clock. Its AEST reference concerns telephone support. In January 10 am–2 pm on the wall and 10 am–2 pm AEST give different extra hours. Both cover the regulated 11 am–2 pm. Confirm the extension's clock and treatment before relying on it. The [regional replay](../discovery/managed.mjs) changes schedules' order, supply prices, first-tier prices and units in isolation. These changes are simulated. P9 public sample authority remains in the worker until [P11a](../../ROADMAP.md#p11a-data-driven-regional-catalogues).

### Real refresh

The [offline workload replay](../sapn/workload.mjs) starts from the 26 December SA study's 90 in-date window references. The 29 December capture covered listing pages from all 21 relevant endpoints and refetched exactly those 90 details. The capture ran from 01:30:28 to 01:31:54 UTC including recovery. This targeted audit includes normally deferred details. It cannot detect the cost of screening new market entrants.

- **90/90 existing source reviews reusable, zero changed offers needing a fresh interpretation.** Every complete listing record, detail digest, revision, location and effective interval matched. Reuse means carrying forward the previous limits and open questions. External terms, approvals and household eligibility still need their own checks. Four hypothetical Free 4 approvals survived independently and the replay checked expiry. No other approval count is implied.
- **One collection intervention.** Red Energy returned 2,761 rows but 2,760 distinct IDs. The first pass left four targets unconfirmed. The previous [950-row remedy](../sapn/study.md) restored a complete set. Retain the rejected attempt separately. No inferred withdrawal.
- **13/90 already present in discovery, 77 additional study targets.** This is expanded selection, not three days of churn. The [nine dated joins](../sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are a subset of the 13.
- **88/90 still useful with permissions unresolved.** The [expanded study](../sapn/study.md#regional-outcomes) gives 17 recurring and 71 dated examples, including four held charging splits and eight timer-only rows. The two unsupported subscriptions explain their limits. Zero confirmed battery permissions or metered bills.

### Review effort

Timed assisted evidence inspection from opening the reduced review input to recording the private conclusion, using the local clock. Includes primary-source lookup during the first reading. Excludes bulk collection, preparing inputs, coding, checks and any subsequent human sign-off. These are four observations by the agent. No human operator was timed.

| Task | Elapsed | Finding |
| --- | ---: | --- |
| New structure outside the pilot, Indigo Community Energy Hub Citipower | 17 s | Local paid peak starts at 15:00, highest listed export band at 16:00. Hold amounts and eligibility. |
| Related Powercor record | 9 s | Same export pattern, different import structure. Escalate the weekday seasonal demand charges. |
| First [Kogan SA market record](../sapn/daily.md#market-noon-offers) including terms lookup | 31 s | Daily 24 kWh and noon timer agree. The disputed excess rate cannot affect 18 kWh of maximum draw in three hours. |
| Familiar Kogan controlled-load variant | 6 s | General-use terms agree. Keep the separate circuit outside the free example. |

The Indigo check used residential market revisions IND808426MR@VEC and IND808512MR@VEC, updated 30 September 2026 at 05:57:24 and 05:57:32 UTC respectively, effective 31 July at 14:00 UTC. The two current listings and detail hashes matched discovery. [Retail terms §38](https://nextbusinessenergy.com.au/wp-content/uploads/2026/10/IP-Small-Retail-Terms-and-Conditions-1-Oct-2026-1.pdf#page=8) require separate facility, supply, meter, network and tariff checks. The missing units and different demand structure preclude copying a price. Neither entered the pilot. The [Kogan market terms](https://www.koganenergy.com.au/terms-conditions/) still leave the excess question open. The review used public documents and catalogue requests only.

#### Scheduling estimate

Budget **5 minutes per pass** to inspect completeness, age and expiries, **10 minutes per new or disputed structure** and **2 minutes per familiar variant** to review evidence and record the decision. These are provisional human planning allowances, including time to check assisted findings. Replace them with operator timings before committing to a schedule. External enquiries and engineering are additional.

| Scenario for this cohort | Weekly review | One four-week batch |
| --- | ---: | ---: |
| Quiet, same as the observed refresh | 5 min | 5 min |
| One new structure and three familiar variants arriving each week | 21 min | 69 min |

The monthly example counts four new structures and twelve variants with one completeness check. There is no measured weekly arrival rate. Seasonal rollovers can concentrate work. Even in this small set, 23 listed ends fall in June or July 2027 and 67 have no listed end. Recheck regulatory cutoffs separately.

P10 prioritised complete-page checks and bounded retries, then change and expiry reports, then grouping familiar variants for reading. A shared name hid Powercor demand charges. Keep human authority for ambiguous facts and release approval. Retain the [monthly manual fallback](../../DECISIONS.md#catalogue-maintenance). Measure again across a price change before scheduling collection or expanding automated interpretation.

## P11b recovery · 29 December 2026

**Can I still use my saved plan if a refresh fails?** Keep comparing the exact revision with its original dates. Check the source age before relying on it. A solar-only household loses its hypothetical Free 4 export credit at the review cutoff. A battery-only household can still compare purchases. In July a June timer remains a historical example. Neither the original file nor an illustration can confirm a current allowance, eligibility or battery permission.

### Collection and manual review

The baseline at `d1b0eb7` already rejected duplicate and incomplete listings, drained in-flight detail jobs and kept failed retailers. Three new [transport cases](../../src/ingest/source.test.ts) initially failed. A timeout escaped immediately, two 31-second waits were possible and HTTP 206 passed as complete.

| Criterion | Evidence through `78c96e8` |
| --- | --- |
| Retry limits and response metadata | `066b995` · [Transport](../../src/ingest/source.ts) shares three attempts and at most 60 seconds of backoff per logical request. Each attempt has its own timeout. [Capture tests](../../test/integration/ingest/snapshot.test.ts) preserve status and selected headers, exclude cookies and replay a separate 950-row page request. No automatic retry of inconsistent page sets. |
| Malformed or interrupted responses | Rejected captures retain private references. Invalid UTF-8, missing declared import blocks, identity mismatches, implausible pagination and unknown customer classes cannot replace a good retailer. A missing price still needs interpretation. A response with a valid shape can still contain incorrect facts. |
| Interrupted writers, stale locks and retention | `6d92780` · The [process-exit test](../../src/ingest/store.test.ts) leaves a partial staging file and an unpublished object. The previous pointer survives. A dead local PID permits explicit recovery. Active and unidentified locks stay closed. [Cleanup](../../review/collector.md#interrupted-writers) only removes known temporary files after seven days. Disk use can grow. Retain private backups. |
| Stale retailer without an error | `7edd542` · [Queue and inspection](../../test/integration/ingest/review.test.ts) withhold advisory notes at seven days even when the listing is two days old and a neighbour succeeded. Empty retailers remain visible. Retrying restores still-valid notes. |
| Repeatable change detection | [Temporary archives](../../review/README.md#rehearse-without-network-access) exercise collection, parent comparisons, repeated queues, quote validation, approval, failure and recovery without live requests. A positive price change can reuse wording. A changed schedule reopens review. A listing-only change is visible. |
| Withdrawal and exact references | [Managed rehearsal](../../test/integration/ingest/managed.test.ts) retains a pin on failure. A complete replacement list removes the previous key while preserving the receipt. A lookup or star cannot choose a substitute. At `1d35599` a business reclassification also appeared as withdrawal. `78c96e8` checks disappearance against the complete listing before filtering residential offers. |

### Five independent clocks

The [regional-4 contract](../../src/home/regional.md#static-regional-sample) at `577bb9f` adds source observations and bounded credits. `1d35599` adds [standing review periods](../../src/home/regional.md#regulatory-rollover). Use the matching worker and trusted manifest. The direct historical pilot stays frozen.

| Clock | Household consequence |
| --- | --- |
| Source | The [mixed build](../../src/ingest/regional-release.test.ts) shows ten days for a failed source and two hours for its neighbour. A stale warning cannot renew or cancel a benefit. |
| Offer | The [Sydney case](../../src/home/regions.test.ts) excludes the closing revision at 00:00 UTC on 30 June. The other standing revision remains in scope through local midnight. An expired reference reports `outside-effective-dates`. A missing key reports `missing-revision`. |
| Review | After a failed collection, the [hypothetical 1¢ credit](../../test/integration/ingest/managed.test.ts) ends at 00:00 UTC on 1 January, before the monthly build deadline. Reassessing the earlier listing holds credit-dependent savings. A known revocation or supersession can shorten the grant. An unseen event needs a later download. |
| Regulation | The [offline worker](../../test/worker/regional-refresh.mjs) holds current kWh at midnight on 1 July in Sydney after a failed replacement. It retains the June 24 kWh example. An explicit fictional 30 kWh review changes only the current window. The [expiry checks](../../src/home/rollover.test.ts) also reject the closed offer, wrong instrument, disputed market offer and a partial last day. [Adelaide](../../test/integration/home/regions.test.ts) rolls over 30 minutes later. No real 2027–28 terms were admitted. |
| Build | Generation and `reviewAfter` identify the release and its deadline. The original observation remains stale even after rebuilding. Conversely a fresh build cannot supply a missing regulatory period. |

### Verification

- Node 26.15.1 at `78c96e8` passed `check`, `test:coverage` and `review:readability`. 1,355 tests passed with 98.96% lines and 97.12% branches. Seed 47 passed 997 cases in each of UTC, Adelaide, Brisbane, Melbourne and Sydney. Include the source freshness test, ingest and home units and both integration groups.
- The [119 whole inner comparisons](../../test/integration/home/region-results.mjs) matched the baseline at `1d35599` with digest `138071ba322423a97a7f20ff41415b37e79ec58a05dcbf36dcb039d070eb4f5a`. The later classification fix was private. Two builds produced identical manifests (`314a76e8e8974ec4c20d9e656debf8e5e1fb6a16875deaa447ad462de171d0f4`) and three verified file digests.
- Sandboxed Chromium matched Node for 26 regional visits, eight dated and seven Adelaide refresh steps, 169 direct comparisons and 15 timers. The separate prototype correction and phone and desktop journey scripts passed. The prototype itself did not change.
- [All nine private replays](../../TESTING.md#private-replays) passed, including both exact report diffs, the three regional findings, SA study, historical join and workload. Local archive verification read 358 details. The regional managed preview depends on exact private originals and runs in that replay. The portable suite covers the decision rules and the synthetic Free 4 path. Collector composition and pin transitions need the real temporary store, builder and comparison together.
- The [local benchmark](../../test/benchmarks/region.ts) measured 122,493 gzip bytes for the regional loader and 17,629 for the uncorrected SA sample, up 1,400 and 2,508 from [P11a](catalogues.md#local-measurements). The 46 ms median SA comparison is one Node run on an M1 Pro. National sizing and browser performance remain open.

This is local acceptance against [P11b](../../ROADMAP.md#p11b-reliable-collection-and-refresh). No live collection, operator timing, tariff admission, scheduling, deployment or expansion of settlement. Recheck the historical [workload](refresh.md) at a price change before choosing a cadence.
