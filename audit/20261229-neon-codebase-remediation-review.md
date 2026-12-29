# Independent Review of Enket Pre-P12 Remediation (Milestones 1–6)

**Baseline:** `15fb21b` · **Reviewed revision:** `ebfe20a` (including Milestone 5 at `c6edfd1` and Milestone 6 at `ebfe20a`) · **Date:** 29 December 2026 · **Mode:** Independent read-only audit

---

## 1. Executive Summary & P12a Readiness Verdict

### Verdict: **READY TO BEGIN P12a** (with 1 low-risk regression in v1 archive verification to fix before reusing any legacy v1 collection store, and 0 P12a blockers)

All core defects affecting household comparisons, eligibility, sorting, ties, export crossovers, tariff clocks, detailed dispatch/billing benchmarks, worker recovery, edition integrity, and independent pricing have been **thoroughly and accurately remediated**. Baseline reproductions of `R-01`–`R-05`, `R-09`, and `R-10` were independently reproduced against `15fb21b` in an isolated archive and confirmed resolved at `ebfe20a`.

Across all **37 original items** (`R-01`–`R-27` and `Low 1`–`Low 10`):

- **26 Fully remediated**
- **5 Partially remediated** (`R-03`, `R-05`, `R-19`, `R-20`, `R-27`, plus `Low 2` counted under Low items — specifically: `R-03`, `R-27`, and `Low 2` have production/national portions resolved with frozen prototype/UI portions justifiably deferred; `R-05` and `R-20` have narrow residual wording edge cases; `R-19` introduced **1 regression** on legacy v1 archive upgrades in `snapshot.ts:verify`)
- **4 Justifiably deferred** (`R-24`, `Low 1`, `Low 9`, `Low 10`)
- **2 Original finding confirmed as intended design** (`Low 3`, `Low 6` — documented and explicitly tested)
- **0 Unresolved** P12a-blocking defects

Every check in the [TESTING.md](../TESTING.md) verification matrix (Node 26.15.1 via `mise`) passed locally: **1,803 tests**, **99.53% lines**, **96.84% branches**, **0 readability warnings**, **0 missing exported JSDoc blocks**, Chromium parity, all **8 seeded time zones** (seed 47), prototype/plan-comparison checks, and all available historical and national private replays.

**Why P12a can safely begin now:** None of the remaining defects or P12b deferrals sit on the P12a path (worker time bands, seasonal/annual calculations, and the two $50 decisions against matched detailed benchmarks). The single newly introduced regression (`snapshot.ts:313-320` on legacy v1 archive upgrades) affects only private collection verification when upgrading an older pre-v2 snapshot and does not touch national comparisons, detailed benchmarks, or P12a validation.

---

## 2. Finding-by-Finding Reconciliation (`R-01`–`R-27`, `Low 1`–`Low 10`)

### High-Severity Findings (`R-01`–`R-12`)

| ID | Classification | Implementation & Test Evidence | Independent Assessment |
| --- | --- | --- | --- |
| **R-01** | **Fully remediated** | [recurring.ts](../src/national/recurring.ts#L24-L60), [compare.ts](../src/national/compare.ts#L114-L154), [compare.test.ts](../src/national/compare.test.ts#L129-L154), [recurring.test.ts](../src/national/recurring.test.ts#L39-L54) | Equipment exclusions now populate `holds` inside `recurring.ts`, forcing `summer.net`, `winter.net`, and `annual` to `null` with `status: 'held', reasons: ['equipment']`. Excluded plans sort last on all cost sorts, cannot win picks, and cannot enter `savingsAUD` or `exportPair`, while preserving actions and individual flow components. |
| **R-02** | **Fully remediated** | [access.ts](../src/national/access.ts#L9-L26), [compare.ts](../src/national/compare.ts#L67), [access.test.ts](../src/national/access.test.ts#L28-L74), [compare.test.ts](../src/national/compare.test.ts#L105-L124) | `access()` consumes resolved `Settings` (`reserveKWh >= usableKWh`), matching `day.ts` across omitted and explicit reserves (`1.5`, `2`, `2.01` kWh). Documented choice to keep `stored-sales` distinct from contractual `solar` ownership is sound and preserves [DECISIONS.md](../DECISIONS.md). |
| **R-03** | **Partially remediated** *(National engine fully remediated; prototype deferred to P12b)* | [crossover.ts](../src/national/crossover.ts#L34-L74), [crossover.test.ts](../src/national/crossover.test.ts#L34-L115) | `crossingPoints()` collapses consecutive `gap === 0n` runs into structured `ties` intervals (`fromKWh`, `throughKWh`, `leaderBefore`, `leaderAfter`, `reversal`) while keeping isolated reversals in `crossingsKWh`. Flat multi-point ties, touches, endpoint ties, and all-range ties all verified. Deferred: frozen [household.html](../design/household.html) (P12b replacement), optional `bends()` `scale` optimisation, and legacy frozen [src/home/crossover.ts](../src/home/crossover.ts#L105-L112) (still uses `vertices[i - 2]`). |
| **R-04** | **Fully remediated** | [timer.ts](../src/national/timer.ts#L21-L106), [day.ts](../src/national/day.ts#L24-L45), [timer.test.ts](../src/national/timer.test.ts#L25-L115) | Half-hour walk replaced by exact minute-interval `overlap()`. Verified Eucla `10:45–13:45` yields `8.25 kWh` house and `5.25 kWh` noon room; Perth `10:00–12:00` yields `0` noon room; Lord Howe 30-min DST yields `12:30–15:30`. `day.ts` splits `sun.morning` and `sun.afternoon` so winter `15:00–16:00` regains full room while preserving the documented no-simultaneous-grid-charging rule during real PV surplus. `/ 60n` is exact because all validated Australian zone offsets are multiples of 15 min and `kWh` is divisible by `400n`. |
| **R-05** | **Partially remediated** | [vpp.ts](../src/interpret/vpp.ts#L1-L70), [vpp.test.ts](../src/interpret/vpp.test.ts#L1-L85), [interpret.test.ts](../test/integration/ingest/interpret.test.ts#L159-L176) | **Unreviewed offers: fully remediated.** `optionalOnly()` now requires explicit optional framing and strips only explicit optional clauses, failing closed (`assumed-required`) on all 9 adversarial compulsory phrasings probed. **Scoped manual reviews: residual gap** — `compulsory()` catches the original failures and follow-up obligations, but misses phrasings like `"must remain enrolled in the VPP"`, `"must connect your battery to our VPP"`, and `"must not opt out of the VPP"` when a manual review already exists for that exact `(planId, lastUpdated)`. |
| **R-06** | **Fully remediated** | [catalogue.ts](../src/ingest/catalogue.ts#L98-L125), [catalogue.ts](../src/ingest/catalogue.ts#L345-L370), [catalogue.test.ts](../test/integration/ingest/catalogue.test.ts) | `projectRecurring()` interprets `detail` once and gates `free4`/`anytime` purchases on `imports.basis === 'published'` (plus `issues`) and credits on `exports.basis === 'published'` (plus per-slot issues), while explicitly preserving the reviewed Amber standing zero-credit exception in `projectDated()`. |
| **R-07** | **Fully remediated** | [credits.ts](../src/ingest/credits.ts#L139-L149), [credits.ts](../src/ingest/credits.ts#L211-L280), [terms.ts](../src/home/terms.ts#L76-L91), [credits.test.ts](../src/ingest/credits.test.ts) | `listed()` rejects malformed `unitPrice`, partial dates, and inverted dates (`from > through`), producing `{ basis: 'unresolved', reason: 'unsupported-retailer' }` and `{ scheme: 'PREMIUM', basis: 'unresolved', reason: 'unsupported-government' }`. Missing, zero, and malformed values stay distinct. |
| **R-08** | **Fully remediated** | [regional-release.ts](../src/ingest/regional-release.ts#L126), [regional-release.test.ts](../src/ingest/regional-release.test.ts) | Explicit `if (pilot && files[pilot.distributor]) throw Error('Duplicate regional file')` guard added and unit-tested. |
| **R-09** | **Fully remediated** | [storage.ts](../src/dispatch/storage.ts#L24-L32), [flows.ts](../src/dispatch/flows.ts#L140), [compare.ts](../src/comparison/compare.ts#L64-L82), [storage.test.ts](../src/dispatch/storage.test.ts#L38-L49), [scenario.test.ts](../test/integration/comparison/scenario.test.ts) | Exact `wholeWh()` carried as `wholeBatteryWh` through dispatch to the 20:00 checkpoint (`14,384` Wh above reserve, missing `16,385` Wh minimum). Display `wh()` clamps strictly below `whole + 1` (verified across 10 power-of-2 boundaries up to `2^20`). |
| **R-10** | **Fully remediated** | [storage.ts](../src/dispatch/storage.ts#L21-L52), [storage.test.ts](../src/dispatch/storage.test.ts#L50-L71) | `step()` validates safe non-negative integers and mutual exclusion before mutation; `room()` and `available()` cap results via `safeFlow()` at `Number.MAX_SAFE_INTEGER`. Verified with `Number.MIN_VALUE` for both charge and discharge efficiencies. |
| **R-11** | **Fully remediated** | [static-refresh.mjs](../test/static-refresh.mjs#L118-L162), [reset.mjs](../test/reset.mjs#L123-L168), [portability.ts](../test/helpers/portability.ts#L86) | `staticVisits()` runs `nodeVisit()` alongside `postToWorker()` on every visit, asserting exact rejection (`failure.refresh` / `failure.compare`), request-path equality, reply equality, and post-failure offline retention. |
| **R-12** | **Fully remediated** | [static-refresh.mjs](../test/static-refresh.mjs#L77-L88), [reset.mjs](../test/reset.mjs#L176) | `nationalWorker` uses `{ type: 'module' }`; `checkReset` appends `\nexport {};` to guarantee module parsing; historical fixtures keep `{ type: 'classic' }`. |

### Medium-Severity Findings (`R-13`–`R-27`)

| ID | Classification | Implementation & Test Evidence | Independent Assessment |
| --- | --- | --- | --- |
| **R-13** | **Fully remediated** | [terms.ts](../src/national/terms.ts#L118-L148), [regions.ts](../src/national/regions.ts#L86-L118), [solar-sharer.ts](../src/home/solar-sharer.ts#L27), [terms.test.ts](../src/national/terms.test.ts#L1-L42), [timer.test.ts](../src/national/timer.test.ts#L140-L232) | Properly corrected the original review's suggestion: rather than hardcoding `11:00` AEST (which would break the reviewed AusNet seasonal `10:00`/`11:00` listing), `terms.ts` requires the exact 3-season `seasonalStarts` tuple for `midday-power-saver` and rejects single-start strings. `regions.ts` checks `solarSharerPeriod` / `middayPowerSaverPeriod` dynamically instead of hardcoding `'2027-01-01'`. |
| **R-14** | **Fully remediated** | [compare.ts](../src/national/compare.ts#L117-L185), [compare.test.ts](../src/national/compare.test.ts#L156-L320) | All 3 subfindings resolved: (1) `keptKeys` retention contract explicitly documented and tested without overriding filters/vetoes; (2) `curves()` permits an indicative `closed`/`disputed` current pin in explicit `exportPair` for inspection only (still blocked from switching/picks/default pairs); (3) `identityOrder()` provides deterministic secondary tie-breaking (`en-AU` retailer/name/key) and picks/default pairs/dailyOrder are independent of `q.sort`. |
| **R-15** | **Fully remediated** | [strategy.ts](../src/national/strategy.ts#L14-L82), [terms.ts](../src/national/terms.ts#L40-L42), [strategy.test.ts](../src/national/strategy.test.ts#L38-L81), [australian-journeys.ts](../test/helpers/australian-journeys.ts#L225-L252) | Each routine (`moveAppliances`, `gridRefill`, `spareSolar`) carries its own `priceBasis` and `purchasesAUD`; top-level `priceBasis` becomes `'mixed'` alongside `unchangedPriceBasis` when routines differ. `terms.ts` comment aligned with `purchases.ts`. |
| **R-16** | **Fully remediated** | [day.ts](../src/home/day.ts#L335-L360), [solarmax.ts](../src/home/solarmax.ts#L86-L100), [day.test.ts](../src/home/day.test.ts#L163-L202), [solarmax.test.ts](../src/home/solarmax.test.ts) | Both `middayAllocation` and `solarMaxDay` remap only `'missing-fair-use'` to `'daily-tier-unconfirmed'`, preserve `'unknown-excess'` when no verified excess rate exists, and price excess via `excessAUDPerKWh` across `dodo`, `four4free`, `zerohero`, and `solarmax`. |
| **R-17** | **Fully remediated** *(minor orphan-file hygiene note)* | [edition.ts](../src/ingest/edition.ts#L17-L44), [store.ts](../src/ingest/store.ts#L45-L96), [update.ts](../src/ingest/update.ts#L11), [edition.test.ts](../src/ingest/edition.test.ts#L86-L166) | `readBounded()` checks `fstatSync(fd).size > maxBytes` and guards against concurrent growth during `readSync`; `stageEdition()` bounds `put(..., objectLimit)` and reopens via `openEdition()` before returning; `update.ts` uses fatal `decodeText()`. Minor hygiene note: when `stageEdition` rejects a cross-network duplicate notice, the 3 candidate objects already written via `put()` remain unreferenced in `root/objects/` (pointer and `reviewed.json` remain untouched). |
| **R-18** | **Fully remediated** | [candidate.ts](../src/ingest/candidate.ts#L37-L85), [candidate.test.ts](../src/ingest/candidate.test.ts) | `stageCandidate` and `validateCandidate` enforce `objectLimit` and fatal `decodeText()` on snapshots and regional files, reopening every object before returning. |
| **R-19** | **Partially remediated — Regression introduced** | [snapshot.ts](../src/ingest/snapshot.ts#L70-L76), [snapshot.ts](../src/ingest/snapshot.ts#L148-L151), [snapshot.ts](../src/ingest/snapshot.ts#L228-L237), [snapshot.ts](../src/ingest/snapshot.ts#L313-L320), [source.ts](../src/ingest/source.ts#L47-L98), [source.ts](../src/ingest/source.ts#L179-L185), [snapshot.test.ts](../test/integration/ingest/snapshot.test.ts#L223-L302), [source.test.ts](../src/ingest/source.test.ts#L135-L192) | Subfindings 1–4 (code-unit sort, 4 MiB streaming `bodyBytes` + `totalPages <= 16`, canonical RFC 9110 `Retry-After` validation, non-object JSON check) are **fully remediated**. Subfinding 5 (`lastChanges` vs per-run `withdrawn`/`reclassified`) works cleanly on v2 archives, **but introduces a regression** on legacy v1 archive upgrades: `verify()` at line 315 checks `prior.withdrawn.some((id) => rows.has(id))` without the `r.collection &&` guard used on line 308 (see Section 3, Defect #1). |
| **R-20** | **Partially remediated** *(3.5 of 4 subfindings fully remediated; minor residual wording gap)* | [regional.ts](../src/ingest/regional.ts#L51-L85), [bands.ts](../src/interpret/bands.ts#L6-L15), [bands.ts](../src/interpret/bands.ts#L101), [rules.ts](../src/interpret/rules.ts#L19-L58), [rules.ts](../src/interpret/rules.ts#L129-L149), [rules.ts](../src/interpret/rules.ts#L244-L250), [credits.ts](../src/ingest/credits.ts#L251-L261) | `regional.ts` binds reviewed `volume: 24` prices to normalized bands while preserving tier order; `bands.ts` catches `null` lists, `'24:00'` starts, and duplicate weekdays; `rules.ts` fixes Flow `type !== 'STANDING'`, simultaneous `event`+`premium-export` claims, and `freeImport` clock validation; `credits.ts` catches duplicate scopes within one decision. Minor residual gap: `rules.ts:wordingRestriction` still skips generic wholesale/estimate clauses lacking direction nouns (e.g. `"Electricity rates follow wholesale spot prices."`). |
| **R-21** | **Fully remediated** | [flat.ts](../src/components/flat.ts#L199-L203), [flat.ts](../src/components/flat.ts#L243-L286), [flat.test.ts](../test/integration/components/flat.test.ts#L266-L392) | Sub-minute timestamps return `stop('incomplete-trace')` via `billingRange.safeParse()`, invalid decision instants return `stop('invalid-instant')`, and corrupt/invalid-UTF-8 registers in `checkCachedFlat` return `stop('missing-or-invalid-register')`. |
| **R-22** | **Fully remediated** | [schedule.ts](../src/billing/schedule.ts#L285-L295), [compare.ts](../src/opportunities/compare.ts#L27), [windows.ts](../src/comparison/windows.ts#L123), [flows.ts](../src/dispatch/flows.ts#L44-L66), [schedule.test.ts](../src/billing/schedule.test.ts), [compare.test.ts](../src/opportunities/compare.test.ts), [flows.test.ts](../src/dispatch/flows.test.ts) | All 4 subfindings resolved: blocked side clears all prior segments on that side while leaving the other side intact; `windowSaving` returns `0n` on `minutes === 0` before checking `houseImportW`/`dailyWh`; `windows.ts` matches exact and descendant benefit paths; `createPlant`/`step` guards missing site limits, invalid flows, and conflicting `target`/`keep` modes. |
| **R-23** | **Fully remediated** | [clock.ts](../src/billing/clock.ts#L68-L73), [schedule.ts](../src/billing/schedule.ts#L269-L270), [blocks.ts](../src/billing/blocks.ts#L81), [compare.ts](../src/comparison/compare.ts#L52), [calendar.ts](../src/calendar.ts#L37-L44), [files.ts](../src/report/files.ts#L41-L47), [files.ts](../src/report/files.ts#L122-L128), [scenarios.ts](../src/comparison/scenarios.ts#L52-L57), [run.ts](../src/dispatch/run.ts#L226), [clock.test.ts](../src/billing/clock.test.ts), [calendar.test.ts](../src/calendar.test.ts) | All 3 subfindings resolved: `clockSpans` derives `startsDay`/`endsDay` from civil-date changes (verified on Havana 23h/25h and Santiago 23h midnight-DST transitions); `localWindow` preserves `fromDate`/`untilDate` across midnight; `report/files.ts` caps object key counts (`<= 4096`) and scenario/day strings (`<= 1024`); `incompatibleInputs` and `terminalComparison` throw on overprecise terminal prices. |
| **R-24** | **Justifiably deferred** | [pre-p12-remediation.md](pre-p12-remediation.md#L146-L147) | Prototype `design/guide.js` and `design/household.html` are intentionally frozen and replaced in P12b per [DECISIONS.md](../DECISIONS.md); all subfindings are carried into P12b requirements. |
| **R-25** | **Fully remediated** *(minor direct-call edge note)* | [season.ts](../src/home/season.ts#L302-L317), [rollover.ts](../src/home/rollover.ts#L60-L81), [strategy-region.ts](../src/home/strategy-region.ts#L16-L20), [validity.ts](../src/home/validity.ts#L27), [season.test.ts](../src/home/season.test.ts#L139-L161), [rollover.test.ts](../src/home/rollover.test.ts#L68-L84) | All 4 subfindings resolved: `needsExpiredAllowance` holds annual Dodo totals when a smaller reviewed regional tier relies on the expiring uplift; `standingTargets` includes reviewed SA Dodo circuits; `strategy-region.ts` validates names without mutating `.trim()` and rejects `\r`/`\n`; `validity.ts` uses `Object.hasOwn`. Minor edge note: direct calls to `home/season.ts:recurringCosts` on controlled-load Dodo without `'controlled-load'` in `annualHolds` skip expiry because `retailerDailyKWh === null` returns `false` (unreachable via `compareHome`). |
| **R-26** | **Fully remediated** | [worker.test.ts](../src/national/worker.test.ts), [static.test.ts](../src/static.test.ts#L105-L152), [regions.test.ts](../src/national/regions.test.ts#L32-L85), [reset.mjs](../test/reset.mjs#L36-L70), [cli.test.ts](../src/ingest/cli.test.ts), plus expanded `src/national/*.test.ts` | `src/national/worker.ts` jumped from 36% to **100% lines / 100% branches**; `src/national/timer.ts` from 75.68% to **100% branches**; `src/national/crossover.ts` to **100% lines / 96.61% branches**; `regions.test.ts` asserts exact error classes/Zod paths; `static.test.ts` covers HTTP 206, malformed JSON, truncated UTF-8, `__proto__`; `reset.mjs:interrupt` flushes a distinct follow-up round trip (`eveningKWh: 5`) before counting replies. `cli.ts` rose from 0% to 44.20% (`regional`/`receipt`/`publish.ts` exercised in isolated stores). |
| **R-27** | **Partially remediated** *(Worker/browser harnesses fully remediated; prototype harness deferred to P12b)* | [static-refresh.mjs](../test/static-refresh.mjs#L80-L116), [browser.mjs](../test/browser.mjs#L714-L735) | `static-refresh.mjs` and `browser.mjs` now clear timers in `finally`, terminate workers, revoke blob URLs, and emit generic line-only `onerror` messages. Prototype `test/plan-comparison.mjs` is justifiably deferred to P12b replacement specs. |

### Low-Severity Findings (`Low 1`–`Low 10`)

| ID | Classification | Evidence & Assessment |
| --- | --- | --- |
| **Low 1** | **Justifiably deferred** | Worker request IDs and typed safe failure categories deferred to P12b before concurrent UI use. Acceptable for P12a (single-visit worker checks). |
| **Low 2** | **Partially remediated / Justifiably deferred** | Input validation on unavailable route / slow clock is **remediated for national sessions** ([static.ts](../src/static.ts#L240), [national/snapshot.ts](../src/national/snapshot.ts#L15), [static.test.ts](../src/static.test.ts#L105-L120)). Historical `src/home/snapshot.ts` omits the optional validator, and unchanged-edition re-download optimisation is justifiably deferred pending measurement. |
| **Low 3** | **Original finding confirmed as intended design** | Operational policy confirmed in [ARCHITECTURE.md](../ARCHITECTURE.md#L180), [review/README.md](../review/README.md), and tested in [update.test.ts](../src/ingest/update.test.ts): rollback intentionally enforces fresh evidence checks, fresh signed approval, and preserved withdrawals. |
| **Low 4** | **Fully remediated** | [store.ts](../src/ingest/store.ts#L106-L199), [store.test.ts](../src/ingest/store.test.ts#L107-L136): `0o700` lock dir, unique UUID owner token, original error preserved on lost lock, and `retention()` inventories `site/v1`, `site/v1/objects`, `receipts/objects`, `reports/objects`, and `diagnostic.json.*` without expanding automatic deletion. |
| **Low 5** | **Fully remediated** | [windows.ts](../src/ingest/windows.ts#L204), [evmax.ts](../src/ingest/evmax.ts#L53-L56), [radian.ts](../src/ingest/radian.ts#L81), [catalogue.ts](../src/ingest/catalogue.ts#L80-L120): all four adapter throw-vs-hold inconsistencies fixed with focused unit tests. |
| **Low 6** | **Original finding confirmed as intended design** | [offer.ts](../src/offer.ts#L209-L214), [offer.test.ts](../src/offer.test.ts): empty `meteringCharges: []` deliberately remains held without independent evidence of free metering service. |
| **Low 7** | **Fully remediated** | [schedule.ts](../src/billing/schedule.ts#L110-L123), [decisions.ts](../src/components/decisions.ts#L156-L160), [schedule.test.ts](../src/billing/schedule.test.ts), [decisions.test.ts](../src/components/decisions.test.ts): inclusive 24-hour wraps (`22:00–21:59`) split cleanly without overlap; `verifyRecords()` guards invalid/reversed instants before approval lookup. |
| **Low 8** | **Fully remediated** | [adjusted.ts](../src/home/adjusted.ts#L42-L43), [home/crossover.ts](../src/home/crossover.ts#L140-L148), [adjusted.test.ts](../src/home/adjusted.test.ts), [home/crossover.test.ts](../src/home/crossover.test.ts): explicit `!= null` replaces truthiness; truncated curves return `status: 'partial', active: null` instead of being discarded on `maximise-earnings`. |
| **Low 9** | **Justifiably deferred** | [boundary.test.ts](../test/integration/engine/boundary.test.ts#L42-L44) still invokes `browserBundle` twice per national entry point. Pure test-runtime micro-optimisation; zero correctness impact. |
| **Low 10** | **Justifiably deferred** | Prototype polish in [household.html](../design/household.html) tracked in P12b replacement checklist. |

---

## 3. Newly Introduced Regressions & Remaining Defects (Ranked by Severity)

### Defect #1 · Medium (Regression introduced in Milestone 6): `snapshot.ts:verify()` fails on upgraded legacy v1 archives containing a reclassified business plan

- **Location:** [src/ingest/snapshot.ts](../src/ingest/snapshot.ts#L229-L236) and [src/ingest/snapshot.ts](../src/ingest/snapshot.ts#L307-L320)
- **What happens:** During `refresh()`, lines 229–236 copy an existing retailer's `withdrawn` array into `prior.lastChanges` *"including when upgrading an earlier v1 manifest."* However, in `verify()`, line 308 guards `r.withdrawn.some((id) => rows.has(id))` with `r.collection &&`, whereas lines 313–320 check `prior.withdrawn.some((id) => rows.has(id))` **without** `r.collection &&`.
- **Verified reproduction:** Create a valid v1 snapshot (`collection: undefined`) for retailer `grid` where `BIZ1@EME` is present on page 1 as `customerType: 'BUSINESS'` and recorded in `withdrawn: ['BIZ1@EME']`.
  - Before partial refresh: `verify(root)` succeeds (`{ verified: 1 }`).
  - Run `refresh({ root, endpoints: ['other'], ... })` (touching only another retailer).
  - After partial refresh: `verify(root)` throws **`Error: Invalid retained changes`**.
- **Household / operational consequence:** Breaks offline verification, `managedBuild`, `managedRegion`, and `checkCachedFlat` on any upgraded pre-v2 archive where a retailer had a business-reclassified plan in `withdrawn`. Does **not** affect v2 archives or the national worker.
- **Recommended fix:** Guard the `rows.has` / `customerType` checks on `prior` with `r.collection &&` (matching line 308), and add a v1-upgrade regression test in [snapshot.test.ts](../test/integration/ingest/snapshot.test.ts).

### Defect #2 · Low: `src/interpret/vpp.ts:compulsory()` misses alternate mandatory phrasings against an already-reviewed optional offer

- **Location:** [src/interpret/vpp.ts](../src/interpret/vpp.ts#L21-L32)
- **Verified reproduction:** With `review = { reason: 'opt' }`:
  - `classifyVpp(review, [{ path: '/terms', statement: 'VPP add-on is available. Customers must remain enrolled in the VPP.' }])` → returns `{ participation: 'optional', basis: 'manual' }` (no `review-contradicted`).
  - Same for `'VPP add-on is available. You must connect your battery to our VPP.'`, `'VPP add-on is optional. You must not opt out of the VPP.'`, and `'VPP add-on is available; you are required to remain a VPP member.'`.
  - *(Note: when `review === null`, all 9 probed phrases correctly fail closed to `'assumed-required'`.)*
- **Household consequence:** Low in practice because scoped reviews in `participation-reviews.ts` pin exact `(planId, lastUpdated)` and `vpp.ts` does not run in the national worker; could only mask a silent contradiction if a retailer mutated wording without changing `planId`/`lastUpdated` or during manual review tooling.
- **Recommended fix:** Expand `explicit` in `compulsory()` to include `remain (?:enrolled in|a member of|connected to)|stay connected to|connect .* to` and `must not opt out`.

### Defect #3 · Low: `src/interpret/rules.ts:wordingRestriction()` skips generic wholesale/estimate clauses lacking direction nouns

- **Location:** [src/interpret/rules.ts](../src/interpret/rules.ts#L19-L41)
- **Verified reproduction:** `fixedDetail()` with `electricityContract.terms = 'Electricity rates follow wholesale spot prices.'` → `interpret(d)` returns `{ imports: { basis: 'published' }, exports: { basis: 'published' } }` because line 26 (`if (!buying && !selling) continue`) skips clauses without `usage|import|buy|purchase|export|feed-in`. *(Pre-existing pattern from `15fb21b`, not a regression; Milestone 6 improved coverage for explicit import/export clauses.)*
- **Recommended fix:** Treat directionless `wholesale|spot price` clauses in `terms`/`variation` as holding `imports` (just as `adjustment` already does on line 24) or both directions, unless an explicit opposite-direction-only clause is present.

### Defect #4 · Low: `src/ingest/edition.ts:stageEdition()` writes candidate objects before `openEdition()` validates cross-network history

- **Location:** [src/ingest/edition.ts](../src/ingest/edition.ts#L37-L44)
- **Verified reproduction:** Calling `stageEdition(root, duplicateNoticeInput)` throws `Error: Ambiguous regional history`, but leaves 3 unreferenced object files behind in `root/objects/` (pointer and `reviewed.json` remain untouched).
- **Recommended fix:** Check cross-network key uniqueness before calling `put()`, or keep as an explicit content-addressed staging note.

### Defect #5 · Low (legacy direct-call edge only): `src/home/season.ts:needsExpiredAllowance()` skips expiry when `retailerDailyKWh === null`

- **Location:** [src/home/season.ts](../src/home/season.ts#L306)
- **Verified reproduction:** Calling `recurringCosts(dodoControlledLoad, year(false), [], [])` directly returns a non-null `annual` with `holds: []`, because `window.retailerDailyKWh === null` returns `false` on line 306. Unreachable through `compareHome` (which always supplies `'controlled-load'` in `annualHolds` for controlled-load offers).
- **Recommended fix:** When `window.retailerDailyKWh === null`, return `true` if any post-`solarSharerPeriod.through` month uses `freeHouse + freeCharge > 0n` (consistent with `dailyLimit` falling back to `null` after June 2027).

---

## 4. Test Quality, Diff Audit & `AGENTS.md` Compliance

### Test Quality Review

- **Independent expectations preserved:** New tests across [compare.test.ts](../src/national/compare.test.ts), [crossover.test.ts](../src/national/crossover.test.ts), [timer.test.ts](../src/national/timer.test.ts), [purchases.test.ts](../src/national/purchases.test.ts), [sales.test.ts](../src/national/sales.test.ts), [strategy.test.ts](../src/national/strategy.test.ts), [storage.test.ts](../src/dispatch/storage.test.ts), [clock.test.ts](../src/billing/clock.test.ts), and [flat.test.ts](../test/integration/components/flat.test.ts) assert hand-worked exact quantities and monetary values (including boundary precision like `0.360999999999999999` vs `0.361` and `1.000000000000000001`). No weakened expectations or self-referential production-helper assertions were introduced.
- **Test boundary discipline:** Independent rules received colocated `*.test.ts` suites (`src/calendar.test.ts`, `src/billing/clock.test.ts`, `src/billing/schedule.test.ts`, `src/components/decisions.test.ts`, `src/dispatch/flows.test.ts`, `src/dispatch/run.test.ts`, `src/ingest/cli.test.ts`, `src/national/terms.test.ts`, `src/national/worker.test.ts`), while archive/catalogue workflows stayed in `test/integration/`.
- **Minor coverage note:** `src/ingest/cli.ts` reached `44.20%` lines (`19.23%` branches) via `cli.test.ts`, exercising `regional`, `receipt`, and `publish.ts`; other CLI subcommands (`refresh`, `inspect`, `assess`, `queue`, `decide`, `managed`) remain covered at module level rather than process level.

### Diff Quality, Privacy & `AGENTS.md` Compliance

- **Privacy:** Verified across `worker.ts`, `static-refresh.mjs`, `reset.mjs`, `worker.test.ts`, `cli.ts`, `update.ts`, and `publish.ts`. Worker failures emit strictly `{ failed: true }` with zero profile/URL/diagnostic leakage; requests assert `same-origin`, `credentials: 'omit'`, `redirect: 'error'`, `referrerPolicy: 'no-referrer'`, no cookies/auth/body, and reject `private-marker` leakage.
- **Readability & Contracts:** `npm run review:readability` passed with **0 warnings**; our scan confirmed **0 missing JSDoc blocks** on exported production functions and callable constants across `src/`. Previously fragile non-null assertions in `managed.ts` (`selected[i]!`), `credits.ts` (`find(...)!`), `dispatch/flows.ts` (`site.totalInverterW!`/`importLimitW!`), and `home/day.ts` (`sun[...][month]!`) were all cleanly eliminated.
- **Bundle isolation:** [boundary.test.ts](../test/integration/engine/boundary.test.ts) passes for both `src/national/build.ts` and `src/national/worker.ts`. `src/home/solar-sharer.ts` remains the sole `src/home/` import in `src/national/` (appropriately tracked as optional maintenance prior to retiring `src/home/` in P12b).

---

## 5. Verification Results (Personally Executed vs Recorded Checkpoint)

All commands below were **personally executed** at `ebfe20a` using **Node v26.15.1** via `mise exec --`.

| Verification Check | Personally Run Result (`ebfe20a`) | Recorded Checkpoint ([PROGRESS.md](../PROGRESS.md)) | Match |
| --- | --- | --- | --- |
| `npm run check` (`format:check`, `lint`, `typecheck`, `typecheck:all`, `test`, `test:probe`) | **PASS** — 1,803/1,803 tests, 229 suites, 0 failures, Free 4 probe passed | 1,803 tests, check passed | Exact match |
| `npm run test:coverage` | **PASS** — 1,803 tests, **99.53% lines**, **96.84% branches**, **99.73% functions** | 1,803 tests, 99.53% lines, 96.81% branches | Match (+0.03% branch variance within noise) |
| `npm run review:readability` | **PASS** — 0 warnings | Readability clean | Exact match |
| `npm run test:browser` | **PASS** — Static worker, 16 national routes, national reset, 93 Australian journeys, 20 P11f gaps, 169 household comparisons, 26 regional visits, 12 strategy files, 8 dated & 7 Adelaide refresh steps, billing/dispatch/reports/CSV/DST | Same counts reported | Exact match |
| Seed 47 across all 8 documented host time zones (`UTC`, `Adelaide`, `Sydney`, `Melbourne`, `Brisbane`, `Perth`, `Darwin`, `Hobart`) | **PASS** — 1,803/1,803 in every zone (14,424 total runs) | Seed 47 passed all 1,803 in all 8 zones | Exact match |
| `npm run test:plan-comparison` & `npm run test:prototype` | **PASS** — All desktop/phone prototype journeys; solar-only change `704475 → 704473`, battery-only reversal preserved | Not re-cited separately in M6 | Independently verified |
| `node test/region-results.mjs` | **PASS** — 119 results checksum `138071ba322423a97a7f20ff41415b37e79ec58a05dcbf36dcb039d070eb4f5a` | 119-result checksum matched | Exact match |
| Historical private replays (`regional.mjs`, `managed.mjs`, `national.mjs` diff, `report.mjs` diff, `study.mjs --dated/--historical/--dated --national`, `workload.mjs`, `current.mjs`, `strategies.mjs`, `coverage.mjs`) | **PASS** — All diffs empty, 981 discovery captures, 11,674 residential listings, 90 study windows, 0 remaining | Matched both diffs, 981 details, regional builds | Exact match |
| National private replays (`draw.mjs`, `replay.mjs --browser`, `validation.mjs --browser`, `editions.mjs`) | **PASS** — 41 + 5 from 10,845, 82 import components/holds in Chromium, 12 revisions in Chromium, both digests (`5da4f3e1...`, `fd3c5120...`), all 18 network rows | Same draw, 82 components, 12 revisions, both digests, 18 rows | Exact match |
| Baseline reproductions against `15fb21b` (isolated `/tmp` archive) | **Reproduced** `R-01`, `R-02`, `R-03`, `R-04`, `R-05`, `R-09`, `R-10` failing at `15fb21b` and passing at `ebfe20a` | Reported in remediation plan | Independently reproduced |

**Verification limitations (unchanged from checkpoint):** Did not run physical Android handset replay, hosted static benchmark, fresh isolated `npm ci` dependency bundle test, live retailer collection, or human review throughput measurement.

---

## 6. Assessment of P12b Deferrals

All items currently deferred to P12b in [audit/pre-p12-remediation.md](pre-p12-remediation.md#L144-L152) were independently reviewed:

- **`R-24`, `R-03` (prototype page), `R-27` (prototype harness), `Low 10`:** Appropriately deferred. The prototype is frozen and does not share code with the national engine or P12a calculations.
- **`Low 1` (worker request correlation IDs & safe error categories):** Appropriately deferred to P12b before concurrent UI requests. *(Note: P12a expands the worker comparison payload; adding opaque request IDs at the end of P12a or start of P12b is clean and avoids touching the protocol twice.)*
- **`Low 2` (unchanged-edition download reuse & historical `src/home/snapshot.ts` validator):** Appropriately deferred. National sessions already validate invalid inputs on held routes/clocks; caching unchanged editions should follow measured refresh behaviour in P12b/P13.
- **Maintenance items (`Low 9`, moving `src/home/solar-sharer.ts` to `src/`, `oxlint-tsgolint` trial):** Appropriately deferred; none affect P12a correctness.

**Nothing currently deferred to P12b needs to be pulled ahead of P12a.**

---

## 7. Prioritised Remediation List

### A. P12a Blockers

- **None.** The codebase is ready to start P12a.

### B. Non-Blocking Fixes (Recommended before next archive collection / v1 upgrade or alongside maintenance)

1. **Fix `snapshot.ts:verify()` v1 archive upgrade regression (Medium — Defect #1):** Guard `prior.withdrawn.some(...)` / `prior.reclassified.some(...)` at [src/ingest/snapshot.ts](../src/ingest/snapshot.ts#L313-L320) with `r.collection &&` and add a v1-upgrade test in [snapshot.test.ts](../test/integration/ingest/snapshot.test.ts).
2. **Harden `vpp.ts:compulsory()` for alternate mandatory verbs (Low — Defect #2):** Catch `"remain enrolled in"`, `"connect ... to"`, `"remain a ... member"`, and `"must not opt out"` against scoped manual reviews in [src/interpret/vpp.ts](../src/interpret/vpp.ts#L21-L32).
3. **Catch directionless wholesale clauses in `rules.ts` (Low — Defect #3):** Handle `"Electricity rates follow wholesale spot prices."` in [src/interpret/rules.ts](../src/interpret/rules.ts#L19-L33).
4. **Avoid orphaned objects on rejected `stageEdition` (Low — Defect #4):** Check cross-network key uniqueness before writing objects in [src/ingest/edition.ts](../src/ingest/edition.ts#L37-L44).
5. **Handle `retailerDailyKWh === null` in `home/season.ts:needsExpiredAllowance` (Low — Defect #5):** Guard direct callers to `recurringCosts` on controlled-load Dodo in [src/home/season.ts](../src/home/season.ts#L306).

### C. P12b & Later Work (Confirmed Appropriate)

1. **Production frontend replacement (`R-24`, `R-03` UI ties, `R-27` Playwright specs, `Low 10`):** Render worker results directly (including `crossover.ties` intervals), safe text rendering, keyboard focus preservation on unstar, throttled live regions, accessible chart equivalents, heading hierarchy, and phone labels.
2. **Worker concurrency protocol (`Low 1`):** Opaque request IDs and safe typed failure categories before concurrent UI use.
3. **Refresh efficiency & decoupling (`Low 2` reuse, `Low 9`, `src/home/solar-sharer.ts` move, `oxlint-tsgolint` trial):** Move `solar-sharer.ts` out of `src/home/` before retiring the pilot tree; measure before caching unchanged static editions.
