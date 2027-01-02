# Enket architecture

Enket helps Australian households choose an electricity plan. A retailer
can tell you the credit for exporting a kilowatt-hour. Whether that rate
is worth a higher daily charge depends on how much energy your home can
actually export.

## How Enket works

A private process prepares the offers. The household’s browser works
out what each offer could cost. The two share a catalogue that any
household on the same network can use.

```text
Private workspace (Node)                 Household device (browser)

Retailer feeds and documents             Postcode and equipment
           │                                      │
     Collect evidence                             │
           │                                      │
     Review terms                                 │
           │                                      ▼
     Build catalogue ──── index ────────► Resolve supply locally
           │                                      │
           └────────── network file ────► Verify offers
                                                  │
                                          Model household
                                                  │
                                          Compare plans
                                                  │
                                       Prices and conditions
```

This separation lets a household try different battery settings offline.
It also lets a reviewer correct a tariff for everyone on the affected
supply without seeing anyone’s settings.

## Trace a comparison

**Would you still switch for a higher solar credit if you couldn’t export?**

In the [solar-only example](test/helpers/australian-gaps.ts) at postcode
5000, switching from BASE to EXPORT saves an estimated **$586.09 a year**.
Set the export limit to zero and the credit disappears. The extra 11¢
a day in supply charges now makes EXPORT **$40.15 dearer** over 365 days.

Follow that one change through the system.

1. **Find the supply.** The [session](src/static.ts) resolves the postcode
   against the index. If two distributors serve the postcode, it asks
   which one supplies the home, even if only one has reviewed offers.
2. **Apply the limit.** The [comparison](src/national/compare.ts) selects
   active local revisions and resolves [defaults](src/national/request.ts).
   An explicit zero overrides the example limit. Declining sales from
   storage alone would still allow direct solar exports.
3. **Price the energy.** [Dispatch](src/national/dispatch.ts) combines
   demand, generation, and equipment limits with the tariff schedule.
   The limit changes how much energy earns a credit. The rate stays fixed.
4. **Compare the year.** [Annual pricing](src/national/recurring.ts) combines
   purchases, supply charges, discounts, rewards, and credits. Enket
   [subtracts exact amounts](src/national/difference.ts) before rounding.
   Positive savings favour the alternative.

Try the example after [setup](README.md#setup-and-checks). The test uses
a fictional catalogue in memory and needs no private files.

```sh
mise exec -- node --test --test-name-pattern='Zero export' test/integration/home/australia.test.ts
```

## How the comparison stays fair

The browser and private builder agree on a [catalogue format and calculation
rules](review/editions.md#catalogue-compatibility). Both identifiers must
match. Otherwise a reader could silently rank a members-only plan.

Every offer, including the current plan, gets the same household needs
and flexibility. To test the value of
selling stored solar, hold the grid charging choice fixed. Count overnight
use once. A preset cannot give a retailer permission to control a battery.

Four questions determine what Enket can show.

| Household question | Evidence required |
| --- | --- |
| Is the offer listed here? | A local listing for this network and date |
| Can I switch? | Matching equipment, circuit, and sign-up conditions |
| Can I estimate the cost? | Supported prices and conditions for the period |
| Can I compare it with another plan? | Comparable estimates for the same household and period |

A closed plan can remain a bill reference after it stops accepting new
customers. [Access rules](src/national/access.ts) keep permission and
eligibility separate from display filters. Filtering out the reference
preserves its cost and the difference against each alternative.

An incomplete offer can still answer a narrower question. A price at
noon may support [moving an appliance](src/national/shift.ts). A dated
schedule may support a [charging timer](src/national/timer.ts) or a
[choice of routines](src/national/strategy.ts). Missing terms leave
unsupported amounts blank. Only comparable annual estimates compete
for the annual pick.

The website projects active recurring schedules at listed rates over
365 local dates. Prices can change during that year. The
[calculation guide](src/national/calculation.md) explains seasonal use,
solar yields, and tariff windows. The [results guide](src/national/results.md)
explains how the same priced flows feed the timeline and rankings.
Sorting the table cannot change the winner.

## From evidence to catalogue

The [collector](src/ingest/cli.ts) preserves the original listings and
details privately. [Interpretation](src/interpret/README.md) identifies
terms and flags conflicts. A successful download establishes what the
retailer supplied. Review establishes which terms Enket can use.

The [builder](src/national/build.ts) packages structured facts by network.
A listing can identify an offer without carrying a price. A reviewed
price applies only to the exact revision, network, and approved postcodes.
Several postcodes can share the same terms while keeping distinct local
identities. A withdrawal removes the affected revision from that supply.

A familiar tariff can enter the catalogue without changing browser code.
A new way of charging requires a matching rule in the
[terms](src/national/terms.ts), calculation, and household result.
A retailer name alone never selects a calculation.

### National edition transitions

Three checks protect different parts of a comparison.

| Identifier | What it protects |
| --- | --- |
| Revision key | A saved choice stays tied to the same source revision and supply. |
| Reviewed terms digest | An edited rate or changed scope requires renewed review. |
| File and snapshot digests | The browser can finish loading one consistent edition during an update. |

[Staging](src/ingest/edition.ts) reopens and verifies the files.
[Publication](src/ingest/release.ts) separately requires rights evidence
and a signed owner decision. The publisher installs all objects before
switching the pointer in one operation. Signing authority stays private.

The browser trusts the static origin for the pointer and rejects older
sequences within a session. A rollback needs fresh approval and a higher
sequence. It cannot undo a confirmed withdrawal. Rebuilding cannot make
source observations newer. See the [edition procedure](review/editions.md).

## Privacy and offline use

### Website visits

The [page](site/App.svelte) owns the draft and the last complete result.
The [worker](src/national/worker.ts) runs the same comparison as Node
off the main thread. It verifies the selected network file and keeps it
in memory. The host can infer the region from the request. Household
inputs stay on the device.

- **Submit, confirm supply, or retry.** Refresh the catalogue. A failed
  download can leave a compatible local result available. A verified
  withdrawal takes effect even for a starred plan.
- **Edit offline.** Reuse the verified files. Only the latest complete
  comparison replaces the figures. A failed edit leaves the previous
  settings and prices identified together. Offline edits cannot discover
  new withdrawals. Reloading or losing the worker requires a download.
- **Resume on this device.** The [storage adapter](site/remember.ts) validates
  one automatically saved home. Match the supply before applying choices.
  Restore the [two household answers](DECISIONS.md#frontend-and-identity)
  and recalculate with exact revision keys. Never store results or consent.
  The [legacy link reader](site/home-link.ts) accepts only the
  three home fields. App clears the fragment and isolates the visit from
  local storage. New comparisons leave the address unchanged.
- **Check an offer.** Only following an [Energy Made Easy link](DECISIONS.md#check-an-offer-on-energy-made-easy)
  shares the postcode and public plan ID with that site. Never prefetch it.

## Codebase map

| To investigate | Start here |
| --- | --- |
| A missing offer or unexpected price | [National engine](src/national/README.md) and [market evidence](audit/market/README.md) |
| A stale result or a difficult comparison | [Website](site/README.md) and [shared comparison view](site/ComparisonView.svelte) |
| A changed feed or correction | [Private refresh](audit/market/processing.md#repeat-a-private-comparison) and [review](review/editions.md) |
| A difference between Node and the browser | [Worker checks](test/national.md) and [independent annual ledger](test/helpers/year-ledger.ts) |
| A historical result | [Study populations](audit/README.md#choose-the-right-comparison) and [private replays](test/replays.md) |

### Remaining worker dependencies

The national worker shares [local time](src/calendar.ts),
[exact money arithmetic](src/billing/money.ts), and the
[Solar Sharer rule](src/home/solar-sharer.ts). [Bundle checks](test/helpers/bundle.ts)
keep the collector, publisher, fixtures, and prototype outside it.
The [Adelaide pilot](src/home/README.md) and [historical regional loader](src/home/regions.ts)
have separate catalogue and approval paths.

### Trace simulation and private files

For a specific sequence of meter readings, the [scenario API](src/engine.ts)
carries battery charge across midnight and [bills the resulting flows](src/billing/README.md).
[Matched scenarios](src/comparison/README.md#matched-scenarios) keep weather
and remaining charge comparable. [Replay](src/report/README.md) requires
independent inputs. The website can compare plans without uploaded readings.
