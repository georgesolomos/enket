# Automatic plan processing

A home at 2113 on Ausgrid might save with a simple flat plan. First
read the supply charge and every purchase rate. Then check the meter,
other costs, and export terms before comparing it with the battery plan.

The [collector](collect.mjs) runs the [processor](process.mjs) automatically
on completion. Find `processing.ndjson` beside the private event log.
To replay existing [captures](inventory.md#private-replay) offline,
supply the earlier report as an optional second argument.

```sh
base=$(mktemp .enket/processing.XXXXXXXX)
out=$(mktemp .enket/processing.XXXXXXXX)
mise exec -- node audit/market/process.mjs market-dec31 > "$base"
mise exec -- node audit/market/process.mjs market-jan01 "$base" > "$out"
```

The first line counts failures and overlapping gaps. The rest identify
each current revision, network and postcode scope, digest, and automated
result. Retain listing failures even if no details can be read. Reconcile
the directory and pagination separately. A failed collection must never
remove an existing offer. Use the [annual coverage audit](breadth.md)
to check actual choices before and after each change.

## What the engine reads

[Processing](../../src/ingest/automatic.ts) preserves decimal strings in
AUD/day and AUD/kWh. The [v3 schema](https://consumerdatastandardsaustralia.github.io/standards/#energyplantariffperiodv2)
defines an omitted usage measure as KWH and gives GST-exclusive
purchase charges. Track each omitted unit privately. Check a full leap
calendar for gaps and overlaps. Keep the contract clock for seasonal
changes. A constant rate has no time boundary. For timed purchases use
the [hourly reader](../../src/ingest/timed.ts) with a complete week.
The private draft also handles adjacent bands ending on the hour. Treat
those ends as exclusive only if every hour is covered exactly once and
flag them for confirmation. Reject mixed end conventions and equal start
and end times. Keep the original explicit units and inclusive final
minutes required for historical replays.

[Separate circuits](../../src/ingest/controlled.ts) retain their own
source indices, rates, dates, and daily charges. An absent charge stays
unknown. The general schedule on these plans is in `general`, never
`purchase`. A cheap hot-water circuit gives no battery charging right.
A separate circuit year still needs supported circuit consumption,
applicable dates, and tariff choice. Keep the amount out of the ranking.

A single unstepped retailer credit can supply a direct rate with dates
or for the revision. Preserve an explicit zero. Missing terms supply
neither zero nor permission to sell from storage. Review the exact terms,
eligibility, and costs even when no flags appear. A purchase schedule,
a direct credit, and a comparable household year are separate outcomes.

## When to update the engine

With a previous report, inspect `changes.alerts` in the header.
[Compare](processing-changes.ts) the endpoint and full plan ID for
new calculation flags, new evidence flags, and lost purchase, credit,
or general schedules. A loss on unchanged source bytes warrants a
regression check. A new ID starts its own review. This diagnostic
does not transfer terms or identify withdrawals. Check the separate
[edition report](../../review/editions.md#review-a-national-candidate)
for actual catalogue changes. A missing endpoint or detail suppresses
the comparison. Preserve the capture and retry after investigation.

**Every collection** produces an `engine` list per revision for structures
outside the automatic path, and an `evidence` list for checks against
the sources. Compare these with the last capture. Investigate a new
structure or a lost comparison before accepting a refresh. For each
change, record the affected scopes, decision at risk, and before and
after counts here. Test an independent price and a case that must stay
held. Some structures already work on separately reviewed schedules.
Reuse those calculations before adding new ones.

| Automatic processing gaps on 1 January 2027 | Revisions flagged | What to check next |
| --- | ---: | --- |
| Controlled load | 6,411 | Separate dedicated consumption and charges from the general circuit |
| Multiple credits | 2,900 | Identify the applicable retailer and scheme before combining entries |
| Discounts | 2,578 | Verify the base, duration, and payment conditions |
| Purchase tiers | 1,853 | Check reset, shared volumes, and excess |
| Export tiers | 1,620 | Separate daily from billing-period allowances |
| Timed exports | 1,129 | Verify hours and energy origin |
| Demand | 1,099 | Resolve units, windows, and demand measurements |
| Metering charges | 1,002 | Distinguish required recurring amounts from events |
| Free windows | 976 | Check allowance and excess before scheduling |
| Purchase calendar | 192 | Check omitted timed units, clock conventions, gaps, and overlaps |
| Wholesale or adjusted imports | 284 and 230 | Keep uncertain prices out of the ranking |
| Controlled circuit rate | 113 | Check timed or unsupported dedicated rates |
| Participation | 188 | Check compulsory actions, rewards, and control |
| Seasonal supply | 5 | Represent changes in the daily charge |

These counts overlap across the entire inventory, including reviewed
offers. A flag means inspect the structure. An apparent defect in the
source may need evidence instead of code. In particular, a fee field
(10,177 revisions) does not establish that every home incurs the fee.

## January replay

Against the [January inventory](refresh.md#can-we-reproduce-the-change),
10,838 current revisions, no missing details or failed endpoints.
The first pass at `4114d75` read 1,976 purchase schedules and 4,114
simple direct credits. Only 820 had both. The extended reader adds
adjacent windows and treats a single retailer `CURRENT` credit as a
candidate subject to scheme checks. Compare the same January bytes.

| Result | First pass | Extended reader |
| --- | ---: | ---: |
| General-use plans with purchase terms | 1,976 | 2,621 |
| Of these, also a direct credit | 820 | 1,777 |
| Direct credit across all plans | 4,114 | 6,684 |
| General schedule on a separate-circuit plan | 0 | 4,297 |
| Separate circuit rate observations | 0 | 7,552 |

All [1,945 initial candidates](breadth.md#which-rules-to-tackle-first)
have purchase schedules. The number with direct credits rose from 808
to 1,239. Of those, 812 have no engine flag. All need evidence checks.
The new circuit reader found 997 rate entries with an end before
1 January 2027. These are historical observations. No renewal assumed.

Separate private readers in `.enket/automatic/` compared each flat rate
on every leap-year date, each timed price at every weekday and hour
in each month, daily charges, direct rates and dates, and individual
controlled rates against the raw details. All matched. See
`validate.py` and `verify-extended.py`. The
[portable tests](../../src/ingest/automatic.test.ts) protect missing
units, zero credits, calendars, and separate circuits. The
[review path](../../src/ingest/automatic-review.ts) still withholds
unresolved schemes and inferred end times. Rechecked the NSW proposal
below unchanged.

Across the December and January captures the report identified all
68 new revisions. **53** had engine flags (all 20 GloBird and 33
Origin), and 15 Origin revisions had evidence flags alone. None lost
a mapped component on an unchanged ID. Replayed the full collector
with all 11,755 responses supplied offline in a fresh ignored directory.
All outcomes and alerts matched after ordering by endpoint and full ID,
apart from capture identity and observation times. Never use the
simulated collection to establish freshness.

## Do the new offers change a choice?

**1 January 2027 at 04:22:20.989 UTC.** At 2113 on Ausgrid, a battery
owner without panels has seven annual options, up from two. GloBird
still leads at $882.90 with grid charging. Decline grid charging alone.
Alinta HomeDeal Connect costs $2,048.76 instead of the previous Nectr
lead at $2,358.71. Powershop is close at $2,051.83. Check the applicable
network tariff and meter. On Endeavour at the same postcode, Powershop
leads that comparison at $2,100.61.

With solar alone, the Ausgrid estimate falls from $1,076.98 for Origin
to $935.88 for Alinta. With both systems Origin still leads. Unpriced
alternatives could change each choice. These indicative estimates use
the regional examples, 10 kW of solar, and 32 kWh usable where owned.

### Source checks

Rechecked both complete public AER listings (380 and 286 residential
revisions) and 14 exact v3 details on 1 January. All 14 matched the
[January capture](refresh.md) byte for byte. The private decisions apply
to existing NSW examples on Ausgrid, Endeavour, and the three Essential
labels. Never assign a tariff area from a postcode alone. The four
[Alinta standing](https://www.alintaenergy.com.au/residential/electricity-and-gas/products/campaigns/standing-offer)
offers require access checks. Keep Powershop standing offers with
responsible-retailer conditions out of this group.

- **Alinta** — HomeDeal Connect and standing offers. The
  [Ausgrid timed revision](https://cdr.energymadeeasy.gov.au/alinta/cds-au/v1/energy/plans/ALI1215440MRE2%40EME)
  requires an applicable network tariff. Confirm meter types 4, 4a, or
  5. Daily supply $1.3792 and 47.06/18.79¢ per kWh before GST. A 3¢
  direct credit assumes an eligible household outside GST registration.
- **Powershop** — Power House. The
  [Ausgrid flat revision](https://cdr.energymadeeasy.gov.au/powershop/cds-au/v1/energy/plans/PSH1060405MRE3%40EME)
  lists $0.898166 daily and $0.286904 per kWh before GST. Direct credit
  1¢. Check card or direct debit at signup, applicable metering,
  [offer terms](https://www.powershop.com.au/customer-terms-and-conditions),
  and export access. Exclude optional GreenPower. Keep the equal-rate
  timed variant separate. A basic meter with distributor-dependent
  hours needs its own evidence.

Use local clocks and standard circuits. Add 10% once to purchases and
supply. No stored credit. These scenarios exclude connection, moving,
disconnection, late payment, and other incidental events. Check fees
before switching. The private record preserves the exact IDs, original
fields, and specific meter requirements. No enrolment, authorisation,
or standing access follows from a price.

### Household evidence

The [review path](../../src/ingest/automatic-review.ts) took 18 scoped
decisions covering seven timed and seven single-rate revisions. It
replaced 3,987 listings across 1,215 postcode and network combinations.
Only previously reviewed NSW examples were used. End dates, omitted
locations, and unassigned examples retain their earlier limits.

| Solar ownership | Distinct annual revisions | Annual supply matches | Of which standing revisions |
| --- | ---: | ---: | ---: |
| With solar | 41 → 55 | 8,838 → 12,825 | 0 → 4 |
| Without solar | 35 → 49 | 7,063 → 11,050 | 0 → 4 |

The annual leader changed on 381 supplies for solar alone and on the
same 381 for neither system. With a battery alone it changed on those
381 only after declining grid charging. All were Ausgrid or Endeavour.
The counts overlap. No change to the leader with both systems. No new
regulated year. There are still 2,838,293 unreviewed supply matches.

Repeated the four first visits and grid charging refusal for each
distinct set of reviewed terms and local assumptions on the affected
networks. Matched previous results, then independently repriced all
112 new revision, home, and scenario combinations from raw periods on
the engine's dated energy flows. All agreed within $0.0000001. This
checks pricing and the effect on choice. It reuses dispatch. The older
[independent physical checks](prices.md#reproduction) remain separate.

Two private stores matched, including the full change report. The
largest network, Essential Energy Standard, has 3,233,240 projection
bytes before the file header. Ausgrid has 2,950,280. The 4 MiB file
limit will constrain more repeated rows. Preserve the limit and share
identical terms across explicit postcodes before larger expansions.

See [how to reproduce the proposal](../../review/editions.md#process-ordinary-offers)
and [compare the networks in Enket](preview.md#compare-two-networks).

## Whole-market components

Read the [national register](nation.md#automatic-components) for the
extended `compiled` field. The earlier flags describe the ordinary
adapter. A flag there can coexist with a supported component here.
Keep source timing, fees, participation, and actual rankings separate.

## Repeat a private comparison

For a new household comparison, start with a complete [market capture](inventory.md#private-replay).
Every capture writes `processing.ndjson`. Use `compiledPurchases`,
`compiledCredits`, and `componentGaps` for the current compiler. The
earlier `engine` and `evidence` counts remain for historical comparisons.
A structure fingerprint includes discriminator values, units, and periods.
The separate dependency report checks every changed source digest even
when the structure stayed the same. An absent ID needs investigation.

On a machine with the verified private inputs, configure the ignored
`.enket/market-baseline.json` with the last reconciled `store` path,
snapshot `id`, numbered `ledger` directory, `report` path, and optional
`benefits` decision file. Paths are relative to the repository under
`.enket/`. The [collector](collect.mjs) runs the [assessment](refresh.ts)
after a complete collection. An incomplete capture or missing baseline
leaves comparison change unknown. A previous report alone can identify
structural changes but cannot establish household losses.

To replay independently, use a new destination and a later build instant
within the same offer period. For example, with the January inputs:

```sh
mise exec -- node audit/market/refresh.ts market-jan01 \
  .enket/nation/baseline.json .enket/nation/repeat 2027-01-01T05:10:30Z
```

The January command above documents the earlier study. Use a verified
`household-4` baseline for current runs. Reprocess the captured details
to establish [joining conditions](eligibility.md). Never distribute a
relabelled old store. Keep the previous ledger and its exact source
commitments for comparison. For the current private replay see
[Progress](../../PROGRESS.md#next-steps).

* Inspect `build` and the private processing header for changed conditions.
  New supplies outside the routing evidence stop the build. Never infer a
  supply from its neighbours. Reprice every matching automatic row.
  Preserve scoped reviewed rows and previously checked stored benefits
  only on matching bytes. Changed dependencies hold the affected terms.
* Require `complete.json`. Read the [coverage](coverage.mjs) rows in
  [household order](classify.ts). For each home the gap register ranks
  reasons by distinct revisions without an annual price anywhere, then
  all affected revisions. Each reason includes an example, the kind of
  work, and its consequence. Terms tasks need both source reconciliation
  and a rule or test. Inspect the numbered ledger to trace any individual
  postcode, source digest, amount, exclusion, or combination of holds.
  Overlapping reasons never sum to the inventory.
* Inspect `losses.ndjson` by endpoint, ID, network, postcode, and home.
  An annual result missing from that same supply is a loss even if
  another route or a replacement ID still ranks. Investigate absences
  before accepting any removal. Keep the previous baseline until the
  new one reconciles. No step approves or activates a public edition.

### How Enket picks up new plans

The owner chose automatic switching after successful checks and a short
terminal report on 2 January 2027. [Ask an agent to investigate](../../review/README.md#ask-an-agent-to-investigate)
anything unexpected. Keep this private. A dashboard can
wait until we know which decisions take people the most time.

1. From the repository root run `mise exec -- node audit/market/operator.ts status`.
   Check the collection time separately from the date on the website.
   The starting edition measures lost choices. The latest assessment
   is the newest compatible completed build under `.enket/catalogues/`.
   The selected preview can differ from either. The running ID comes
   from the local server and its snapshot bytes. If unavailable, start
   `mise exec -- npm start` in another terminal and repeat the check.
2. Follow the [inventory checks](inventory.md#private-replay) and use a
   fresh name with `mise exec -- node audit/market/collect.mjs market-NEW`.
   Check the directory and supplementary sources independently. A complete
   collection with a configured baseline builds in
   `.enket/catalogues/market-NEW/`. Only this collection path can
   switch the preview automatically. An offline refresh never selects
   its output, even with a newer date. Use scratch for disposable runs.
3. Check status again. Follow the [failure procedure](../../review/editions.md#when-collection-fails)
   on a missing response. Keep the old comparison. Review changed
   dependencies in `build`, the processing header, and `losses.ndjson`.
   Check `leaders.json` for changes to the cheapest annual plans, ties,
   and prices alone by supply and home. Older editions lack this report.
   If the website is ahead of the starting edition, check
   `preview-losses.json` for additional losses. A lost annual or partial
   result or a changed reviewed dependency stops the automatic switch.
   A loss with matching bytes needs a calculation or scope check.
   Inspect the four homes using the exact offer and supply, for example

   ```sh
   mise exec -- node audit/market/operator.ts trace fit-jan02 \
     'SA Power Networks' 5024 LUM203103MRE24@EME
   ```

   Repeat on the prior folder. Match update, source hash, circuit, and
   checks before reusing a decision. These are combined research results.
   Check the opening circuit setting and listed year in the browser.
4. After a correction, repeat the offline assessment above with a new
   retained destination and the configured baseline. After reviewing
   any remaining losses, use `mise exec -- node audit/market/operator.ts preview FOLDER ID`
   with the folder name and full ID. This also repairs an older selection.
   The operator reopens all objects before replacing the selector.
   Restart with `mise exec -- npm start` if the running ID differs.
   Reload and check affected household results, including warnings.
5. Before changing the comparison starting point, rebuild from the same
   inputs in isolation at the recorded generation instant. Compare the
   store, numbered ledgers, coverage, and losses byte for byte. Resolve
   discrepancies and confirm the website shows that edition. Only then
   run `mise exec -- node audit/market/operator.ts advance FOLDER ID`.
   A different starting ID requires a fresh assessment against the
   configured one. No selector needs editing by hand.

Keep each retained assessment, prior selectors, captures, source checks,
and the exact referenced decision and baseline files for as long as
that edition or a dependent edition needs replay. New `evidence.json`
files record the revision, local changes, rules, clocks, and input and
output hashes. A dirty revision needs the matching local changes too.
Never treat an old edition as freshly checked. Remove only disposable
scratch copies after verifying retained originals. Keep failed runs for
incident review. Record [human minutes](refresh.md#review-load) separately.

### Checking a saved exception

The optional benefit file is a private array of exact observations.
[Free allowances](../../src/ingest/allowances.ts) bind the retailer,
ID, source bytes, update, class, distributor, local hours, free quantity,
review time, source URL, equipment requirement, and whether the excess
is explicitly tied to an overnight price. A false `overnightExcess` leaves
the excess unknown. Keep the proof for each decision. Matching a whole
week may require complementary weekday and weekend terms. Verify the
hours in every season. Each distributor receives a separate copy.

[Stored export decisions](../../src/ingest/benefits.ts) require an exact
profitable window and matching control conditions. For a shared tier,
verify the first and tail prices, cap, clock, and whether the archive
contains a contradictory volume. Allow a correction only for an otherwise
unresolved credit with that exact evidence. Keep both the retailer note
and original fields. Reconfirm any changed dependency. A count of lost
scopes includes the disappearance of partial costs as well as annual
ranks. The previous partial status is flagged separately. Check the
cause against the archived details before accepting a changed exclusion.
A repeat on unchanged source bytes cannot clear a pending correction.

The [January counts](counts.md) use trimmed brand names and separate
endpoint totals. Keep both when an endpoint carries more than one
brand or the same brand appears under several endpoints.
