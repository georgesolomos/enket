# National household comparison

This is the current calculation for the [website](../../site/README.md).
The [worker](worker.ts) combines a verified `regional-8` catalogue with
the household’s equipment and choices. Node uses the same calculation.

Follow the [solar-only example](../../ARCHITECTURE.md#trace-a-comparison).
Setting export to zero turns an annual saving into an extra cost.
The household can try this offline once the supply has loaded.

- To explain a result, check [access and ranking](results.md),
  [timing](results.md#when-can-i-act), and
  [savings](results.md#is-it-worth-switching).
- To check the numbers, follow [household demand and storage](calculation.md)
  through [tariff periods](calculation.md#dated-tariff-schedules).
- For a missing edition or a withdrawn plan, follow
  [recovery](#what-happens-if-an-update-stalls).
  Verify changes with the [national suites](../../test/national.md).

Reviewed [direct switches](../../audit/market/switching.md) keep new
customer and channel checks visible. Compare ongoing rates without
welcome credits, including for an exact bill reference.

The walkthrough and portable tests use fictional prices. Keep the
[market evidence](../../audit/market/counts.md),
[original twelve conditional examples](../../audit/national/editions.md#regional-measures),
and [earlier regional files](../home/README.md) separate.

## When a listed plan has no annual price

Trace the [national projection](../ingest/market.ts) through
[access](access.ts) and [recurring costs](recurring.ts). A
`missing-supply` hold identifies the main supply charge.
`missing-circuit-supply` identifies an unresolved extra daily charge.
Both can apply alongside an installation-dependent meter fee.
The [circuit reader](../ingest/controlled.ts) keeps supported usage
separate. Distinguish [verified bundled charges](../../audit/market/circuits.md)
from the [single-charge estimate](../../audit/market/sheets.md)
on reviewed Victorian fact sheets. The latter carries an explicit
check in picks, listings, details, and shortlist comparisons.

The [earlier ZEROHERO model](../home/recurring.md#standard-zerohero)
doesn’t configure national offers. Check the [exact participation review](../interpret/participation-reviews.ts)
and [pricing holds](../ingest/compile.ts) before interpreting a displayed
rate as a yearly estimate.

The [subscription review](../../audit/market/subscriptions.md) distinguishes
a weekly fee with a monthly allowance from wholesale membership.
The [mapper](../ingest/managed-subscription.ts) withholds apparent
all-day zero purchases before dispatch. It keeps the listed supply
and export figures for inspection. Only exact reviewed revisions
receive the VPP and control requirements. The annual and seasonal
holds survive owner consent, filters, and current-plan lookup.

## Make a first visit

Send the [worker](worker.ts) a message like this
[fixture visit](../../test/helpers/australian-journeys.ts). In the application
supply the current instant on every edit. Ask the household only for postcode
and ownership to begin.

```js
const query = {
  at: '2026-12-29T04:00:00Z',
  home: { postcode: '5000', solar: true, battery: true },
}
worker.postMessage({ id: crypto.randomUUID(), staticVisit: { query, refresh: true } })
```

Read the matching [reply](worker.ts) in this order.

1. **Can the worker compare this supply?** Handle
   [errors](#what-happens-if-an-update-stalls)
   first. Read `route`, `freshness`, `attribution`, and `coverage` even when
   `result` is null. For `choose-network`, show all candidates. Refresh
   with the exact `choice`. Confirm any town condition explicitly, even
   for one distributor. Clear a mismatched answer.
2. **Which version is this?** For a loaded result, let
   `c = result.comparison`. Follow `c.comparison.matchingKeys` into
   `c.versions[key]` for each row and `result.sources[key]` for its age.
   For lookup, send the full `planId` and optional `endpoint` in
   `query.lookup`. Read the active keys in `c.lookup`.
3. **What can the home do?** Read the row’s `kind`, `status`,
   [timeline](results.md#when-can-i-act),
   and [access checks](access.ts). Only `annualAUD.status: 'indicative'`
   supplies a yearly `value`. For `held`, show the `reasons` and any
   supported quantities. A confirmed zero is still a result.
4. **What changed?** Send the complete [query](request.ts) to the same
   worker with `refresh: false` and the confirmed choice. Retain the exact
   `current`, `starredKeys`, and `keptKeys`. A name cannot restore a key.
   Only a refresh can fetch another network file.

**Unpriced listings.** Show `c.listings` separately, including separate
circuits. An approved file can contain offers awaiting price review. Search by
endpoint, full ID, or name. Retain the update and source observation.
Without a reviewed key, a listing cannot be pinned, shortlisted, priced,
or recommended. Show `c.gaps` on both comparison layouts. A review gap says
nothing about how many retailers serve that address.

## What the first visit assumes

Balanced starts with 10 kW of solar and 32 kWh usable storage where
installed. The shared inverter and export limit each default to 10 kW.
The whole-home import limit starts blank. Explicit zero prevents grid
purchases. A 10% reserve protects 3.2 kWh of the example battery.
[Equipment fit](access.ts) never supplies permission or consent.

A [fixed midday example](calculation.md#comparing-fixed-routines) gives
the house three hours and a shift or refill another three between 09:00
and 15:00. It can show a cheaper day without pricing the year. Check
[why a year is held](results.md#why-can-i-see-a-timer-or-daily-price-but-no-yearly-saving)
before presenting a saving.

## What happens if an update stalls?

The worker validates the entire message before downloading. Supply a
boolean `refresh` and, when needed, a distributor name or an exact
`{ distributor, confirmArea }` as `choice`. Invalid edits fail even if
the route is unavailable or the device clock is behind generation.

Use a new UUIDv4 per visit. A newer visit cancels an unfinished refresh,
even for an offline edit. Superseded visits receive no reply. Accept only
the latest matching ID.

**`{ id, response }`** — Check the route and clock before reading the result. A
valid response can have a null result.

**`{ id, error }`** — Distinguish `input`, `download` (including verification),
and `comparison`. No URL or validation detail is returned.

**Untagged call** — Legacy callers receive the response directly or
`{ failed: true }`.

After a download or verification failure, send a valid request with
`refresh: false` to the same [session](snapshot.ts). Reuse the previous snapshot
and network file only as a pair. After a new prompt, both routes must agree on
the distributor and town condition. Verified loss of coverage clears
the fallback. Without a compatible pair, show the gap or initial failure.

**Trace a saved plan.** The
[portability test](../../test/integration/home/portability.test.ts) runs
[this sequence](../../test/helpers/portability.ts) through the same session as
the worker.

1. A reviewed addition saves $40.15 a year in this example. A rehashed
   replacement fails review.
2. Retry offline with the added key pinned and starred. Setting the export
   limit to zero changes the flows. The pin remains the annual pick in this
   fixture.
3. A later verified withdrawal changes `reference.reasons` to `['withdrawn']`
   and the retained star’s status to `withdrawn`. [Selection](compare.ts) keeps
   the old key unavailable. Never assign it to the next pick.

The [static session](../static.ts) allows 15 seconds for the whole refresh, 4
KiB for the pointer, and 4 MiB per snapshot or regional file. It checks
declared lengths and counts streamed bytes after HTTP decoding, including when
a length is absent. These provisional limits allow headroom above
[measured samples](../../audit/regional/browser.md#bytes). They are local
safeguards pending hosted tests.

Supply the current instant on each edit. Show the actual snapshot,
`freshness.ageMs`, and each source's age and failure flag. The
[maintenance policy](../../DECISIONS.md#catalogue-maintenance) sets no maximum
age. The national `stale` flag signals an unusable timestamp or a failed check.
The old `reviewAfter` and row `expiresAt` fields are optional metadata. If the
clock is behind generation, the age and comparison are null and `clockBehind`
is true. A fast clock can reach real offer ends early. Offline there is no
independent clock or way to learn of a later withdrawal.

For [supplementary prices](../../audit/market/nation.md#supplementary-supply),
keep the same overnight 4 kWh spread evenly over 12 hours. A separate
11 pm to 6 am rate affects seven hours. An included overnight allowance
requires its own daily charge. Neither changes the available midday
refill or establishes access to a vehicle or community programme.

### Private automatic comparison

[Source components](../ingest/compile.ts) remain independent through
[ranking](compare.ts). The [cost model](recurring.ts) can return
`usageOnlyAUD` when annual metered purchases are supported but a fee,
demand rule, discount, or export price holds the net. This amount
includes GST and precedes supply, other charges, and credits. Keep it
out of recommendations. An expired circuit cannot establish a whole
season or a whole year. Automatic offers price the first applicable
listed circuit using half of midnight to 4 am demand. The battery
cannot buy on that circuit.

[Direct credits](dispatch.ts) can step twice within a daily export
window. In a shared evening window marked `direct-first`, direct solar
uses the premium first. Storage can use the remainder when losses and
the displaced credit justify it. The separate billing average uses the
calendar month or quarter from the rate example. Actual bill dates,
meter eligibility, and permission still need confirmation.

See [private owner quotes](../../review/owner-plans.md) for plans missing from the feed.

See [Flow and AGL estimates](../../audit/market/estimates.md) for variable bills and free hours.
