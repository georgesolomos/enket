# National household comparison

**Does a better solar credit justify a higher daily charge?** In the
[fictional 5000 home](../../test/plan-comparison.md#does-the-shortlist-still-make-sense),
Export wins the year with a 10 kW export limit. Lower only that limit
to 1 kW and Reward wins the year. Export still wins summer.

The [browser worker](worker.ts) and Node use the same engine. Follow
the decision in three steps.

| Question | Start here |
| --- | --- |
| Which supply and household did we compare? | [First visit](#make-a-first-visit) and [defaults](#what-the-first-visit-assumes) |
| What did the home buy, store, and sell? | [Energy and tariff calculations](calculation.md) |
| Could the household switch, and what would it save? | [Reading a result](results.md) |

## Reproduce the reversal

Run from the repository root after [setup](../../README.md#setup-and-checks).
This uses the [site fixture](../../test/fixtures/australia.ts) in memory.
It loads the network once and compares the same two versions offline.
The order is always Export first, Reward second.

```sh
mise exec -- node --input-type=module <<'JS'
import { createStaticCatalogue } from './src/national/snapshot.ts'
import { showcaseEdition } from './test/fixtures/australia.ts'
import { openingQuery } from './site/comparison.ts'

const files = await showcaseEdition('filters')
const session = createStaticCatalogue(async path => files.get(path))
const home = { postcode: '5000', solar: true, battery: true }
const query = openingQuery(home, '2026-12-29T04:00:00Z')
await session.refresh(home.postcode)
const { versions } = session.compare(query).result.comparison
const exportPair = ['EXPORT1@EME', 'REWARD1@EME'].map(id =>
  Object.values(versions).find(row => row.facts.planId === id).facts.key
)
for (const exportLimitKW of [10, 1, 0]) {
  const edit = { ...query, exportPair, home: { ...query.home, exportLimitKW } }
  const { comparison } = session.compare(edit).result.comparison
  const pair = comparison.selectedPair
  const winner = versions[comparison.annualPick].label
  console.log(exportLimitKW, pair.differenceAUD, pair.summer.differenceAUD, winner)
}
JS
```

The [difference](results.md#is-it-worth-switching) is the first cost
minus the second. Positive means Reward costs less. Compare before rounding.

| Limit | Annual difference | Summer difference | Annual pick across all plans |
| --- | ---: | ---: | --- |
| 10 kW | −$343.13 | −$444.28 | Export |
| 1 kW | +$75.04 | −$23.32 | Reward |
| 0 kW | +$259.84 | +$143.78 | Reward |

**What if the home misses the reward?** At 1 kW, Reward’s lead depends
on an assumed $248.20 for avoiding evening imports. In the loop above,
add this line just before `session.compare(edit)` and rerun the example.

```js
edit.rewardPercent = { [exportPair[1]]: 0 }
```

At 1 kW, Export now wins by **$173.16**. At zero export, Reward still
beats Export, but Discount wins across all plans. Check both the selected
pair and the full ranking. The website has no reward slider.
[Trace the bill](calculation.md#what-goes-into-the-bill)
before relying on the estimate. The fixture cannot establish access.

## Make a first visit

Ask for a postcode and the two ownership answers. In the website, use
[openingQuery](../../site/comparison.ts) for the website defaults.
Supply the current instant on each edit. The fixed date above belongs
to the fixture.

```js
const query = openingQuery(home, new Date().toISOString())
const id = crypto.randomUUID()
worker.postMessage({ id, staticVisit: { query, refresh: true } })
```

1. Match the latest UUIDv4. Handle [errors](#what-happens-if-an-update-stalls)
   before reading `response`. Inspect `route`, `freshness`, `coverage`, and
   `attribution` even when `result` is null.
2. For `choose-network`, show every candidate. Refresh with `choice` in
   `staticVisit`. Supply a distributor name or the exact
   `{ distributor, confirmArea }` for a confirmed town. Clear mismatches.
   Distinguish an unsupported area from a network without reviewed plans.
3. For a loaded result, follow [version keys](results.md#find-a-saved-plan)
   in `response.result.comparison`. Read source ages in `response.result.sources`.
4. For offline edits send a new ID, the complete query, the confirmed
   choice, and `refresh: false` to the same worker. Preserve exact
   `current`, `starredKeys`, and `keptKeys`. Only refresh downloads files.

## What the first visit assumes

The [request schema](request.ts) defaults to 10 kW solar and 32 kWh
usable storage where installed. Both the inverter and export limit start
at 10 kW. Blank import limit leaves the connection uncapped in the model.
Zero prevents imports. The 10% reserve protects 3.2 kWh. Balanced offers
half the eligible spare stored solar. A preset grants no permission.

| Setting | Website opening | Worker field omitted |
| --- | --- | --- |
| `circuit` | `'no'` | `'unsure'` |
| `sort` | `'annual'` | `'retailer'` |
| `estimateAtListedRates` | `true` | [Strict date coverage](results.md#which-dates-count) |

Both start with on-time payment and direct debit assumed, EV and Seniors
Card scenarios off, and local usage examples. The household can edit
[consumption and generation](calculation.md#recurring-purchases-and-sales).

## When a listed plan has no annual price

First distinguish [unpriced listings from reviewed versions](results.md#why-can-i-see-a-timer-or-daily-price-but-no-yearly-saving).
For a reviewed version, follow its reasons through the [source mapping](../ingest/market.ts),
[access checks](access.ts), and [annual charges](calculation.md#automatic-household-examples).
A priced offer can still be restricted. An unpriced offer can still
show when it is useful to charge.

## What happens if an update stalls?

The worker validates the complete message before fetching. Each visit
cancels unfinished work, including when an offline edit supersedes a
refresh. Superseded visits receive no reply.

| Reply | Interpretation |
| --- | --- |
| `{ id, response }` | Check route and clock before using the result. |
| `{ id, error }` | `input`, `download` (including verification), or `comparison`. No URL or household details. |
| Untagged legacy call | Direct response or `{ failed: true }`. |

After a failed refresh, retry offline with the last compatible snapshot
and network file together. After a new prompt, both routes must agree
on distributor and town condition. Verified loss of coverage clears
fallback. Without a compatible pair, show the gap or initial failure.

In the [recovery test](../../test/integration/home/portability.test.ts),
a reviewed addition saves $40.15. A rehashed replacement fails review.
The original pin survives an offline edit. A verified withdrawal then
marks the reference and star `withdrawn`. Never transfer either to a
similarly named offer.

The [session](../static.ts) allows 15 seconds for refresh, 4 KiB for the
pointer, and 4 MiB per snapshot or network file. It checks declared and
decoded sizes. These are [local safeguards](../../audit/regional/browser.md#bytes).

Report the actual snapshot, `freshness.ageMs`, and source failures.
[Age alone](../../DECISIONS.md#catalogue-maintenance) has no cut-off.
`reviewAfter` and `expiresAt` are historical metadata. A failed check
or unusable timestamp can set `stale`. A clock behind generation sets
`clockBehind` and leaves age and result null. A fast clock can reach
offer ends early. Offline edits cannot discover new withdrawals.

### Private automatic comparison

Use [national checks](../../test/national.md) for code changes. Keep
[market evidence](../../audit/market/counts.md), [owner quotes](../../review/owner-plans.md),
[the original twelve](../../audit/national/editions.md#regional-measures),
and [earlier regional files](../home/README.md) separate. Each selection
has its own dates, assumptions, and independent expectations.
