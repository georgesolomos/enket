# Enket · Independent Frontend Review (31 December 2026)

- **Reviewed revision:** `34b2185` (`HEAD -> main`, clean working tree)
- **Scope:** Production Svelte 5 interface ([`site/`](../site/)), national worker contract ([`src/national/`](../src/national/)), Storybook parity ([`showcase/`](../showcase/)), release boundary ([`test/site/release.mjs`](../test/site/release.mjs), [`vite.config.ts`](../vite.config.ts)), and frontend test suites ([`test/site/`](../test/site/), [`test/showcase/`](../test/showcase/), [`test/helpers/`](../test/helpers/))
- **Method and limits:** Complete static inspection of all 68 production files under `site/`, the national worker and schema modules in `src/national/`, the shared Storybook wrappers in `showcase/`, and the Node and Playwright test suites. Execution of `mise` and Node commands was blocked by the review sandbox environment, so no live tests, linters, or browser runs were executed in this review; existing test claims refer to [`PROGRESS.md`](../PROGRESS.md) and source inspection only. No existing repository files were modified.

## Context and baseline

Enket is a static, account-free, browser-only comparison tool for Australian households. By design (see [privacy and transparency](../DECISIONS.md#privacy-and-transparency) and [architecture](../ARCHITECTURE.md)), there is **no backend API**: the Svelte 5 website in `site/` is already wired to the dedicated ES module worker ([`src/national/worker.ts`](../src/national/worker.ts)), which fetches immutable static `regional-7` catalogue files (`/v1/latest.json`, snapshot, and regional object by digest) and performs all postcode routing, validation, and calculation locally in memory.

At `34b2185`, P12 website integration has reached **local private preview acceptance** against a synthetic national catalogue served by [`test/site/server.ts`](../test/site/server.ts). Real catalogue distribution remains on hold pending P12 household observation and P13 coverage, rights, and hosting clearance.

Overall, the frontend codebase is unusually disciplined: zero legacy Svelte 4 syntax, only one `$effect` across the entire UI, strict TypeScript throughout, strong privacy boundaries, clean bundle isolation, and thoughtful accessibility work (44 px targets, keyboard focus management, container queries, and 320 px / 200% text reflow checks). The findings below focus on concrete bugs, edge cases that surface once real or varied `regional-7` catalogues arrive, UI/accessibility defects, readability/convention gaps, and test coverage holes for remediation by the primary implementation agent.

---

## Summary of findings

| Severity | Count | Key themes |
| --- | --- | --- |
| **High** | 6 | Broken rendering on `strategy` mixed/import-held days and scheduled tariffs (uncapped free windows, timed direct exports), unstyled out-of-landmark error and withdrawal banners, stuck failure state on revert, and unfiltered `LimitedPlans` lockout across edition changes |
| **Medium** | 11 | Incorrect grammar and raw slugs in `restrictions`, leftover `uncapped` cap state on paid bill rows, empty "For this home" section in `PlanDetails`, unmapped engine hold/check codes in `format.ts`, async `ShortlistComparison` flash and stale scroll offset, `PlanRates` zero-percent payment copy, hardcoded fictional/synthetic copy, and `site/**/*.ts` excluded from coverage enforcement |
| **Low** | 9 | Dead exports, missing unit tests on core modules, minor `SupplyChoice` busy feedback, duplicate plan names in `CatalogueNotice`, concurrent `aria-live` chatter, `index.html` favicon/referrer/noscript polish, hardcoded default constant, and Oxford comma violations |

---

## A. Correctness and edge-case bugs

### A1. [High] `LimitedOffer.svelte` renders nothing for `strategy` offers with `priceBasis: 'mixed'` or `'held-import-limit'`, and omits battery strategy routines

- **Files:** [`site/LimitedOffer.svelte`](../site/LimitedOffer.svelte#L39-L56), [`src/national/strategy.ts`](../src/national/strategy.ts#L53-L88)
- **What happens:** `evaluateStrategy` in `src/national/strategy.ts` sets `unchangedPriceBasis` to `'indicative-including-supply-and-gst' | 'held-missing-unit' | 'held-import-limit'` and sets `priceBasis` to `'mixed'` whenever any routine differs in basis (for instance, when the unchanged routine exceeds the import limit while moving 6 kWh to midday fits, or vice versa). `LimitedOffer.svelte` only handles two cases:
  1. `row.day.unchangedPriceBasis === 'held-missing-unit'`
  2. `row.day.priceBasis === 'indicative-including-supply-and-gst'`
- **Impact:**
  - If `priceBasis` is `'mixed'` or `'held-import-limit'`, **neither branch renders**. The household sees the plan heading and `"Yearly estimate unavailable · One example day only"`, with no explanation of the import limit hold or any remaining indicative routine.
  - Even when `priceBasis === 'indicative-including-supply-and-gst'`, `LimitedOffer.svelte` only renders `unchangedAUD` and `moveAppliances`. It ignores `row.day.gridRefill` and `row.day.spareSolar` computed by `evaluateStrategy`, despite P11c/P13 goals to show whether battery routines help on limited-choice tariffs.
  - Separately, in `LimitedOffer.svelte` lines 28–38 (`row.datedExamples`), if both `january` and `june` have `status === 'held'`, the `{:else}` branch still prints `"The listed hours can shift with daylight saving. Check whether you qualify for the conditional hours before setting a timer."` even though no listed or conditional hours were displayed.
  - Separately, in `LimitedOffer.svelte` lines 57–65 (`row.shift`), when `r.unit === 'missing'`, `noonAUD` and `eveningAUD` both render as `Unknown`, and `shift.signal` (`'lower-at-noon'`, `'higher-at-noon'`, `'same-price'`) is never surfaced.
- **Remediation:**
  1. Render each strategy routine (`unchanged`, `moveAppliances`, and applicable `gridRefill` / `spareSolar`) according to its own `priceBasis` rather than requiring all routines to share `row.day.priceBasis === 'indicative-including-supply-and-gst'`. Explain `held-import-limit` explicitly.
  2. Guard the dated-example footnote so it only appears when at least one example has listed hours.
  3. Surface `shift.signal` (or missing-unit explanation) for `shift` offers when amounts are withheld.
- **Test boundary:** Add unit tests for `LimitedOffer` presentation helpers (or a focused component/built-site spec with a `mixed` / `held-import-limit` strategy fixture and a `shift` offer).

### A2. [High] Scheduled tariffs (`facts.schedule`) break free-window summaries, uncapped allowances, and timed direct solar credits across the UI

- **Files:** [`site/offers.ts`](../site/offers.ts#L98-L128), [`site/offers.ts`](../site/offers.ts#L172-L184), [`site/ui/household.ts`](../site/ui/household.ts#L192-L198), [`site/ui/shortlist-lines.ts`](../site/ui/shortlist-lines.ts#L48-L56), [`site/ui/Timeline.svelte`](../site/ui/Timeline.svelte#L26-L35), [`site/routines.ts`](../site/routines.ts#L94-L102)
- **What happens:** The national schema (`src/national/terms.ts`, `src/national/schedule.ts`) explicitly supports `facts.schedule` tariffs with `allowance: 'uncapped'`, `allowance: null` (unknown), `{ firstKWh, excess }`, and time-varying `sell.periods`. Multiple UI modules assume legacy `facts.imports` / `facts.directAUDPerKWh` or drop `'uncapped'`:
  1. **Uncapped free window reported as "Unknown":** `priceBands` (`site/ui/household.ts:192`) skips setting `band.tier` when `tier === 'uncapped'`. Then `freeWindow` in `site/ui/shortlist-lines.ts:52–54` treats missing `band.tier` as `allowance = 'Unknown'`. A confirmed uncapped free window displays **"Daily allowance: Unknown"** in `ShortlistComparison`, violating Enket's core rule never to conflate a confirmed unlimited allowance with unknown terms.
  2. **Scheduled free window dropped from `Main offer` and `offerGuide`:** `freeWindow` in `site/offers.ts:124` returns `undefined` for both `tier === 'uncapped'` and `tier === null` (`if (!tier || tier === 'uncapped') return`). In addition, `offerGuide` (`site/offers.ts:173`) checks only `facts.imports?.window`, so `"Home in free hours"` is never shown for any scheduled tariff even when `summer.freeHouseKWh` and `winter.freeHouseKWh` are populated. Similarly, `incompletePicks` (`site/routines.ts:97`) only inspects `facts.imports?.window?.dailyKWh`.
  3. **Scheduled timed direct solar exports dropped from `Main offer`:** In `site/offers.ts:98`, `const direct = f.schedule && !f.schedule.sell.periods.length ? f.schedule.sell.default : f.directAUDPerKWh`. Because `terms.ts:97` requires `f.directAUDPerKWh === null` whenever `f.schedule` is present, any scheduled tariff with one or more `sell.periods` sets `direct` to `null` and silently skips the direct solar `Main offer`.
  4. **Free timeline band without `firstKWh` renders `"0¢"` instead of `"Free"`:** `Timeline.svelte:28` only shows `"Free"` when `band.tier?.firstKWh` is truthy. Uncapped or unknown-allowance free bands fall through to `0¢` (inconsistent with `PeriodRows.svelte:66` and `PriceLegend.svelte`).
  5. **Multiple free or direct sell bands in `shortlist-lines.ts`:** `freeWindow` (`shortlist-lines.ts:51`) and `featureLines` (`shortlist-lines.ts:64`) use `bands.find(...)`, so a scheduled tariff with multiple free windows or time-varying direct export periods displays only the first band (often `00:00–...`, which can be `null` or a lower off-peak rate).
- **Remediation:**
  1. Preserve `uncapped: true` (or `allowance: 'uncapped' | null | Tier`) on `PriceBand` so `Timeline.svelte`, `prices.ts` (`describePrice`), and `shortlist-lines.ts` (`freeWindow`) distinguish **No cap** from **Unknown**.
  2. Update `site/offers.ts` (`freeWindow`, `offerGuide`, `sales`) and `site/routines.ts` (`incompletePicks`) to handle scheduled `uncapped` / `null` free allowances and scheduled `sell.periods`.
  3. Show `"Free"` in `Timeline.svelte` whenever `priceStyle(band) === 'free'`, appending `{band.tier.firstKWh} kWh` when present.
- **Test boundary:** Add colocated unit tests in `test/site/offers.test.ts`, `test/showcase/shortlist-lines.test.ts`, `test/showcase/prices.test.ts`, and a new `test/site/routines.test.ts` covering scheduled tariffs with `uncapped`, `null`, and timed `sell.periods`.

### A3. [High] `App.svelte` failure banner is unstyled, sits outside `<main>` above `<EnketHeader>`, lacks a 44 px target, and gets stuck when reverting an edit

- **Files:** [`site/App.svelte`](../site/App.svelte#L62-L91), [`site/App.svelte`](../site/App.svelte#L271-L283)
- **What happens:**
  1. **Stuck `failure` state on revert:** In `App.svelte:67`, the `$effect` guard is:
     ```ts
     if (
       JSON.stringify(options) === JSON.stringify(view.results.options) &&
       !untrack(() => calculating)
     )
       return
     ```
     If an edit `A → B` fails inside `revise()` (`failure = true`, `calculating = false`), `view.results.options` remains `A`. If the household then reverts the edit back to `A`, `JSON.stringify(A) === JSON.stringify(A)` is `true` and `calculating` is `false`, so the effect returns early. `failure` stays `true` permanently—keeping the red `"The previous estimates are out of date."` alert visible and keeping `updating={true}` (which disables **Compare shortlisted plans**)—even though the displayed estimates now match `draft`.
  2. **Out-of-landmark, unstyled banners above the header:** Lines 271–283 render three banners—the `failure` alert + `<button>Try again</button>`, the unavailable shortlisted version `<p role="status">`, and the withdrawn current plan `<p role="status">`—directly inside `<div class="example">` **above `<Plans>` / `<LimitedPlans>` (and therefore above `<EnketHeader>`)**. None have CSS styling, padding, max-width, or `type="button"`. The raw `<button>Try again</button>` also lacks a 44 px minimum touch target (violating the WCAG 2.2 / Enket target-size standard enforced everywhere else).
  3. **Offline retry on `revise` failure:** Clicking that `Try again` button calls `visit(active.home, active.choice)` (which triggers a network refresh) and silently no-ops if `busy` is true.
- **Remediation:**
  1. Include `!untrack(() => failure)` in the `$effect` guard (or clear `failure = false` when `options` matches `view.results.options` again).
  2. Move the failure and withdrawal/removed-star notices inside the comparison `<main>` container (for example, alongside or inside `catalogueNotice` or a dedicated `notices` snippet passed into `ComparisonView` and `LimitedPlans`), style them consistently with Eucalyptus notice styles, and use `ActionButton` (with `type="button"` and 44 px height) for `Try again`.
- **Test boundary:** Add a Playwright test in `test/site/recovery.spec.ts` (and `test/site/access.spec.ts`) covering a worker failure during `revise()`, reverting the edit, clicking `Try again`, and verifying axe + 44 px target geometry on both the failure and withdrawal banners.

### A4. [High] `site/comparison.ts` keeps hidden filter flags active when `!editable`, which can blank out `LimitedPlans` across edition changes

- **Files:** [`site/comparison.ts`](../site/comparison.ts#L136-L143), [`site/LimitedPlans.svelte`](../site/LimitedPlans.svelte#L44-L54)
- **What happens:** In `calculate()`, when a supply has no recurring offers (`editable === false`), line 142 resets only `query.usage = 'any'`:
  ```ts
  const query = queryFor(home, options, at)
  if (!editable) query.usage = 'any'
  ```
  It does **not** reset `query.shortlistOnly`, `query.noVppOnly`, `query.freeHoursOnly`, or `query.eveningBoostOnly`. Because `saved[scope]` persists across catalogue refreshes for the same `(postcode, distributor, confirmArea)`, if a catalogue update withdraws the last recurring offer for a supply where the user had any filter active (e.g., `shortlistOnly` or `eveningBoostOnly`), `App.svelte` switches to `LimitedPlans.svelte`, which has **no filter controls and no "Show all plans" button**. `matchingKeys` becomes empty and the household is stuck on a blank page with no way to clear the filter.
- **Remediation:** When `!editable`, clear all display filters in `query` (`usage: 'any'`, `shortlistOnly: false`, `noVppOnly: false`, `freeHoursOnly: false`, `eveningBoostOnly: false`).
- **Test boundary:** Add a unit test for `calculate()` in `test/site/comparison.test.ts` verifying that `!editable` ignores all display filters while keeping `starredKeys` and `current`/`manual`.

### A5. [High] `site/offers.ts` `restrictions()` produces ungrammatical English and raw internal slugs

- **Files:** [`site/offers.ts`](../site/offers.ts#L190-L207), [`src/national/terms.ts`](../src/national/terms.ts#L39)
- **What happens:** Lines 194–197 construct equipment requirement copy with:
  ```ts
  if (exclusions.length)
    notes.push(
      'Requires ' + (exclusions.includes('battery') ? 'a ' : '') + exclusions.join(' and ') + '.',
    )
  ```
  `src/national/terms.ts:39` allows `requires` (and therefore `exclusions`) to contain any combination of `'battery'`, `'solar'`, `'no-solar'`, `'grid-charging'`, and `'stored-sales'`.
  - `['solar', 'battery']` renders **`"Requires a solar and battery."`** (only works by accident in the Adelaide fixture because that fixture lists `['battery', 'solar']` in reverse order!).
  - `['no-solar']` renders **`"Requires no-solar."`** (raw hyphenated slug).
  - `['grid-charging']` renders **`"Requires grid-charging."`** (raw slug).
  - Three or more items render `"Requires a solar and battery and stored-sales."` (chained `and`s, no commas).
  (Note: the same `'a '` prefix bug also exists in `showcase/Comparison.svelte:199`.)
- **Remediation:** Map each exclusion token to natural prose (`battery` → `'a battery'`, `solar` → `'solar'`, `no-solar` → `'no solar'`, `grid-charging` → `'grid charging'`, `stored-sales` → `'stored solar sales'`) and join with an Oxford-comma list formatter (`a, b, and c`).
- **Test boundary:** Add focused unit tests for `restrictions()` in `test/site/offers.test.ts` covering single items, `['solar', 'battery']`, `['battery', 'solar']`, `['no-solar']`, `['grid-charging']`, and 3+ items.

### A6. [High] `site/ui/PeriodRows.svelte` leaves stale `limit = 'uncapped'` on paid manual bill periods

- **Files:** [`site/ui/PeriodRows.svelte`](../site/ui/PeriodRows.svelte#L51-L52), [`site/ui/PeriodRows.svelte`](../site/ui/PeriodRows.svelte#L71-L74), [`site/ui/PeriodRows.svelte`](../site/ui/PeriodRows.svelte#L99-L125), [`site/ui/household.ts`](../site/ui/household.ts#L105-L116)
- **What happens:**
  1. In `HouseholdRateEditor`, a user adds a Buy period, enters `0` ¢/kWh (`free === true`), and chooses **No cap** (`row.limit = 'uncapped'`).
  2. The user then changes the rate to `15` ¢/kWh (`free === false`).
  3. The free-hours radio group disappears and is replaced by the `+ Add a cap` button (because `row.limit !== 'limited'`), **leaving `row.limit === 'uncapped'` hidden and uneditable** while the row is open.
  4. When the user clicks **Done**, the collapsed summary renders **`No cap`** beside the 15¢ paid rate, `rule()` submits `allowance: 'uncapped'` to the worker, and `HouseholdRateSummary.svelte:19` prints `"15¢/kWh · No cap"`. The only way for a user to clear it is to click `+ Add a cap` and then `Remove cap`.
- **Remediation:** Clear `row.limit = 'standard'` when a period's rate changes from free (`0`) to non-free (or in `rule()` / the price input handler when `row.limit === 'uncapped'` and the rate is non-zero).
- **Test boundary:** Add a unit test in `test/showcase/bill-input.test.ts` and a browser interaction case in `test/showcase/household.spec.ts` switching a `0¢` uncapped period to `15¢` and verifying `allowance` is omitted.

---

### A7. [Medium] `site/ui/PlanDetails.svelte` renders an empty `<h4>For this home</h4>` and empty `<dl>` in production for plans without a free window

- **Files:** [`site/ui/PlanDetails.svelte`](../site/ui/PlanDetails.svelte#L97-L113), [`site/offers.ts`](../site/offers.ts#L170-L188)
- **What happens:** In Storybook (`showcase/plan-guide.ts`), every fictional plan populates at least one item in `guide.household`. In the production website (`site/offers.ts:170–188`), `offerGuide()` only populates `guide.household` when `facts.imports?.window` has `freeHouseKWh` or when `home.solar && home.exportLimitKW === 0`. Consequently, for any plan without a free window (such as `Base` or `Steady` when `exportLimitKW > 0` and `annualAUD.status === 'indicative'`), `PlanDetails.svelte` renders an orphan `<h4>For this home</h4>` heading followed by an empty `<dl aria-label="For this home"></dl>`.
- **Remediation:** Either omit the `For this home` heading and `<dl>` when `!controlled && !guide.household.length && row.annualAUD.status !== 'held'`, or populate a useful household summary row in `site/offers.ts` (for example, modelled summer/winter solar exports or battery usage when applicable).
- **Test boundary:** Add a check in `test/site/offers.spec.ts` opening `Base` in the built site and verifying no empty `<dl>` or orphan `For this home` heading appears.

### A8. [Medium] `site/format.ts` is missing display mappings for several `src/national/` hold and check codes

- **Files:** [`site/format.ts`](../site/format.ts#L19-L69), [`src/national/shift.ts`](../src/national/shift.ts#L10-L20), [`src/national/access.ts`](../src/national/access.ts#L43-L47), [`src/national/compare.ts`](../src/national/compare.ts#L292), [`src/national/terms.ts`](../src/national/terms.ts#L39)
- **What happens:** `words()` falls back to `i.replaceAll('-', ' ')` for unknown keys, which produces lowercase, inconsistent phrases alongside Title-cased mapped messages:
  - `'withdrawn'` (`compare.ts` / withdrawal notices) → `"withdrawn"` (for example, `"Yearly saving unavailable · withdrawn"`).
  - `'no-reviewed-plans'` (`compare.ts:292`) → `"no reviewed plans"`.
  - `'energy-component-only'`, `'missing-unit'`, `'no-movable-load'` (`shift.ts:10–20`) → `"energy component only · missing unit"`.
  - `'closed-to-new-customers'`, `'enrolment-disputed'` (`access.ts:43–44`, shown in `PlanDetails` `Check` row) → `"closed to new customers"`, `"enrolment disputed"`.
  - `'closed'`, `'disputed'` (`access.ts:47`, in `blocks`).
  - `'no-solar'`, `'grid-charging'`, `'stored-sales'` (`terms.ts:39`, shown in `PlanDetails` `Requires` row via `words(facts.requires)` — `format.ts` maps camelCase `gridCharging` and `storedSales` but not kebab-case `grid-charging`, `stored-sales`, or `no-solar`).
  - `'missing-clock'`, `'unsupported-hours'` (`timer.ts:79, 87`, shown in `LimitedOffer.svelte:13` via `words([day.reason])`).
- **Remediation:** Add explicit mappings in `site/format.ts` for all engine hold, block, requirement, and check codes, with consistent capitalisation.
- **Test boundary:** Add a unit test in `test/site/format.test.ts` (or `test/showcase/costs.test.ts`) verifying every known engine code maps to clean household copy.

### A9. [Medium] `site/ui/ShortlistComparison.svelte`: async empty-state flash, stale horizontal scroll offset `left`, and `bind:offsetWidth` inside `{#each}`

- **Files:** [`site/ui/ShortlistComparison.svelte`](../site/ui/ShortlistComparison.svelte#L57-L71), [`site/ui/ShortlistComparison.svelte`](../site/ui/ShortlistComparison.svelte#L169-L207), [`site/ui/ShortlistComparison.svelte`](../site/ui/ShortlistComparison.svelte#L246-L253), [`site/ComparisonView.svelte`](../site/ComparisonView.svelte#L116-L122)
- **What happens:**
  1. **Async mount flash:** In `ComparisonView.svelte:116–122`, `showSelection()` sets `comparing = true` synchronously and immediately focuses `ShortlistComparison`'s heading after one `tick()`. In Storybook this works because `selection` is derived synchronously, but in the built website `selection` comes asynchronously from the worker via `App.svelte`'s `revise()`. During the worker round-trip, `ShortlistComparison` mounts with `selection === undefined`: `count` is `0`, the heading briefly says `"Compare shortlisted plans"` even for two plans (then flips to `"Head to head"`), and the entire body below the bar is blank with no loading message.
  2. **Stale `left` scroll state:** On narrow viewports, if the user scrolls horizontally (`left > 0`) on 3–4 plans and then changes `RateFilter` so `missing.length > 0` (which unmounts `.scroll`), `left` is never reset to `0`. When the user restores `All rates` and `.scroll` remounts at `scrollLeft = 0`, `left` still holds the old pixel offset until the user scrolls again, causing the indicator `Plans {start + 1}–{start + visible} of {count}` and `Previous`/`Next` disabled states to be out of sync with the actual scroll position.
  3. **`bind:offsetWidth={columnWidth}` inside `{#each}`:** Line 247 binds `offsetWidth` of every plan `<th>` column to the same single `columnWidth` `$state` variable, attaching redundant resize observers that overwrite one another. Bind `offsetWidth` only on the first plan column (or compute `columnWidth` from the table/container).
- **Remediation:**
  1. Keep `ShortlistComparison` aware of `updating` (showing a clean loading state and accurate heading from `selected.length` while `selection` is pending), or avoid flipping `comparing` until `selection` is ready while preserving focus.
  2. Reset `left = 0` whenever `viewport` remounts or `count` changes (for example, in `focusHeading()` and when `viewport` becomes `undefined`).
  3. Bind `offsetWidth` only on `i === 0` in the header `{#each}`.

### A10. [Medium] `site/ui/PlanRates.svelte` prints `"plus 0% with direct debit"` or `"0% off ... for paying on time"` when one payment discount is zero

- **Files:** [`site/ui/PlanRates.svelte`](../site/ui/PlanRates.svelte#L94-L100), [`src/national/terms.ts`](../src/national/terms.ts#L86-L89)
- **What happens:** `terms.ts` allows `payment: { onTime: 0..100, debit: 0..100 }`, so a plan with only a pay-on-time discount (`{ onTime: 5, debit: 0 }`) or only a direct-debit discount (`{ onTime: 0, debit: 5 }`) is valid. `PlanRates.svelte:97` unconditionally prints `"{onTime}% off purchases and supply for paying on time, plus {debit}% with direct debit when paid on time."` (Whereas `site/offers.ts:157` already checks `f.payment.debit`.)
- **Remediation:** Render the pay-on-time clause only when `onTime > 0` and the direct-debit clause only when `debit > 0` (handling the rare `onTime === 0 && debit > 0` case cleanly).

### A11. [Medium] `site/routines.ts` `planAdvice()` skips `solarAdvice` when winter is held, and `site/routine-costs.ts` mislabels `Custom` and `Paid top-ups` comparisons

- **Files:** [`site/routines.ts`](../site/routines.ts#L76-L89), [`site/routine-costs.ts`](https://github.com/georgesolomos/enket/blob/34b21854fa5c0d40bd264d0be84ca89917a735eddb3ddce5b2aeb7bd6fcb0cbd/site/routine-costs.ts#L10-L43)
- **What happens:**
  1. In `site/routines.ts:81–88`, `planAdvice()` checks `row.winter` first and returns `undefined` if `row.winter.netAUD.status === 'held'` (for any reason other than `unknown-excess`, such as `import-limit`). For a solar + battery home whose summer day is still indicative (or whose `exportLimitKW === 0`), `solarAdvice()` is skipped entirely.
  2. In `site/routine-costs.ts:12`, when `strategy === 'custom'`, `other` is set to `'custom'`, so `PlanDetails.svelte:144` renders two rows both labelled **`Custom`** (`Custom · selected · Evening sales` and `Custom · No evening sales`).
  3. In `site/routine-costs.ts:28–31`, for a solar home (`scenario === 'solar'`) whose plan uses `paid-refill` in winter and never uses `stored-sale`, the current routine is labelled `'Paid top-ups'` while the alternative (`set-and-forget`, which disables paid top-ups) is labelled **`'No evening sales'`**—naming the wrong action as the difference.
- **Remediation:**
  1. Check `exportLimitKW === 0` and summer-applicable `solarAdvice` even if winter is held for `import-limit`.
  2. In `routine-costs.ts`, label the custom no-sales baseline distinctly (for example, `'Custom (no sales)'` or omit the repeated `'Custom'` label), and when `scenario === 'solar'` compares a `paid-refill` plan without `stored-sale`, label the alternative `'No paid top-ups'`.
- **Test boundary:** Add `test/site/routines.test.ts` covering `planPicks`, `planAdvice`, and `routineCosts`.

### A12. [Medium] `site/offers.ts` `listedPrices()` edge case when `directAllDay` meets `sale` boundaries, and `site/ui/catalogue.ts` negative `ageMs`

- **Files:** [`site/offers.ts`](../site/offers.ts#L31-L50), [`site/ui/catalogue.ts`](../site/ui/catalogue.ts#L6-L16)
- **What happens:**
  1. In `site/offers.ts:46`, `boost: Number(sale.first) > Number(sale.tail)` currently works for legacy `f.sale` only because `terms.ts` requires `sale.tail` to be non-null; if reused for `storedWindow(f)` where `tail` can be `null`, `Number(null)` evaluates to `0` and marks unknown subsequent rates as a boost. In addition, if a future revision ever has `sale.from === '00:00'` or `sale.until === '24:00'` with `directAllDay: true`, lines 37 and 49 would emit a zero-length band (`00:00–00:00` or `24:00–24:00`). Guarding `sale.from > '00:00'` and `sale.until < '24:00'` is trivial and defensive.
  2. In `site/ui/catalogue.ts:6–16`, `catalogueAge(ageMs)` does not guard `ageMs < 0`. Although `src/freshness.ts` converts negative elapsed durations to `null`, calling `catalogueAge(-1000)` directly produces `"-1 days and -1 hours old"`. Guard with `if (ageMs === null || ageMs < 0) return 'Age unknown'`.

### A13. [Medium] `site/ComparisonView.svelte` `previousMatches` resets on `Change home`, and `site/ui/PeriodRows.svelte` focuses `From` for non-time errors

- **Files:** [`site/ComparisonView.svelte`](../site/ComparisonView.svelte#L106-L115), [`site/ui/HouseholdRateEditor.svelte`](../site/ui/HouseholdRateEditor.svelte#L50-L54), [`site/ui/PeriodRows.svelte`](../site/ui/PeriodRows.svelte#L82-L90)
- **What happens:**
  1. When a user narrows a 3-plan shortlist to 2 plans (`selected = [A, B]`), returns to the list, clicks **Change home**, and re-submits the same postcode (`5000`), `App.svelte` restores `draft.selected = [A, B]` from `saved[scope]`, but `ComparisonView` remounts with `previousMatches = []`. Clicking **Compare shortlisted plans** sees `same === false` and overwrites `selected` back to all 3 plans.
  2. In `PeriodRows.svelte:82–90`, only the `From` `<input type="time">` receives `aria-invalid={!!issue}` and `aria-describedby`. When the validation error is a missing/invalid rate, cap kWh, excess rate, or free-allowance radio selection, both `change()` and `submit()` move focus to `From`, and screen readers hear `From` marked invalid even though the times are valid.

---

## B. Production and real-catalogue readiness gaps

### B1. [Medium] Preview/fictional disclaimers are hardcoded inside shared UI components

- **Files:**
  - [`site/ui/RecoveryPanel.svelte`](../site/ui/RecoveryPanel.svelte#L47): `<span>Fictional example</span>` (unlike [`CoveragePanel.svelte`](../site/ui/CoveragePanel.svelte#L24), which accepts an optional `caption?: string` prop)
  - [`site/ui/ShortlistComparison.svelte`](../site/ui/ShortlistComparison.svelte#L294): `Fictional plans · Eligibility unconfirmed. ...`
  - [`site/ComparisonView.svelte`](../site/ComparisonView.svelte#L379): `Synthetic examples only · Eligibility unconfirmed · Expand a plan for its local hours and rates.`
  - [`site/LimitedPlans.svelte`](../site/LimitedPlans.svelte#L55): `Fictional example only · Eligibility unconfirmed`
  - [`site/App.svelte`](../site/App.svelte#L242), [`site/App.svelte`](../site/App.svelte#L265): `caption="Fictional example"` and `"Private preview · Fictional plans only. ..."`
- **Impact:** When real catalogues are activated in P13, hardcoded `"Fictional example"` / `"Synthetic examples only"` copy inside reusable `site/ui/` components will mislabel real offers (and cannot be toggled from a single production configuration or catalogue metadata).
- **Remediation:** Give `RecoveryPanel` an optional `caption?: string` prop matching `CoveragePanel`, and drive the footer/preview notice text in `ComparisonView`, `ShortlistComparison`, and `LimitedPlans` via props/snippets (or snapshot metadata) rather than hardcoding `"Fictional"` / `"Synthetic"` inside shared UI components.

### B2. [Low] `site/index.html` metadata, favicon, and `<noscript>` polish

- **Files:** [`site/index.html`](../site/index.html#L1-L15), [`design/eucalyptus.md`](../design/eucalyptus.md#day-shift)
- **What happens:**
  1. No `<link rel="icon" ...>` is declared, so real browsers issue an extra `GET /favicon.ico` request that 404s. (`design/eucalyptus.md#day-shift` specifies using the sun mark on ink for a small icon.)
  2. No `<meta name="referrer" content="no-referrer">` is present. While current same-origin worker fetches send no referrer, adding it provides defence-in-depth if any future external link or asset is introduced.
  3. `<noscript>` renders unstyled text flush against the top-left corner of `<body class="enket">`.

---

## C. Accessibility, UX, and layout edge cases

### C1. [Medium] Concurrent `aria-live="polite"` regions on a single edit

- **Files:** [`site/App.svelte`](../site/App.svelte#L251), [`site/ui/BatteryPreferences.svelte`](../site/ui/BatteryPreferences.svelte#L65), [`site/ui/HouseholdSettings.svelte`](../site/ui/HouseholdSettings.svelte#L88), [`site/ui/RoutineSummary.svelte`](../site/ui/RoutineSummary.svelte#L27), [`site/ComparisonView.svelte`](../site/ComparisonView.svelte#L305), [`site/ui/SeasonalCosts.svelte`](../site/ui/SeasonalCosts.svelte#L76), [`site/ui/SavingsSummary.svelte`](../site/ui/SavingsSummary.svelte#L8)
- **What happens:** Changing a single control (such as switching battery routine from Balanced to Maximise earnings) updates up to **six or seven** separate `aria-live="polite"` / `role="status"` regions in rapid succession (`App` status `"Updating comparison…"` → `"Comparison updated."`, `BatteryPreferences` summary, `RoutineSummary`, `matches`, `SeasonalCosts` choice note, and any open `SavingsSummary`). In real screen readers (VoiceOver / NVDA), this produces verbose, overlapping queued announcements.
- **Remediation:** During P12 screen-reader listening sessions, test with VoiceOver/NVDA and consolidate or demote secondary live regions (for example, keeping `RoutineSummary` and `App` status concise while dropping redundant `aria-live` on `SeasonalCosts` and `SavingsSummary` when they are off-screen).

### C2. [Low] `SupplyChoice.svelte` has no busy/disabled state while fetching the chosen network

- **Files:** [`site/ui/SupplyChoice.svelte`](../site/ui/SupplyChoice.svelte#L99), [`site/App.svelte`](../site/App.svelte#L229-L236), [`site/App.svelte`](../site/App.svelte#L253)
- **What happens:** When `pending` is set to `SupplyChoice`, `div.entry` is not `inert` (`inert={busy && !pending}`). Clicking **Compare plans** in `SupplyChoice` triggers `visit(pending.home, choice)` (`busy = true`), which ignores duplicate clicks in `App.svelte`, but `SupplyChoice`'s submit button stays enabled with no visual busy feedback (unlike `RecoveryPanel`, which receives `{busy}` and disables **Try again** while keeping **Change home** active).
- **Remediation:** Pass `{busy}` to `SupplyChoice` and disable the **Compare plans** `ActionButton` (for example, `label={busy ? 'Checking plans…' : 'Compare plans'}`) while keeping **Change home** enabled.

### C3. [Low] `CatalogueNotice.svelte` does not disambiguate duplicate plan names and handles empty `attribution` clumsily

- **Files:** [`site/ui/CatalogueNotice.svelte`](../site/ui/CatalogueNotice.svelte#L61-L70)
- **What happens:**
  1. In **Catalogue details → Plan sources**, each row renders `<dt>{row.label}</dt>`. When two revisions of the same plan exist (such as July and December revisions of the same name), both `<dt>` entries display the identical label without plan ID or effective date (unlike `savings.ts` `planName` and `CurrentPlan.svelte`).
  2. Line 61 renders `Partial coverage · {response.attribution.join(' · ')}`, which works because the snapshot schema requires `attribution.min(1)`, though guarding `response.attribution.length` is cleaner.

### C4. [Low] `Plans.svelte` `review-inactive` and `LimitedOffer` expanded rows lack padding and a Close button

- **Files:** [`site/Plans.svelte`](../site/Plans.svelte#L115-L119), [`site/ui/PlanRow.svelte`](../site/ui/PlanRow.svelte#L94-L98)
- **What happens:** Inside `PlanRow.svelte`, `.detail` has no padding of its own (relying on `PlanDetails.svelte`'s `section { padding: 0 1.15rem }`). When a recurring catalogue also contains a `review-inactive` or non-recurring (`dated` / `strategy` / `shift`) offer, `Plans.svelte` renders a bare `<p>` or `<LimitedOffer>` directly into `.detail` with zero padding and without wiring `onclose` (no Close button at the bottom of the expanded panel).
- **Remediation:** Wrap those fallback branches in a padded container with a Close button wired to `onclose` matching `PlanDetails.svelte`.

---

## D. Readability, maintainability, and Enket conventions

### D1. [Low] Unused dead exports in `site/ui/household.ts`

- **File:** [`site/ui/household.ts`](../site/ui/household.ts#L31-L35), [`site/ui/household.ts`](../site/ui/household.ts#L144-L158)
- **What happens:** `export const limits` (line 31) and `export function describePeriod` (line 144) have zero references anywhere in `site/`, `showcase/`, or `test/`.
- **Remediation:** Remove both unused exports (or add tests/usages if intentionally part of a public contract).

### D2. [Low] Hardcoded default constant and shared singleton resets

- **Files:** [`site/ui/system.ts`](../site/ui/system.ts#L22), [`site/ui/HouseholdSettings.svelte`](../site/ui/HouseholdSettings.svelte#L93), [`site/ui/SystemSettings.svelte`](../site/ui/SystemSettings.svelte#L46), [`site/ui/BatteryPreferences.svelte`](../site/ui/BatteryPreferences.svelte#L50), [`site/ui/HouseholdSettings.svelte`](../site/ui/HouseholdSettings.svelte#L38-L40)
- **What happens:**
  1. `site/ui/system.ts:22` hardcodes `home.usableKWh ?? 32` instead of importing `exampleSizes.battery` from `../model.ts`.
  2. Reset handlers assign shared module constants directly (`value = example`, `value = defaultSystem`, `value = defaults`) instead of shallow copies (`{ ...example }`, `{ ...defaultSystem }`, `{ ...defaults }`). While current edit handlers copy on write, cloning on reset prevents accidental mutation through Svelte 5's deep `$state` proxy in `App.svelte`.
  3. Standalone `HouseholdSettings.svelte:38–40` computes `changed` across all keys of `example` without excluding `SolarPercent` keys when `!solar` (unlike `ComparisonSettings.svelte:55–57`, which properly masks them).
  4. `site/ComparisonView.svelte:160` wraps its root in `<div class="enket">`, duplicating `<body class="enket">` in `site/index.html:11` and creating two nested `.enket` inline-size containers on the production site.

### D3. [Low] Oxford comma violations in UI prose and comments

Per [`AGENTS.md`](../AGENTS.md), Enket requires the Oxford comma in all prose—including interface copy, documentation, and code comments:

1. **User-facing UI copy (static):** [`site/ui/RatePreview.svelte`](../site/ui/RatePreview.svelte#L68):
   `"Enter a plan name, daily supply and valid rates to preview your day."` → `"Enter a plan name, daily supply, and valid rates to preview your day."`
2. **User-facing UI copy (runtime):** [`site/ui/savings.ts`](../site/ui/savings.ts#L55):
   `new Intl.ListFormat('en-AU').format(steps)` omits the Oxford comma for three or more steps (for example, `"charge during free hours, sell stored solar and avoid evening imports"`). Use a small helper that formats `a, b, and c` (or `en-US` list formatting) so 3+ effort steps include the Oxford comma.
3. **Code comments and JSDoc in `site/`:**
   - [`site/ui/charging.ts`](../site/ui/charging.ts#L40): `"A held day, blocked plan or missing charge amount"` → `"A held day, blocked plan, or missing charge amount"`
   - [`site/ui/household.ts`](../site/ui/household.ts#L161): `"Friday carry, Saturday and Sunday"` → `"Friday carry, Saturday, and Sunday"`
   - [`site/ui/eucalyptus.css`](../site/ui/eucalyptus.css#L99): `"questions, answers and units"` → `"questions, answers, and units"`

### D4. [Low] Component size and decomposition watchpoints

- [`site/ComparisonView.svelte`](../site/ComparisonView.svelte) (651 lines) and [`site/ui/ShortlistComparison.svelte`](../site/ui/ShortlistComparison.svelte) (646 lines) are the largest components in `site/` (with extensive responsive CSS and layout logic). Both remain coherent and readable, so avoid gratuitous splitting that obscures the household flow; however, consider extracting `routineHint` from `ComparisonView.svelte` (lines 148–169) into a pure, unit-testable helper in `site/routines.ts` so all eight hint branches are directly testable without mounting the whole comparison view.
- `site/ui/PlanRates.svelte:88` and `site/ui/PlanDetails.svelte:154` display raw ISO dates (`facts.creditDates.from`, `example`, `row.period.from`) while neighbouring rows use `planDate(...)` (`1 Dec 2026`). Unifying date formatting improves readability for households.

---

## E. Test coverage gaps

### E1. [Medium] `site/**/*.ts` is excluded from `npm run test:coverage` and CI coverage enforcement

- **Files:** [`package.json`](../package.json#L12), [`.github/workflows/check.yml`](../.github/workflows/check.yml#L24-L32)
- **What happens:** `test:coverage` sets `--test-coverage-include="src/**/*.ts"` only. All 26 production TypeScript modules under `site/` and `site/ui/` (around 2,000 lines of formatting, worker session orchestration, URL bookmarking, bill validation, offer explanation, and shortlist leader logic) are **excluded from coverage reporting and the 90% CI gate**.
- **Remediation:** Add `--test-coverage-include="site/**/*.ts"` to `test:coverage` (or add a dedicated `test:coverage:site` check in CI) and inspect uncovered branches by risk.

### E2. [Medium] Missing unit tests for core `site/` business-rule modules

The following production modules in `site/` have either **no unit test suite** or **significant untested exported functions**:

| Module | Untested exports / branches | Recommended test file |
| --- | --- | --- |
| [`site/routines.ts`](../site/routines.ts) | **Entire module has no unit tests:** `planPicks`, `planAdvice`, `otherRoutine`, `winterNote`, `solarAdvice`, `incompletePicks` | `test/site/routines.test.ts` |
| [`site/routine-costs.ts`](https://github.com/georgesolomos/enket/blob/34b21854fa5c0d40bd264d0be84ca89917a735eddb3ddce5b2aeb7bd6fcb0cbd/site/routine-costs.ts) | **Entire module has no unit tests:** `routineCosts` (solar vs. winter, custom routine, held/mismatched alternative, unchanged action omission) | `test/site/routines.test.ts` |
| [`site/comparison.ts`](../site/comparison.ts) | `calculate()` (snapshot/distributor mismatch throw, cancellation mid-sequence, `!editable` filter handling, 3rd-plan `seasonalPairs`, multi-leader tie fan-out in `leaders()`, `shortlist()`), `alternative()` | `test/site/comparison.test.ts` |
| [`site/session.ts`](../site/session.ts) | `destination()` (`clockBehind`, `network-mismatch` → `choose-network`, missing result online vs. offline) | `test/site/session.test.ts` |
| [`site/offers.ts`](../site/offers.ts) | `restrictions()` (equipment exclusions grammar, slugs, enrolment, VPP, retailer control, owner conflicts, held reasons), `storedWindow()`, scheduled `freeWindow()` (`uncapped` / `null`), scheduled `sell.periods` | `test/site/offers.test.ts` |
| [`site/format.ts`](../site/format.ts) | `daily()`, `words()` exhaustiveness against all `src/national/` reason and check codes | `test/site/format.test.ts` |
| [`site/ui/shortlist-lines.ts`](../site/ui/shortlist-lines.ts) | `yearlyLines`, `featureLines`, `routineLines`, `seasonalLines`, uncapped free window | `test/showcase/shortlist-lines.test.ts` |
| [`site/ui/savings.ts`](../site/ui/savings.ts) | `planName` (duplicate labels + disambiguation), `savingsSummary` (3+ effort steps Oxford comma, `saleCheck` deduplication with `checkedSaleKey`) | `test/showcase/savings.test.ts` |
| [`site/ui/bill-input.ts`](../site/ui/bill-input.ts) | `dollars` edge cases directly, `swatch` (`buy` vs. `sell`, blank/invalid base) | `test/showcase/bill-input.test.ts` |
| [`site/ui/household.ts`](../site/ui/household.ts) | `rowError` (overlap, free allowance, identical times, >64 periods, generic rate error) | `test/showcase/household.test.ts` |
| [`site/ui/catalogue.ts`](../site/ui/catalogue.ts) | Negative `ageMs` defensive check | `test/showcase/catalogue.test.ts` |

### E3. [Medium] Built-site Playwright accessibility and edge-case gaps

- **Files:** [`test/site/access.spec.ts`](../test/site/access.spec.ts), [`test/site/choices.spec.ts`](../test/site/choices.spec.ts), [`test/site/recovery.spec.ts`](../test/site/recovery.spec.ts), [`test/site/supply.spec.ts`](../test/site/supply.spec.ts)
- **Gaps observed:**
  1. `accessible(page)` (axe WCAG 2.2 AA + `target-size`) is not run in `test/site/` on `ShortlistComparison`, `LimitedPlans`, `SupplyChoice`, `CoveragePanel`, or the `failure` / withdrawal states in `App.svelte`.
  2. No built-site test exercises `revise()` throwing (`failure = true` alert + `Try again` + reverting an edit while `failure` is active).
  3. No built-site test exercises a `strategy` offer with `mixed` or `held-import-limit` basis, a `shift` offer, or a scheduled tariff with an uncapped free window or timed `sell.periods`.
  4. No built-site test checks `ShortlistComparison` mobile horizontal scrolling (`Previous`/`Next` buttons and indicator) after toggling `RateFilter` into `missing` and back.

---

## F. Prioritised remediation plan

Suggested execution order for the primary implementation agent (keeping behaviour-preserving refactors separate from bug fixes and adding colocated tests per [`TESTING.md`](../TESTING.md#choosing-the-test-boundary)):

1. **P0 · Fix user-visible correctness bugs with focused unit and browser regressions**
   - Fix `LimitedOffer.svelte` for `strategy` `mixed` / `held-import-limit` days (and `gridRefill`/`spareSolar`), `datedExamples` both-held footnote, and `shift` missing-unit signal (**A1**).
   - Support scheduled tariffs cleanly across `PriceBand`, `site/offers.ts`, `site/ui/household.ts`, `site/ui/shortlist-lines.ts`, `site/ui/Timeline.svelte`, and `site/routines.ts` so `uncapped` never renders as `Unknown`, scheduled free windows show in `offerGuide` / `mainOffer`, and timed `sell.periods` work (**A2**).
   - Fix `App.svelte` stuck `failure` state on revert, move `failure` and withdrawal/removed-star banners into `<main>` with proper Eucalyptus styling and 44 px `ActionButton` (**A3**).
   - Clear display filters in `site/comparison.ts` when `!editable` (**A4**).
   - Fix `restrictions()` grammar and slug formatting in `site/offers.ts` (and `showcase/Comparison.svelte`) (**A5**).
   - Clear stale `row.limit === 'uncapped'` when a manual bill period changes from `0¢` to a non-zero rate (**A6**).

2. **P1 · Fix presentation inconsistencies, async states, and reason-code mappings**
   - Omit empty `For this home` heading/`<dl>` in `PlanDetails.svelte` (or populate household info in `site/offers.ts`) (**A7**).
   - Complete `site/format.ts` reason and check mappings for all `src/national/` codes (**A8**).
   - Fix `ShortlistComparison.svelte` async pending state, stale `left` scroll offset on remount, and single-column `bind:offsetWidth` (**A9**).
   - Fix `PlanRates.svelte` zero-percent payment discount copy (**A10**) and `site/routines.ts` / `site/routine-costs.ts` edge cases (**A11**).
   - Guard `site/offers.ts` `directAllDay` zero-length bands, `site/ui/catalogue.ts` negative `ageMs` (**A12**), and `PeriodRows` error targeting / `ComparisonView` `previousMatches` preservation (**A13**).

3. **P2 · Close test coverage and accessibility verification gaps**
   - Include `site/**/*.ts` in `npm run test:coverage` (**E1**).
   - Add unit tests for `site/routines.ts`, `site/routine-costs.ts`, `site/comparison.ts` (`calculate`), `site/session.ts` (`destination`), `site/offers.ts` (`restrictions`, scheduled terms), `site/format.ts`, and remaining `site/ui/*.ts` helpers (**E2**).
   - Extend `test/site/access.spec.ts` and `test/site/recovery.spec.ts` to run `accessible()` on `ShortlistComparison`, `LimitedPlans`, `SupplyChoice`, `CoveragePanel`, and failure/withdrawal banners (**E3**).

4. **P3 · Polish, conventions, and pre-beta readiness**
   - Parameterise `"Fictional example"` / `"Synthetic examples only"` preview labels out of reusable `site/ui/` components (**B1**).
   - Add favicon, `<meta name="referrer" content="no-referrer">`, and styled `<noscript>` to `site/index.html` (**B2**).
   - Remove dead exports (`limits`, `describePeriod`) in `site/ui/household.ts` (**D1**), import `exampleSizes.battery` in `site/ui/system.ts`, clone defaults on reset, fix `HouseholdSettings.svelte` `changed` check, and remove duplicate `.enket` wrapper (**D2**).
   - Fix the Oxford comma violations in `RatePreview.svelte`, `savings.ts`, and `site/` comments (**D3**).
   - Add `busy` feedback on `SupplyChoice.svelte` (**C2**), disambiguate duplicate labels in `CatalogueNotice.svelte` (**C3**), add Close/padding to non-recurring expanded rows in `Plans.svelte` (**C4**), and verify live-region verbosity with a real screen reader during P12 observation (**C1**).

### Verification commands after remediation

```sh
mise exec -- npm run check
mise exec -- npm run test:coverage
mise exec -- npm run review:readability
mise exec -- npm run review:types
mise exec -- npm run test:site
mise exec -- npx playwright test
```
