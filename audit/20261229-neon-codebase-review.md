# Enket Independent Codebase Review

**Reviewed revision:** `15fb21b` (`HEAD -> main`, 29 December 2026 — P11h rehearsed locally, prior to P12a)
**Review scope:** Full read-only audit of production backend (`src/national/*`, `src/*.ts`, `src/ingest/*`, `src/interpret/*`, `src/billing/*`, `src/dispatch/*`, `src/opportunities/*`, `src/comparison/*`, `src/components/*`, `src/report/*`, `src/home/*`), prototyped frontend (`design/*`), and test/browser harnesses (`src/**/*.test.ts`, `test/*`).
**Purpose:** Actionable remediation handoff for the primary implementation agent ahead of P12a and P12b.

---

## Executive Summary

### Baseline Checks Verified at `15fb21b`

All read-only repository checks passed cleanly on Node 26:

| Check | Result |
| --- | --- |
| `npm run format:check` | Passed (Prettier clean across all tracked JS/TS/MJS files) |
| `npm run lint` | Passed (0 warnings, 0 errors across 386 files via Oxlint) |
| `npm run typecheck` & `npm run typecheck:all` | Passed (TypeScript 7.1.2 strict, both projects) |
| `npm run review:readability` | Passed (0 complexity >20 or nested-ternary warnings in `src/`) |
| `npm run test:probe` | Passed (Free 4 scoped examples) |
| `npm run test:coverage` | Passed: **1,574 tests**, **98.96% lines**, **96.50% branches**, **99.79% functions** |
| Exported JSDoc scan (`src/**/*.ts`) | **0 missing JSDoc blocks** on exported production functions and callable constants |

### Architectural Strengths

The codebase shows unusually strong engineering discipline for a domain where subtle pricing bugs directly mislead households:

- **Exact arithmetic:** `BigInt` rational math in `src/billing/money.ts`, `src/national/day.ts`, and `src/dispatch/storage.ts` eliminates cumulative floating-point drift on rates, efficiency losses, and multi-month totals.
- **Fail-closed semantics:** Missing rates, unknown allowances, expired reviews, and clock-behind states are explicitly held with typed reasons rather than defaulted to zero or unlimited.
- **Trust and privacy boundaries:** Static fetches use `same-origin`, `credentials: 'omit'`, `redirect: 'error'`, `referrerPolicy: 'no-referrer'`, and 4 MiB streaming byte caps; private reports enforce strict schemas and CSV formula neutralization (`NFKC` + control-char stripping); bundle boundary tests isolate `src/national/` from historical adapters and the prototype.
- **Documentation and JSDoc:** 100% JSDoc coverage on exported production functions in `src/` and clear separation of decisions, architecture, and audit evidence.

### Key Risks to Remediate Before P12a / P12b

Our independent audit identified **12 High-severity**, **15 Medium-severity**, and **10 Low-severity** verified findings across correctness, edge-case handling, test harnesses, and prototype logic. The highest-priority issues fall into five areas:

1. **Production national engine (`src/national/*`):**
   - Equipment-excluded plans sort using their hidden internal `annual` total and retain indicative `summer`/`winter` net costs (`R-01`).
   - Default 2 kWh reserve on batteries `<= 2 kWh` bypasses `impossibleRequirement` in `access.ts` (`R-02`).
   - Export crossover misses lead reversals across flat two-point tie segments (`R-03`, also duplicated in `design/household.html`).
   - `timer.ts` miscomputes charging room when `d.sun.side > 0` outside 11–15 (dropping 6 kW room to 0 for a 0.1 kW solar array) and misaligns `Australia/Eucla` (+8:45) slots (`R-04`).
   - `midday-power-saver` validation omits `from` hour checks, `keptKeys` is accepted but unwired, and closed/disputed pinned plans cannot enter `exportPair` (`R-13`, `R-14`, `R-15`).
2. **Ingestion, publication, and interpretation (`src/ingest/*`, `src/interpret/*`):**
   - `classifyVpp` classifies mandatory VPP add-on clauses (e.g. `"VPP add-on participation is mandatory."`) as `'optional'` (`R-05`).
   - `free4` and `anytime` bypass `interpret(detail)` pricing-basis screens in `catalogue.ts` (`R-06`).
   - Malformed retailer `unitPrice` and partial/inverted government credit dates degrade silently to `null` instead of unresolved (`R-07`).
   - `buildRegionalRelease` (regional-5) silently overwrites `files[pilot.distributor]` on distributor collision (`R-08`), `stageEdition` can stage unopenable editions exceeding `objectLimit` or duplicating cross-network keys (`R-17`), and `snapshot.ts` sorts plans with locale-dependent `localeCompare` (`R-19`).
3. **Simulation and core models (`src/dispatch/*`, `src/billing/*`, `src/components/*`, `src/report/*`):**
   - `storage.ts` `wh()` rounds up in float64 at `>= 16.384 kWh` (which includes Enket's 32 kWh default), overstating `aboveReserveWh` by 1 Wh and contradicting `meetsMinimum: false` (`R-09`).
   - `storage.ts` `step()` accepts negative inputs/outputs (silently violating energy conservation) and `room()` overflows to `Infinity` on tiny valid efficiencies (`R-10`).
   - `components/flat.ts` throws unhandled `ZodError`/`SyntaxError` instead of returning structured holds (`R-21`), and `billing/schedule.ts` leaves partial segments on blocked sides (`R-22`).
4. **Test harnesses and coverage (`test/*`, `src/national/*.test.ts`):**
   - `test/static-refresh.mjs` (`staticVisits`) skips Node parity on every failed refresh and loads an ESM-bundled `src/national/worker.ts` as a classic worker (`R-11`, `R-12`).
   - `src/national/worker.ts` error/privacy/offline-cancel paths are untested, and several `src/national/*.test.ts` files lack boundary/DST/error-class checks (`R-25`, `R-26`).
5. **Legacy `src/home/*` and prototype `design/*`:**
   - Small confirmed daily tiers in `src/home/day.ts` and `src/home/solarmax.ts` overwrite `'unknown-excess'` with `'daily-tier-unconfirmed'` (`R-16`).
   - `design/guide.js` ignores export tail rates in worthwhileness checks, omits `supply` on variable plans in the breakdown, and `design/household.html` has a keyboard focus drop on unstarring retained plans (`R-24`, `R-27`).

---

## High-Severity Findings

### R-01 · Excluded plans sort by hidden annual costs and retain indicative seasonal nets
- **Scope:** Production National Engine (`src/national/compare.ts:68-99, 113-127`)
- **Observed behaviour:**
  In `evaluate()`, when `permissions.exclusions.length > 0` (e.g., a plan requires `solar` for a home with `solar: false`), `result.annualAUD` is overridden to `held('equipment')`. However:
  1. The internal `Row.annual` field (line 86) remains `plan?.costs.annual ?? null` (non-null).
  2. `amount(r, 'annual')` (line 115) sorts by `r.annual` rather than checking whether `annualAUD` is held.
  3. `result.summer.netAUD` and `result.winter.netAUD` are never held for equipment exclusions—they stay `{ status: 'indicative', value: '...' }`.
- **Verified reproduction:**
  Build a release with `EXCL` (`supplyAUD: '0.01'`, `requires: ['solar']`) and `VALID` (`supplyAUD: '2.00'`, `requires: []`). Query with `{ solar: false, battery: true, sort: 'annual' }`.
  - Observed: `displayKeys` puts `EXCL` **first** despite `EXCL.annualAUD` being `{ status: 'held', reasons: ['equipment'] }`, and `EXCL.summer.netAUD` is `{ status: 'indicative', value: '0.011' }`.
  - Expected: Plans with held `annualAUD` sort last under `sort: 'annual'`; seasonal net totals on equipment-excluded plans should either be held with `'equipment'` or explicitly documented and excluded from `sort: 'summer' | 'winter'`.
- **Remediation:**
  Set `annual: annualAUD.status === 'indicative' ? plan!.costs.annual : null` on `Row`, and hold `summer.netAUD` / `winter.netAUD` (or mask `amount()` for `'summer'`/`'winter'`) when `permissions.exclusions.length > 0`. Add a regression test in `src/national/compare.test.ts` covering `sort: 'annual' | 'summer' | 'winter'` with equipment-excluded plans.

### R-02 · Default 2 kWh reserve bypasses `impossibleRequirement` for batteries `<= 2 kWh`
- **Scope:** Production National Engine (`src/national/access.ts:9-16`, `src/national/request.ts:64`)
- **Observed behaviour:**
  `assumptions()` resolves an omitted `reserveKWh` to `Math.min(2, usableKWh)`, so a battery with `usableKWh <= 2` (e.g., `2` or `1.5`) has `0 kWh` of usable headroom (`capacity(s) === 0n`). However, `access.ts:12` inspects raw `Query['home']` instead of resolved `Settings`:
  ```ts
  const protectedCapacity = home.reserveKWh === (home.usableKWh ?? 32)
  ```
  When `home.reserveKWh` is `undefined`, `undefined === 2` evaluates to `false`.
- **Verified reproduction:**
  Query `{ home: { postcode: '2113', solar: true, battery: true, usableKWh: 2 } }` against a revision with `requires: ['grid-charging', 'stored-sales']`.
  - Observed: `assumptions().reserveKWh` is `2`, yet `access(r, q).exclusions` is `[]` and the plan remains `switching: 'check-eligibility'`.
  - Expected: `exclusions` contains `['grid-charging', 'stored-sales']` and `switching` is `'inspect-only'`.
  - Related edge case: `impossibleRequirement('stored-sales', ...)` also does not check `!home.solar`, even though Enket's national model never resells grid energy (`sales.ts` only offers spare stored solar). If a revision declares `requires: ['stored-sales']` without also listing `'solar'`, battery-only homes are not excluded.
- **Remediation:**
  Pass resolved `Settings` (or compute `const reserve = home.reserveKWh ?? Math.min(2, home.usableKWh ?? 32); const protectedCapacity = reserve >= (home.usableKWh ?? 32)`) into `impossibleRequirement`. Decide and document whether `'stored-sales'` also requires `home.solar`. Add unit tests in `src/national/access.test.ts` for `usableKWh: 2` and `usableKWh: 1.5` with omitted `reserveKWh`.

### R-03 · Export crossover misses lead reversals across multi-point flat tie segments
- **Scope:** Production National Engine (`src/national/crossover.ts:39-52`) & Prototype (`design/household.html:1882-1916`)
- **Observed behaviour:**
  In `crossingPoints()`:
  ```ts
  if (!a.gap) {
    const previous = points[i - 2]
    if (previous && previous.gap * b.gap < 0n)
      crossingsKWh.push(displayAUD(range * a.share, denominator, 12))
  }
  ```
  If two plans tie across two or more consecutive bend points before crossing (`gap` sequence `[-10n, 0n, 0n, +10n]`), `points[i - 2].gap` is `0n`, so `previous.gap * b.gap` is `0n` and **no crossing is recorded**. The exact same defect exists in `design/household.html:1894-1900`, where it falls through to claim one plan *"leads or ties throughout the tested range"*.
- **Verified reproduction:**
  In `src/national/crossover.ts`, compare:
  - Plan A: `purchaseGST: 'included'`, `supplyAUD: '1.00'`, `directAUDPerKWh: '0'`, `sale: { firstKWh: 2, first: '0.10', tail: '0.05' }`
  - Plan B: `purchaseGST: 'included'`, `supplyAUD: '1.10'`, `directAUDPerKWh: '0'`, `sale: { firstKWh: 1, first: '0.20', tail: '0.10' }`
  With `solarYieldKWhPerKW: 6`: Plan A wins at `0 kWh` by `$0.10/day`, they tie identically on `[1, 2] kWh`, and Plan B wins at `16.5 kWh` by `$0.725/day`.
  - Observed: `exportCurve` returns `{ status: 'indicative', maximumKWh: '16.5', crossingsKWh: [] }`.
  - Expected: Crossing reported (and note that lines 43–45 of `crossover.ts` are also currently uncovered in `npm run test:coverage`).
- **Remediation:**
  Track the last non-zero point `lastNonZero` while scanning `points`. Whenever `b.gap !== 0n` and `lastNonZero` has opposite sign:
  - If `a.gap !== 0n`, linearly interpolate between `a` and `b`.
  - If `a.gap === 0n`, report the tie crossing (decide whether to report the entry bend, exit bend, or a tie interval for P12a UI).
  Also update `bends()` (and `src/home/crossover.ts:34-41`) to deduplicate `available` or use `lcm` instead of multiplying `scale *= available` inside the inner tier loop (which inflates `scale` to `~10^260` on 18 reachable bends). Add flat-tie, single-bend-tie, exact-touch, and multi-crossing tests to `src/national/crossover.test.ts`.

### R-04 · `timer.ts` zeroes out non-midday charging room for any solar (`d.sun.side > 0`) and misaligns `Australia/Eucla` (+8:45) slots
- **Scope:** Production National Engine (`src/national/timer.ts:21-38`)
- **Observed behaviour:**
  ```ts
  for (let minute = minuteOfDay(from); minute < minuteOfDay(until); minute += 30) {
    const midday = minute >= 660 && minute < 900
    if (midday) house += d.sun.imports / 2n
    if (minute < minuteOfDay(start)) continue
    if (midday) room += d.room / 2n
    else if (!d.sun.side) room += min(d.connection, energy(s.inverterKW)) / 2n
  }
  ```
  Two distinct calculation defects exist here:
  1. **Any solar zeroes non-midday charging room:** Outside 11:00–15:00 (e.g., `10:00–11:00` or `15:00–16:00`), `else if (!d.sun.side)` grants charging room **only when `d.sun.side === 0n`**. Even a tiny `0.1 kW` solar array (`d.sun.side = 0.01 kW`) drops `10:00–11:00` grid charging room from `6 kW` to `0 kW`.
  2. **30-minute step misaligns non-half-hour offsets:** `src/national/regions.ts:43` explicitly allows `Australia/Eucla` (UTC+8:45). A `12:00–15:00 AEST` window maps to `10:45–13:45` local time. Stepping by `+= 30` from `645` (`10:45`) produces slots `10:45–11:15` (straddling `11:00`, so `11:00–11:15` is lost from `house` and `room`) and `11:45–12:15` (skipped entirely when `start = '12:00'`, losing `12:00–12:15`).
- **Verified reproduction:**
  - `timerDay({ ...timer(), clock: 'LOCAL', from: '10:00', until: '14:00' }, settings({ solar: true, solarKW: 0.1, solarYieldKWhPerKW: 1, heatingKW: 3 }), '2027-01-12')`:
    - Observed: `usefulInputKWh = '9.045'` (vs `'13.296398891967'` with `solar: false`—adding 100 W of solar cuts free grid charging by 4.25 kWh).
  - `timerDay({ ...timer(), clock: 'AEST', from: '12:00', until: '15:00' }, { ...settings({ solar: false, heatingKW: 3 }), zone: 'Australia/Eucla' }, '2027-01-12')`:
    - Observed: `listedLocal = 10:45–13:45`, `houseKWh = '7.5'` (exact: `2.75 h * 3 kW = 8.25`), `noonTimer.usefulInputKWh = '4.5'` (exact: `1.75 h * 3 kW = 5.25`).
- **Remediation:**
  - Compute exact minute-interval overlaps between `[from, until)` (and `[start, until)`) against the midday (`660..900`) and shoulder bands rather than stepping by 30 minutes from `from`.
  - In shoulder hours (`10:00–11:00`, summer `15:00–16:00`), if charging from the grid when PV is present is disallowed (because PV already has surplus), document that explicitly; otherwise compute remaining inverter/connection room (`d.sun.side > 0n ? 0n` only if PV surplus precludes grid charging, or `min(positive(inverter - d.sun.side), d.connection)`). Note winter `15:00–16:00` has zero solar in `day.ts`, so `d.sun.side` is non-zero in winter `09:00–11:00` while `15:00–16:00` has zero PV—using `d.sun.side` conflates those two distinct hours!
  - Add unit tests in `src/national/timer.test.ts` (currently the lowest branch-coverage file in `src/national/` at **75.68%**) for Eucla/Adelaide half-hour & 45-min offsets, `10:00–14:00` with small solar, `basis: 'disputed'`, `s.zone === null`, `unsupported-hours`, and `import-limit`.

### R-05 · `classifyVpp` classifies mandatory VPP add-on clauses as `'optional'`
- **Scope:** Interpretation (`src/interpret/vpp.ts:3-34, 39-55`)
- **Observed behaviour:**
  In `optionalOnly()`, `const optional = /\b(?:optional vpp|vpp (?:add[- ]on|...))\b/g` strips `"vpp add-on"` from arbitrary text. The negative guards only check `vpp add[- ]on is (?:required|mandatory|compulsory|not optional)` and `(?:the |our )?vpp`, missing sentences where words appear between `add-on` and `is`, or where `"a vpp"` is used. Consequently `optionalOnly()` returns `true` even though `compulsory()` on line 25 returns `true` for the same text.
- **Verified reproduction:**
  - `classifyVpp(null, [{ statement: 'VPP add-on participation is mandatory.' }])` → observed: `{ participation: 'optional', basis: 'offer-text' }`.
  - `classifyVpp(null, [{ statement: 'Customers must join a VPP add-on.' }])` → observed: `{ participation: 'optional', basis: 'offer-text' }`.
- **Impact:** Violates `DECISIONS.md#uncertain-offers-and-control` (“Treat participation as required on VPP-labelled offers unless clearly optional or specifically reviewed”). Households who decline VPP participation can be shown compulsory offers as optional.
- **Remediation:**
  Short-circuit `optionalOnly(statement)` with `if (compulsory({ statement })) return false`, and tighten the `optional` pattern so bare `"vpp add-on"` requires explicit optional/available framing rather than stripping any occurrence of `"vpp add-on"`. Add regression tests in `src/interpret/vpp.test.ts`.

### R-06 · `free4` and `anytime` bypass `interpret(detail)` pricing-basis screens in `catalogue.ts`
- **Scope:** Ingestion (`src/ingest/catalogue.ts:102-127, 360-369`)
- **Observed behaviour:**
  In `projectRecurring()`, the fallback branch for `free4` and `anytime` calls `interpret(detail)` solely for `vpp.participation`. `purchases(observation, family)` calls raw `extract(contract, 'import')` without checking `interpretation.imports.basis === 'published'`, and `resolveCredits(observation, active)` runs without checking `interpretation.exports.basis === 'published'`. Every other family adapter (`dodo`, `agl-standing`, `origin`, `radian`, `solarmax`, `zerohero`, `four4free`, `daily`, `easyev`, `evmax`, `linked`, `flow-sale`) gates on `basis === 'published'`.
- **Impact:** A `free4` or `anytime` capture with wholesale, PEA, or estimated pricing wording in `terms`/`variation`/`displayName` or `solarFeedInTariff[].description` would be projected as fixed published prices instead of being held.
- **Remediation:**
  Call `const interpretation = interpret(detail)` once in `projectRecurring`, require `interpretation.imports.basis === 'published'` inside `purchases()`, and withhold uncorrected retailer credits when `interpretation.exports.basis !== 'published'`. Add regression cases in `test/integration/ingest/catalogue.test.ts`.

### R-07 · Malformed `unitPrice` and invalid government credit dates silently degrade to `null`
- **Scope:** Ingestion (`src/ingest/credits.ts:142-149, 231-239, 255-260`)
- **Observed behaviour:**
  1. In `resolveRetailer()`, when `!decision`, `invalid` checks only `(slot.from !== undefined || slot.through !== undefined) && !original.applies`. If `slot.unitPrice` is malformed (e.g. `'-0.05'`, `'free'`, `0.05`, or `>18` decimals), `listed(slot)` returns `audPerKWh: null` and `resolveRetailer` emits `{ basis: 'listed', audPerKWh: null, applies }` (indistinguishable from a genuinely missing price) instead of `{ basis: 'unresolved', reason: 'unsupported-retailer' }`.
  2. In `resolveCredits()`, `GOVERNMENT` / `PREMIUM` slots map directly through `listed(s)` with no validity check: partial dates (`startDate` without `endDate`), inverted dates (`startDate > endDate`), or malformed dates silently become `applies: null` (indistinguishable from an undated credit), and malformed `unitPrice` becomes `audPerKWh: null`.
- **Impact:** Violates the core invariant that missing and invalid values must remain distinct and malformed date bounds must never become unbounded.
- **Remediation:**
  Include `slot.unitPrice !== undefined && original.audPerKWh === null` in `resolveRetailer`'s `invalid` check; reject/mark invalid government slots instead of emitting `applies: null` or `audPerKWh: null`. Add unit tests in `src/ingest/credits.test.ts`.

### R-08 · `buildRegionalRelease` (regional-5) silently overwrites `files[pilot.distributor]` on collision
- **Scope:** Ingestion (`src/ingest/regional-release.ts:100-145`)
- **Observed behaviour:**
  The `strategies` loop checks `if (files[distributor] || distributor === pilot?.distributor) throw Error('Duplicate regional file')` (line 113), but the `if (pilot)` block (lines 126–138) writes `files[pilot.distributor]` without checking whether `reviews` (lines 101–111) already created a file for that distributor. Because `captures()` already removed the review's keys from `pending`, the review file is silently overwritten and lost.
- **Remediation:**
  Add `if (files[pilot.distributor]) throw Error('Duplicate regional file')` before line 127 and add a test in `src/ingest/regional-release.test.ts`.

### R-09 · `storage.ts` `wh()` rounds up in float64 at `>= 16.384 kWh`, overstating `aboveReserveWh` and contradicting `meetsMinimum: false`
- **Scope:** Simulation & Comparison (`src/dispatch/storage.ts:19-22, 45-53`, `src/comparison/compare.ts:69-77`)
- **Observed behaviour:**
  `wh(units)` converts BigInt state via `Number(units / scale) + Number(((units % scale) * 10n ** 12n) / scale) / 1e12`. For any battery state `>= 16384 Wh` (including Enket's default `32000 Wh` battery), IEEE-754 float64 half-ULP is `~1.819e-12 > 1e-12`. When the remainder floors to `0.999999999999`, float64 addition rounds **up** to the next whole Wh. `compare.ts:76` then computes `Math.floor(stored - home.battery.reserveWh)` from that rounded float.
- **Verified reproduction:**
  `const s = storage({ usableWh: 32000, reserveWh: 2000, chargeEfficiency: 0.999999999999, dischargeEfficiency: 1 }, 16384); s.step(1, 0); s.finish(16385)`:
  - Observed: `step()` returns `16385`, `finish(16385)` returns `{ minimumBatteryWh: 16384, finalBatteryWh: 16385, meetsMinimum: false }`.
  - Expected: Exact whole-Wh floor is `16384` (not `16385`), `aboveReserveWh` is `14384`, and `finalBatteryWh` cannot equal `terminalMinimumWh` when `meetsMinimum` is `false`.
- **Remediation:**
  Expose exact integer whole-Wh floor (`Number(current / scale)`) from `storage.ts` for `compare.ts:evening()` rather than flooring display floats. Clamp `wh(units)` when `units % scale !== 0n` so it never rounds up to `Number(units / scale) + 1` (e.g., use 9 fractional digits or clamp below the next integer). Add a regression test in `src/dispatch/storage.test.ts`.

### R-10 · `storage.ts` `step()` accepts negative inputs/outputs and `room()` overflows on tiny efficiencies
- **Scope:** Simulation (`src/dispatch/storage.ts:25-43`, `src/profile.ts:13`)
- **Observed behaviour:**
  1. `step(input, output)` checks bounds on `current` and `(input && output)`, but never checks `input < 0 || output < 0` or integer safety.
  2. `room()` returns `Number(left / up)` without clamping to `Number.MAX_SAFE_INTEGER`. Because `profile.ts:13` permits any positive efficiency `<= 1`, `chargeEfficiency: 5e-324` produces `room() === Infinity` (and values where `left / up > 2^53` lose integer precision and can round up).
- **Verified reproduction:**
  - `storage({ usableWh: 32000, reserveWh: 2000, chargeEfficiency: 0.95, dischargeEfficiency: 0.95 }, 5000).step(0, -100)` → silently returns `5105.263157894736` (creating energy from negative discharge).
  - `storage({ usableWh: 32000, reserveWh: 0, chargeEfficiency: 5e-324, dischargeEfficiency: 1 }, 0).room()` → returns `Infinity`, crashing `step()` with `RangeError`.
- **Remediation:**
  In `step()`, reject `!Number.isSafeInteger(input) || !Number.isSafeInteger(output) || input < 0 || output < 0`. In `room()` (and `available()`), cap `BigInt` results at `BigInt(Number.MAX_SAFE_INTEGER)` before `Number(...)`. Add boundary tests in `src/dispatch/storage.test.ts`.

### R-11 · `test/static-refresh.mjs` (`staticVisits`) skips Node parity on every failed refresh
- **Scope:** Test Infrastructure (`test/static-refresh.mjs:73-74`; callers `test/reset.mjs:96`, `test/australia.mjs:15, 57`, `test/helpers/portability.ts:87`)
- **Observed behaviour:**
  ```js
  if (refresh && !result.failed) await local.refresh(query.home.postcode, choice)
  if (!result.failed) assert.deepEqual(result, local.compare(query, choice))
  ```
  Whenever Chromium returns `{ failed: true }`, Node's `local.refresh(...)` is **never called**. Node never executes the rejection or previous-state-retention path in `checkStatic`, `checkReset`, or `mixedUpdates`.
- **Impact:** A divergence where Node accepts an invalid replacement that Chromium rejects (or corrupts in-memory state on error) passes `test:browser` silently.
- **Remediation:**
  When `refresh && result.failed`, assert `await assert.rejects(local.refresh(query.home.postcode, choice))`.

### R-12 · `test/bundle.ts` builds `src/national/worker.ts` as ESM, but `test/static-refresh.mjs` loads it as a classic Worker
- **Scope:** Test Infrastructure (`test/bundle.ts:14`, `test/static-refresh.mjs:59`)
- **Observed behaviour:**
  `browserBundle('src/national/worker.ts')` uses `format: 'esm'` (`entry.startsWith('src/')`), while `staticVisits` constructs `new Worker('/worker.js')` without `{ type: 'module' }`. This only works today because `worker.ts` happens to have no `export` statements; adding any export breaks `test:browser` with a syntax error.
- **Remediation:**
  Pass `{ type: 'module' }` when loading ESM worker bundles in `staticVisits` (or explicitly pass `format` to `browserBundle` so worker bundles match how they are instantiated).

---

## Medium-Severity Findings

### R-13 · `src/national/terms.ts` and `regions.ts` do not validate `from` for Victorian `midday-power-saver`, and `regions.ts` hardcodes `'2027-01-01'`
- **Scope:** Production National Engine (`src/national/terms.ts:119-121`, `src/national/regions.ts:69-94`)
- **Observed behaviour:**
  1. For `basis === 'midday-power-saver'`, `terms.ts:120` checks `r.until === '14:00' && r.clock === 'AEST'` but does not constrain `r.from` (so `'10:00'` or `'12:00'` passes), and `regions.ts:69-81` does not check `r.from` either; `timer.ts:17` then silently overwrites the entitlement window to `11:00–14:00 LOCAL`.
  2. `regions.ts:89-93` hardcodes `'2027-01-01'` when calling `solarSharerReference(...)` to validate `r.from` and `r.until`, tying national schema validation to the 2026–27 determination window.
- **Remediation:**
  Validate `r.from === '11:00'` (or document why `10:00`/`12:00` is valid for Victorian standing listings) and document or parameterize the determination reference date ahead of the 1 July 2027 rollover.

### R-14 · `src/national/compare.ts` gaps: unwired `keptKeys`, blocked pins excluded from `exportPair`, and secondary sort order
- **Scope:** Production National Engine (`src/national/compare.ts:117-153`)
- **Observed behaviour:**
  1. `q.keptKeys` is accepted in `request.ts`, tracked in `saved.kept` and `filters.retained`, but has **no effect** on `display` or selection (unlike `src/home/filters.ts`).
  2. `comparable` filters `!r.blocked`, which excludes a household's pinned current plan if `enrolment` is `'closed'` or `'disputed'` or if the household declines VPP/control on their current plan—preventing `exportPair: [currentPlanKey, alternativeKey]` even though `reference()` computes `savingsAUD` against that exact pin.
  3. `order()` returns `0` on ties for `sort: 'retailer'` (same endpoint), `sort: 'annual' | 'summer' | 'winter'` (equal cost), falling back to raw projection order instead of deterministic secondary sorting (`name`, then `endpoint`, matching `design/README.md`).
- **Remediation:**
  Either wire `keptKeys` into national display/grouping or explicitly document its P12a/P12b contract; allow an indicative pinned reference in `curves()` when explicitly requested via `exportPair`; add deterministic secondary sort tie-breakers in `order()`.

### R-15 · `strategy.ts` sets `priceBasis: 'held-import-limit'` even when `moveAppliances` and `spareSolar` return non-null prices; `terms.ts` shoulder comment is misleading
- **Scope:** Production National Engine (`src/national/strategy.ts:34-68`, `src/national/terms.ts:39-40`, `src/national/purchases.ts:16, 21-25`)
- **Observed behaviour:**
  1. With `importLimitKW: 1` and default `eveningKWh: 8`, `evaluateStrategy()` sets `unchangedAUD: null` and `priceBasis: 'held-import-limit'`, while simultaneously returning `moveAppliances.purchasesAUD: '4.8'` and `spareSolar.purchasesAUD: '3.234'` (and admitting the plan into `dailyOrder.shifted`).
  2. `src/national/terms.ts:40` comments `// A separate shoulder price covers optional top-ups.`, yet `purchases.ts:21-25` (`paidRefill`) only considers 2-hour overnight `night` top-ups and uses `r.imports.shoulder` solely for the 11:00–12:00 hour before a `12:00` free window.
- **Remediation:**
  Clarify `priceBasis` (e.g., keep `'indicative-including-supply-and-gst'` when at least one routine is priced, or label the per-routine hold separately) and align the `terms.ts` comment with `purchases.ts` (or implement daytime shoulder refills in P12a if needed to hit the ±$50 modelling target against AGL Battery Rewards / Free 4 / Dodo).

### R-16 · `src/home/day.ts` and `src/home/solarmax.ts` overwrite `'unknown-excess'` as `'daily-tier-unconfirmed'`
- **Scope:** Legacy Home Engine (`src/home/day.ts:322-347`, `src/home/solarmax.ts:45-56, 87-95`)
- **Observed behaviour:**
  Both `middayAllocation` (`day.ts:346`) and `solarMaxDay` (`solarmax.ts:94`) map **any** `sharedWindow()` hold to `'daily-tier-unconfirmed'`. Under `terms.ts` (which permits any positive integer `listedDailyKWh`), a confirmed tier smaller than midday house load returns `{ hold: 'unknown-excess' }` from `sharedWindow()` and gets mislabelled as `'daily-tier-unconfirmed'`. Meanwhile, `solarmax.ts:45-56` (`importsFor`) contains dead excess-pricing logic that `solarMaxDay` can never reach.
- **Remediation:**
  Only remap `'missing-fair-use'` to `'daily-tier-unconfirmed'`; preserve `'unknown-excess'` or price excess via `freeWindow.excessAUDPerKWh` consistently across `dodo`, `four4free`, and `solarmax`. Add unit tests in `src/home/day.test.ts` and `src/home/solarmax.test.ts`.

### R-17 · `stageEdition` can stage unopenable editions; `readObject` checks `objectLimit` after full file read; `update.ts` uses non-fatal UTF-8
- **Scope:** National Edition Pipeline (`src/ingest/edition.ts:18-21, 39-45`, `src/ingest/update.ts:11`, `src/ingest/store.ts:52-57`)
- **Observed behaviour:**
  1. `stageEdition` writes objects without checking `objectLimit` (4 MiB) or cross-network key uniqueness (`openEdition` checks both at lines 19 and 31), allowing `build` to succeed on an edition that `validate`/`openEdition` immediately rejects.
  2. `readObject` calls `read(root, id)` (full `readFileSync`) before checking `bytes.length > objectLimit`.
  3. `update.ts:11` reads edition JSON with non-fatal `readFileSync(path, 'utf8')`, silently replacing invalid UTF-8 bytes with `\uFFFD` before staging.
- **Remediation:**
  Add `maxBytes` (checked via `statSync` before `readFileSync`) to `store.ts:read`; reopen/verify via `openEdition` (or run the cross-network key & size checks) inside `stageEdition`; use fatal `TextDecoder('utf-8', { fatal: true, ignoreBOM: true })` in `update.ts:json`.

### R-18 · `candidate.ts` (regional-5) decodes snapshots with non-fatal UTF-8 and omits `objectLimit`
- **Scope:** Ingestion (`src/ingest/candidate.ts:73-81`)
- **Observed behaviour:**
  `read(root, id).toString()` silently turns invalid UTF-8 (e.g. `0xFF` in `attribution`) into `\uFFFD`, passing `canonical(content) === raw` on the server while `src/static.ts` rejects it in the browser. Also omits the 4 MiB `objectLimit` check.
- **Remediation:**
  Decode with fatal `TextDecoder` and enforce `objectLimit`, matching `edition.ts:readObject`.

### R-19 · Locale-dependent sort in `snapshot.ts`, unbounded HTTP reads/pagination, permissive `Retry-After` parsing, and partial-refresh notice clearing
- **Scope:** Ingestion (`src/ingest/snapshot.ts:87-111, 143, 226`, `src/ingest/source.ts:62, 77-82, 132, 160`)
- **Observed behaviour:**
  1. `snapshot.ts:143`: `plans.sort((a, b) => a.id.localeCompare(b.id))` makes snapshot SHA-256 digests depend on host locale (unlike `src/canonical.ts`).
  2. `source.ts:62` buffers `response.arrayBuffer()` with no byte cap, and `snapshot.ts:89-99` has no cap on `totalPages`.
  3. `source.ts:77-82`: `Date.parse(header)` in V8 parses bogus strings like `"-5"` or `"bogus 1"` into valid past dates rather than `NaN`, falling back to `minimum` instead of throwing `'Retry deferred'`.
  4. `source.ts:160`: `decodeResponse` does not verify the parsed JSON is a non-null plain object (causing raw `TypeError` on `JSON.parse('null')`).
  5. `snapshot.ts:226`: refreshing a subset of endpoints still clears `withdrawn` and `reclassified` on all untouched retailers in the new snapshot (previously noted in `audit/pre-p12.md`).
- **Remediation:**
  Use deterministic code-unit sort in `snapshot.ts:143`; add streaming byte limit and max `totalPages` guard; validate RFC 9110 HTTP-date format before `Date.parse`; guard `decodeResponse` against non-objects; consider preserving or explicitly surfacing untouched-retailer withdrawal status in `snapshot.ts`.

### R-20 · `regional.ts` hashes `prices` in raw source order; `bands.ts` masks `null` tariff lists and allows `startTime: '24:00'`; `rules.ts` minor fail-open cases
- **Scope:** Ingestion & Interpretation (`src/ingest/regional.ts:45-76`, `src/interpret/bands.ts:5-13, 95`, `src/interpret/rules.ts:34, 119-126, 241-243`, `src/ingest/credits.ts:240, 250-252`)
- **Observed behaviour:**
  1. `regional.ts:68`: `prices` is collected in raw source order before `periods`/`timeOfUseRates` are normalized (line 74), so harmless period reordering on multi-period tariffs falsely triggers `'conflict'`.
  2. `bands.ts:95`: `c[key] ?? []` masks `{ solarFeedInTariff: null }` as an empty array with zero issues; `bands.ts:8` accepts `startTime: '24:00'`.
  3. `rules.ts:34`: Flow Power checks `detail['type'] === 'MARKET'` (fails open to `'published'` if `type` is omitted) rather than `detail['type'] !== 'STANDING'`. Line 120 uses `else if` between `'event'` and `'premium-export'`, so a single text mentioning both drops `'premium-export'`. Line 241 marks `freeImport` as `'listed'` even when `contract.timeZone` is missing/unsupported.
  4. `credits.ts:250-252`: `inspectCredit` checks duplicate *decisions* (`matches.length > 1`), not duplicate target scopes within a single `CreditCorrection`.
- **Remediation:**
  Sort/key `prices` by normalized band identity in `regional.ts`; change `?? []` to `=== undefined ? [] : c[key]` and disallow `'24:00'` in `startTime` in `bands.ts`; tighten `rules.ts` lines 34, 120, 241; reject duplicate target scopes within a single decision in `credits.ts`.

### R-21 · `src/components/flat.ts` throws unhandled `ZodError` on non-whole-minute timestamps and `SyntaxError` on corrupt register JSON
- **Scope:** Components (`src/components/flat.ts:30-37, 204-215, 283`)
- **Observed behaviour:**
  `flat.ts` parses `start`/`end` with `z.iso.datetime()` (allowing seconds) and passes them straight to `compileSchedule` (`billingRange.parse`), crashing with `ZodError` instead of returning a structured hold like `timed.ts:273` and `exports.ts:165`. Similarly, `checkCachedFlat` calls `JSON.parse` without `try/catch`.
- **Remediation:**
  Validate `{ start, end, timeZone }` via `billingRange.safeParse(...)` and return `stop('incomplete-trace')`; wrap `JSON.parse` in `checkCachedFlat` to return `null` on syntax error.

### R-22 · `billing/schedule.ts` leaves partial segments on blocked sides; `opportunities/compare.ts` and `comparison/windows.ts` edge holds; `flows.ts` conflicting mode
- **Scope:** Billing, Dispatch & Opportunities (`src/billing/schedule.ts:274-303`, `src/opportunities/day.ts:119-160`, `src/opportunities/compare.ts:25-40`, `src/comparison/windows.ts:117-123`, `src/dispatch/flows.ts:30-45, 88-121`)
- **Observed behaviour:**
  1. `schedule.ts:274-303`: when a mid-day gap/overlap blocks a side, earlier segments remain priced on `schedule.segments`, leaking partial `windows`/`minutes` into `assessDay()` alongside `status: 'needs-confirmation'`.
  2. `opportunities/compare.ts:25-40`: `windowSaving` checks `houseImportW === null || dailyWh === null` before `minutes === 0`, falsely holding comparisons on offers with zero free minutes.
  3. `comparison/windows.ts:120`: benefit exclusion checks `p?.startsWith(b.path + '/')` without `p === b.path`.
  4. `dispatch/flows.ts:88-121`: exported `createPlant().step()` crashes with `Interval energy invariant failed` if both `mode.target` and `mode.keep` are non-null on a zero-load/zero-solar interval, and asserts `site.totalInverterW!` / `site.importLimitW!` without boundary checks.
- **Remediation:**
  Disable `canPrice[side]` and clear prior segments for that side on a lookup blocker (or zero out `windows`/`minutes` when held in `day.ts`); return `0n` early on `minutes === 0` in `windowSaving`; match `p === b.path || p?.startsWith(b.path + '/')`; enforce mutual exclusion in `createPlant` `Mode`.

### R-23 · Midnight-DST IANA zones break complete-day checks; `report/files.ts` lacks object key-count cap
- **Scope:** Billing / Profile / Report (`src/profile.ts:5-12`, `src/billing/schedule.ts:317`, `src/billing/blocks.ts:81-83`, `src/opportunities/window.ts:73-74`, `src/comparison/compare.ts:47-48`, `src/report/files.ts:44-47, 103-116`, `src/comparison/scenarios.ts:53-55`)
- **Observed behaviour:**
  1. `profile.ts` permits any valid IANA time zone, but complete-day detection hardcodes `startMinute === 0` / `endMinute === 1440`, which fails on non-Australian midnight-DST zones (`America/Havana`, `America/Santiago`). (Australian zones transition at 01:30–03:00 and are unaffected.) Also `src/calendar.ts:34` returns `'00:00'` rather than `'24:00'` if a window ends at `24:00` local time—important to fix before P12a expands `localWindow` to evening/night bands.
  2. `report/files.ts:checkCollections` bounds depth (`<= 24`) and arrays (`<= 4096`), but not object key counts (an 8 MB payload can hold ~600k keys); `scenario.provenance` and `day.label` have no `.max(1024)` cap.
  3. `scenarios.ts:incompatibleInputs` treats `>18`-decimal `terminalValueAUDPerKWh` as `null` via `priceUnits(...)`.
- **Remediation:**
  Detect complete-day boundaries via civil-date change at `start - 1`/`end`; handle `24:00` end times in `calendar.ts:localWindow`; cap object key counts and string lengths in `report/files.ts`; throw on `priceUnits(...) === null` in `incompatibleInputs`.

### R-24 · Prototype `design/guide.js` and `design/household.html` correctness and accessibility bugs
- **Scope:** Prototype Frontend (`design/guide.js:36, 73-94, 129-146`, `design/household.html:732-733, 1051-1071, 1471-1476, 1720, 2274, 2581-2585`)
  *(Note: `ROADMAP.md` freezes feature growth on the prototype and replaces it in P12b; treat these as items to avoid porting into P12b and optionally patch if the prototype remains used during P12a/P12c.)*
- **Observed behaviour:**
  1. `guide.js:83-94`: `worthwhile`/`sold` checks only first-tier `saleRate`, ignoring `tier.tail`; `SolarMax` omits `exportTier: { kWh: 30, tail: 5 }`; negative custom `fit`/`sale` inputs (`min="0"` omitted) fail `saleRate > Math.max(0, base)`.
  2. `guide.js:129-146`: early returns omit keys (`supply` omitted on `p.variable`, hiding Flow Power's known `$2.50/day` supply row in `breakdown()`; `discount`/`reward` omitted on `limit?.kWh === null`).
  3. `guide.js:36`: `6 - grid` is unclamped (negative `room` if `heat > 5`); `household.html:1720, 2274` check only `s.solar > p.solarCreditLimit`, omitting `s.inverter`.
  4. `household.html:2581-2585`: unstarring a retained (`Kept ·`) plan with no active filters falls back to focusing hidden `$('clear')`, dropping keyboard focus to `<body>`. Also 6 simultaneous `aria-live="polite"` regions rewrite on every slider tick, `<div id="graph" role="slider">` nests `<svg role="img">`, results jump from `<h1>` to `<h3>`, and external links lack `target="_blank" rel="noopener noreferrer"`.

### R-25 · Legacy `src/home/*` minor validation and expiry gaps
- **Scope:** Legacy Home Engine (`src/home/season.ts:290-329`, `src/home/rollover.ts:61`, `src/home/strategy-region.ts:16`, `src/home/validity.ts:27`)
- **Observed behaviour:**
  1. `season.ts`: Dodo annual totals do not check whether the regulated `solarSharerWindow` uplift (ending `2027-06-30`) expires before day 365 when `listedDailyKWh < 24`.
  2. `rollover.ts:61`: `standingTargets` skips SA `dodo` (`family === 'dodo'`), preventing successor attachment and `regulation[key]` reporting for SA Dodo standing offers.
  3. `strategy-region.ts:16`: uses mutating `.trim()` and allows `\r`/`\n` in `name` (unlike `regional-review.ts:8-13`).
  4. `validity.ts:27`: `sources[key]` lacks `Object.hasOwn(sources, key)` (safe via digest keys in `regions.ts`, fragile on direct calls).

### R-26 · Missing high-value tests in `src/national/*.test.ts`, `src/static.test.ts`, and `src/national/worker.ts`
- **Scope:** Tests (`src/national/*.test.ts`, `src/static.test.ts`, `test/reset.mjs`)
- **Observed gaps:**
  - **`src/national/worker.ts` (36% Node line coverage):** No tests for pre-load `refresh: false`, invalid `HomeRequest` asserting strictly `{ failed: true }` with zero household data/diagnostic leakage, malformed `event.data`, or `refresh: false` cancelling an in-flight `refresh: true`. Also `test/reset.mjs:42-43` (`rapidMove`) calls `old.abort()` without flushing a subsequent worker round-trip before asserting `replies.length === 1`.
  - **`src/national/regions.test.ts:60`:** `assert.rejects(build(change()))` checks neither error class nor message across all 9 negative cases; misses malformed JSON, non-canonical JSON with matching digest, and `__proto__` keys.
  - **`src/static.test.ts`:** Misses malformed JSON, non-200 HTTP status, pointer sequence downgrade, conflicting same-sequence pointer, and broken `previous` snapshot link.
  - **Narrow unit suites:** `sales.test.ts` (1 test, 16 LOC), `crossover.test.ts` (1 test, 26 LOC), `request.test.ts` (2 tests, 24 LOC), `day.test.ts` (2 tests, 23 LOC), `timer.test.ts` (2 tests, 39 LOC — **75.68% branch coverage**), `shift.test.ts` (2 tests, 31 LOC). Missing DST dates, exact efficiency-threshold equalities (`night * 400n === peak * 361n`, `tail * 361n === direct * 400n`), all `sort` modes, `supplyAUD: null`, `controlledLoad: true`, `offer-end`, and payment discounts.

### R-27 · Browser & prototype harness hygiene (`test/browser.mjs`, `test/plan-comparison.mjs`, `test/static-refresh.mjs`)
- **Scope:** Test Harnesses (`test/static-refresh.mjs:69`, `test/browser.mjs:746-763`, `test/plan-comparison.mjs:19, 261, 431, 460, 684, 751, 949-957, 1400-1455`)
- **Observed behaviour:**
  - `test/static-refresh.mjs:69` does not `clearTimeout(timer)` on `worker.onerror` and discards `e.message`/`e.lineno`.
  - `test/browser.mjs:752-763` never clears its 15 s timeout, terminates blob `Worker`s, or calls `URL.revokeObjectURL(url)`.
  - `test/plan-comparison.mjs` has self-referential checks (`testDiscount` L949–957 reads `gross` from `guide.cost`, L684/751 read `daytimeKWh` from `guide.day` without pinning independent values), broad container regexes (`matches('#rows', /\$3\.45/)`), and an animation race in `Expanded comparison layout` (L1400–1455 measures `#ranges` immediately under `reducedMotion: 'no-preference'` against a 0.24 s CSS transition).

---

## Low-Severity & Nit Findings

1. **`src/national/worker.ts` protocol readiness (pre-P12b):** Still lacks per-request IDs and typed error categories (invalid input vs network failure vs unrefreshed state), collapsing every throw to `{ failed: true }` (previously flagged in `audit/pre-p12.md`).
2. **`src/static.ts:138-155` redundant re-download & validation asymmetry:** Refreshing an unchanged edition (`sequence === current.sequence`) re-fetches and re-hashes both the snapshot and regional file; `compare()` skips `request.parse(input)` when `clockBehind: true` or `route.status !== 'available'`, so invalid inputs silently return `result: null` instead of throwing.
3. **`src/ingest/release.ts:124` + `src/ingest/update.ts:47` emergency rollback vs stale evidence:** `checkTime` and `checkEvidence` run unconditionally on `rollback`, which blocks rolling back to a predecessor whose 7-day observation window or `reviewAfter` has just elapsed. Confirm whether this fail-closed behavior is intended operationally.
4. **`src/ingest/store.ts:61-73, 107-135` lock cleanup and retention scope:** `exclusive` calls `rmdirSync(dir)` unconditionally in `finally` (masking `fn()`'s error if the lock dir disappeared); `mkdirSync(dir)` omits `mode: 0o700`; `retention` only scans `['', 'objects', 'approved']` and misses staging leftovers under `site/v1/`, `receipts/`, `reports/`, and `diagnostic.json.*`.
5. **Adapter throw-vs-hold inconsistencies (`src/ingest/`):** `windows.ts:203-224` (`globirdImports` accepts `'-0.00'` and `>18`-decimal rates that crash `catalogue.parse`), `evmax.ts:55` (throws on `startDate > endDate` instead of holding `applies: null`), `radian.ts:62-84` (omits `Number(tail.unitPrice) > 0`), `catalogue.ts:81, 117-121` (`anytime` skips `issues` check; `hourlyPrices` skips `window.days.length === 7`).
6. **`src/offer.ts:199-213`:** Empty `meteringCharges: []` holds `total`, whereas empty `fees: []`, `controlledLoad: []`, and `greenPowerCharges: []` are skipped.
7. **`src/billing/schedule.ts:109-111` & `src/components/decisions.ts:138-140`:** Under `windowEnd: 'inclusive'`, a 24-hour wrap (`22:00–21:59`) trips `start === end`; exported `verifyRecords` does not guard `Date.parse(...)` against `NaN` on direct calls.
8. **`src/home/adjusted.ts:43-44` & `src/home/crossover.ts:132-145`:** `adjusted.ts` uses truthiness (`w?.hourlyKWh ? ...`) instead of `!= null`; direct `exportCurve(..., 'maximise-earnings')` discards truncated curves when a tail rate is missing.
9. **`test/integration/engine/boundary.test.ts:43-44`:** Calls `browserBundle(entry)` twice per national entry point; returning `{ text }` from `checkBundle` halves build time.
10. **Prototype polish (`design/household.html`):** Hardcoded `'free4'` checks in `displayName`/`drawCurve`, `.credit` styling on `-0.5 < value < 0` cents formatted as `"$0.00"`, unguarded `getScreenCTM().inverse()`, `#browse label { font-size: 0 }` hiding `"Sort by"` on phones, and raw `innerHTML` interpolation of catalogue fields (safe only while hardcoded; must not carry over to P12b).

---

## Readability, Maintainability & Architecture Review

### JSDoc & Linting Compliance
- **JSDoc:** 100% of exported production functions and callable constants across `src/` have JSDoc at their definitions. Minor additions worth making: document thrown errors and ISO UTC units on `edition.ts:preserveNotices` and `update.ts:recheck`, and document non-null site preconditions on `dispatch/flows.ts:createPlant`.
- **Type-aware linting (`DECISIONS.md#static-checks`):** `DECISIONS.md` already proposes trialling `oxlint-tsgolint`. That would directly catch issues like `adjusted.ts:43` truthiness checks and unawaited promises.

### Decoupling `src/national/` from `src/home/`
`src/home/solar-sharer.ts` is the **sole file** in `src/home/` imported by `src/national/` (`src/national/regions.ts:4`, `src/national/timer.ts:3`). Moving `src/home/solar-sharer.ts` (and its test) to `src/solar-sharer.ts` completely decouples the production national engine from the frozen pilot and `regional-5` compatibility tree, simplifying future retirement of `src/home/` after P12b.

### Complexity, Length & Nesting Hotspots (`AGENTS.md#readability`)
While `npm run review:readability` (Oxlint complexity threshold 20) reports 0 warnings, several production functions exceed the `AGENTS.md` judgment prompts (~50 lines, complexity >15, nesting >3):

| File | Function / Area | Lines | Observation |
| --- | --- | ---: | --- |
| `src/home/terms.ts` | Entire module | 999 | Monolithic 16-family schema file (frozen pilot; split only if touched) |
| `src/components/timed.ts` | `rehearseTimed` / `supported` | 116 | 14-clause compound condition in `supported` |
| `src/interpret/rules.ts` | `interpret` / `pricing` / `claims` | 111 / 52 / 37 | Complexity ~22 in `interpret`; 4-level nesting in `claims` |
| `src/home/dated.ts` | `datedResult` / `splitHold` | 105 / 15 | 5-family inline dispatch; 10 sequential `if`s in `splitHold` |
| `src/components/exports.ts` | `rehearseExports` / `supported` | 104 | 16-clause compound condition in `supported` |
| `src/ingest/regional-release.ts` | `buildRegionalRelease` | 93 | Builds 3 file shapes with nested closures |
| `src/ingest/catalogue.ts` | `project` / `projectDated` | 93 / 51 | High branch count; ternaries inside `if` conditions |
| `src/offer.ts` | `normalise` | 92 | Dense normalization pass |
| `src/ingest/linked.ts` | `linkedTerms` / `linkedImports` | 92 / 28 | Nested ternaries and 13-branch condition |
| `src/dispatch/run.ts` | `dispatch` | 91 | Long orchestration function |
| `src/billing/schedule.ts` | `compileSchedule` | 90 | 4 nesting levels |
| `src/billing/blocks.ts` | `direction` | 85 | 4 nesting levels |
| `src/dispatch/flows.ts` | `simulate` / `step` | 82 / 78 | Multi-mode interval dispatch |
| `src/opportunities/day.ts` | `assessDay` | 81 | Mixed validation and allocation |
| `src/ingest/snapshot.ts` | `collect` / `verify` | 69 / 29 | 4-level nesting in `verify` |
| `src/ingest/update.ts` | `updateCommand` | 20 | Dense fall-through dispatch (clearer as `switch (action)`) |

### Non-Null Assertions (`!`) & Positional Booleans
A scan found **271 non-null assertions** in production `src/`. Most are schema-guarded `priceUnits(...)!` calls (centralized cleanly as `rate()` in `src/national/day.ts`, repeated inline across `src/home/` and `src/components/`). The few genuinely fragile assertions to replace are:
- `src/ingest/credits.ts:240` (`decision.targets.find(...)!` — vulnerable to duplicate target scopes in one decision)
- `src/ingest/managed.ts:73` (`selected[i]!` — assumes positional alignment between `pilot.versions` and filtered `rows`; match by key/planId)
- `src/dispatch/flows.ts:44-45` (`site.totalInverterW!`, `site.importLimitW!` — unvalidated on exported `createPlant`)
- `src/home/day.ts:150` (`sun[...][month]!` — unguarded on direct calls with out-of-range `month`)
- `src/home/crossover.ts:162-218` (8 assertions assuming `comparableKeys` all exist in `rows`)
- Positional booleans to convert to named options when touched: `standingCredit(o, active, published)` (`src/ingest/credits.ts:261`) and `reviewStatus(root, scope, stale, now)` (`src/ingest/review.ts:133`).

---

## Coverage Gaps Summary (from `npm run test:coverage`)

Aggregate coverage is high (98.96% lines, 96.50% branches), but specific high-risk production files and colocated boundaries have meaningful gaps:

| Production File | Line % | Branch % | Risk / Missing Coverage |
| --- | ---: | ---: | --- |
| `src/ingest/cli.ts` | 0.00% | 100.00% | Zero process-level CLI argument/routing tests |
| `src/national/worker.ts` | 36.00% | 100.00% | Tested in Chromium only; missing error/privacy/offline-cancel cases (`R-26`) |
| `src/ingest/managed.ts` | 79.21% | 86.36% | `managedRegion` (L142–178) has zero tests anywhere |
| `src/ingest/publish.ts` | 83.33% | 86.21% | Main CLI entry and error exit path untested |
| `src/national/timer.ts` | 98.89% | **75.68%** | Lowest branch coverage in `src/national/` (`R-04`, `R-26`) |
| `src/interpret/inspect.ts` | 97.92% | 80.00% | Error/fallback branches |
| `src/ingest/candidate.ts` | 100.00% | 80.77% | Invalid UTF-8, non-canonical snapshot, `creditReviews`, `pilot.quote` |
| `src/ingest/snapshot.ts` | 100.00% | 84.48% | Pagination/retry/reclassification edge branches |
| `src/comparison/window-evidence.ts` | 100.00% | 85.71% | No colocated test file (`localMinute` 12am/12pm, non-integer Wh) |
| `src/national/crossover.ts` | 96.70% | 91.11% | Exact-bend tie lines 43–45 uncovered; flat-tie bug (`R-03`) |

Additional modules lacking colocated `*.test.ts` suites (covered only via integration tests): `src/billing/clock.ts`, `src/eligibility.ts`, `src/opportunities/window.ts`, `src/interpret/preferences.ts`, `src/interpret/participation-reviews.ts`, and 10 files in `src/home/` (notably `dated.ts`, `linked.ts`, `recurring.ts`, `catalogue.ts`).

---

## Recommended Remediation Order (For the Implementation Agent)

Per `AGENTS.md`, keep behaviour-changing bug fixes separate from behaviour-preserving refactors, verify each milestone with `npm run check`, `npm run test:coverage`, `npm run test:browser`, and the seeded timezone runs, and commit each milestone locally:

1. **Milestone 1 — Production National Engine Fixes (`R-01`, `R-02`, `R-03`, `R-04`, `R-13`, `R-14`, `R-15`):**
   Fix `compare.ts` excluded-plan sorting/seasonal holds, `access.ts` default-reserve exclusion, `crossover.ts` flat-tie crossing + `scale` bloat, `timer.ts` minute-exact alignment & shoulder solar charging room, `regions.ts`/`terms.ts` Victorian `from` check, `calendar.ts` `24:00` end formatting, and `strategy.ts` `priceBasis`. Add full boundary/DST unit tests in `src/national/*.test.ts` (`R-26`).
2. **Milestone 2 — Ingestion, Edition & Interpretation Fixes (`R-05`, `R-06`, `R-07`, `R-08`, `R-17`, `R-18`, `R-19`, `R-20`):**
   Fix `vpp.ts` mandatory add-on classification, `catalogue.ts` `free4`/`anytime` `interpret()` gating, `credits.ts` malformed prices/gov dates/duplicate targets, `regional-release.ts` distributor collision, `edition.ts`/`update.ts`/`candidate.ts` `objectLimit` + fatal UTF-8 + `stageEdition` verification, `snapshot.ts` deterministic code-unit sort, `source.ts` body cap + `Retry-After` validation, `regional.ts` sorted `prices`, and `bands.ts`/`rules.ts` edge cases.
3. **Milestone 3 — Simulation, Billing, Components & Report Fixes (`R-09`, `R-10`, `R-21`, `R-22`, `R-23`):**
   Fix `storage.ts` float64 ULP `aboveReserveWh`/`wh()` rounding, negative `step()` rejection, and `room()` overflow cap; align `components/flat.ts` fail-closed validation; clear partial blocked segments in `billing/schedule.ts`; fix `opportunities/compare.ts`, `comparison/windows.ts`, `dispatch/flows.ts`, midnight-DST checks, and `report/files.ts` key-count/length caps.
4. **Milestone 4 — Browser/Test Harness Hardening (`R-11`, `R-12`, `R-26`, `R-27`):**
   Fix `staticVisits` failed-refresh Node parity and ESM worker loading; harden `src/national/worker.ts` privacy/error/offline-cancel coverage and `test/reset.mjs` `rapidMove`; fix leaked timers/workers in `test/browser.mjs` and self-referential checks/layout race in `test/plan-comparison.mjs`; add `src/ingest/managed.ts:managedRegion` and `src/ingest/cli.ts` tests.
5. **Milestone 5 — Legacy `src/home/*` Fixes & Clean Decoupling (`R-16`, `R-25`, plus `solar-sharer.ts` move):**
   Fix `home/day.ts` and `home/solarmax.ts` small-tier excess hold masking, Dodo regulatory-end annual check, `strategy-region.ts` name validation, and `validity.ts` `Object.hasOwn`. In a separate behaviour-preserving refactor commit, move `src/home/solar-sharer.ts` to `src/solar-sharer.ts` and update `test/bundle.ts`.
6. **Carry into P12a / P12b Design (`R-24`, Low #1):**
   Do not port `design/guide.js` or `design/household.html` defects into the P12b production frontend (especially tail-rate export worthwhileness, crossover flat-tie handling, keyboard focus fallback, live-region throttling, escaping, and request-ID worker protocol).
