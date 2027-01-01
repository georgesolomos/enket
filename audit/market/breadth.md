# Which plans reach an annual comparison?

**1 January 2027 UTC · private regional comparison from `ed835f7`.**
At 2113 on Ausgrid, the home with both systems gets three annual
comparisons and 1,546 other listings. In 3056 on Citipower it gets four
prices from just two retailer endpoints, plus 690 listings. At 5000 it
gets three prices, two reviewed holds, and 620 listings. A missing
ordinary offer could beat the battery plan. We cannot tell from a name
or a postcode match.

## Why postcode coverage grew faster than choice

The [December diagnostic](results.md#household-answers) found 29 distinct
revisions with an annual estimate somewhere for the solar and battery
home. Only 16 supplies compared different retailer endpoints. The
[website expansion](website.md#gains-against-p13a) reused scoped terms.
The [price study](prices.md#new-price-evidence) added 5,868 postcode
reviews from 24 revisions, twelve already reviewed somewhere. By the
end of that study there were 41 revisions with an annual amount and
2,559 supplies with different retailers for this home.

The [selection](selection.mjs) starts with reviewed examples and
explicit additions. [Expanding](expand.ts) the same terms onto hundreds
of postcodes makes them useful in more places. Other offers enter as
listings. The [January refresh](refresh.md) preserved the reviewed rows
exactly. It did not run new offers through a general pricing process.
Allowing unpriced listings through the operator only changed which
catalogues could pass that check.

For the subsequent expansion see [the new comparisons](processing.md#do-the-new-offers-change-a-choice).

## January baseline

At 03:39:16.109 UTC, the complete [feed capture](refresh.md#can-we-reproduce-the-change)
contained 11,667 residential revisions. Set aside 829 ended revisions
for this switching comparison. Among the **10,838 current revisions**,
58 have a review somewhere. Count each endpoint, full ID, and update
once. Variants may share names or prices. A listed plan can have a
restricted signup channel or require a different meter.

| Offer class | Current | Annual with solar | Annual without solar |
| --- | ---: | ---: | ---: |
| Market | 8,674 | 41 | 35 |
| Standing | 2,135 | 0 | 0 |
| Regulated | 29 | 0 | 0 |

Annual means the revision reaches the [annual ranking](../../src/national/compare.ts)
on at least one supply. An inspectable price can be blocked from the
ranking. Seven retailer endpoints appear with solar and six without.
The same counts apply with and without a battery. A ranking still needs
the household to confirm access. Keep shorter periods, individual
benefits, and [manual supplies](website.md#limited-supply-and-boundaries)
separate. This feed cannot establish coverage of the entire country.

### What each household can compare

Count all 2,851,730 revision, distributor, and postcode matches after
geographic exclusions. Of these, 9,450 have a review. The other
**2,842,280 remain unresolved listings** for each home. A review in
one postcode does not clear a neighbouring listing.

| Home | Annual matches | Excluded from switching | Other reviewed gaps | Listings only |
| --- | ---: | ---: | ---: | ---: |
| Solar and battery | 8,838 | 2 | 610 | 2,842,280 |
| Battery only | 7,063 | 1,779 | 608 | 2,842,280 |
| Solar only | 8,838 | 4 | 608 | 2,842,280 |
| Neither | 7,063 | 1,779 | 608 | 2,842,280 |

Use the four first visits at 10 kW solar and 32 kWh usable where owned.
Exclude a reviewed match from switching only for closed enrolment or an
incompatible equipment requirement here. Retain all reasons, including
concurrent disputes. Keep a closed plan available as a reference where
supported. The 610 other gaps for both systems include 590 with an
offer ending before a full year, 18 component examples, and two disputes.
A seasonal answer can still help.

Count the distinct endpoints reaching a comparison per supply. This
measures how many options a household can investigate. It does not
estimate population coverage or identify every independent retailer.

| Solar ownership | None | One | Two | Three | Four | Five |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| With solar | 310 | 112 | 784 | 1,511 | 263 | 1 |
| Without solar | 310 | 112 | 2,295 | 263 | 1 | 0 |

## Which rules to tackle first

Use the [first matching check](classify.ts) to organise all 10,780
revisions with no review anywhere. Other flags can overlap. These
groups give us work to do. They confer no exclusion or price authority.

| First check | Revisions |
| --- | ---: |
| Separate circuit | 6,408 |
| Demand | 377 |
| Market adjustment or wholesale | 387 |
| Missing import unit | 2,393 |
| Import tiers | 179 |
| Other purchase issues | 93 |
| Timed purchases mapped without an import hold | 943 |

Start the [pricing work](../../ROADMAP.md#compare-every-applicable-plan)
across all retailers with two disjoint groups.

- **943 timed revisions** include 789 market, 153 standing, and one
  regulated offer. The [hourly mapper](../../src/ingest/timed.ts)
  already reads their purchase schedules.
- **1,002 of the 2,393 unit cases** have only single-rate blocks and
  just the missing unit flagged on published imports. They include 785
  market, 216 standing, and one regulated offer. The
  [v3 tariff schema](https://consumerdatastandardsaustralia.github.io/standards/#energyplantariffperiodv2)
  defaults an absent `singleRate.rates[].measureUnit` to `KWH`.
  A private probe on copies of the v3 details confirmed that resolving
  only missing import units moves these 1,002 to the single-rate queue.
  Preserve the source, check for conflicts, and keep explicit invalid
  values out. The [earlier component check](../../review/components.md#effect-and-audit-trail)
  covered a narrower case.

Neither group establishes a complete bill. Check dates, supply, clocks,
tax, fees, credits, benefits, and access before adding prices. Repeat
the same accounting for controlled circuits and the other groups.
Replacing one listing with a review should reduce the gap only where
the home gains a supported comparison or has a documented exclusion.

## Repeat the check

On the machine with the [January inputs](refresh.md#can-we-reproduce-the-change),
write to a fresh ignored file. Change the capture, store, and snapshot
together for another edition.

```sh
out=$(mktemp .enket/breadth.XXXXXXXX)
mise exec -- node audit/market/breadth.mjs market-jan01 \
  .enket/p13e/one/national \
  bc1bb5672c19d50498243efbf0f689dd995a6e5466e4b0c5823136d10b689cb5 \
  > "$out" && head -1 "$out"
```

The [offline reader](breadth.mjs) requires a complete capture with
no known starts or ends before the edition instant. A missing endpoint, detail, or scope fails the check.
Record the failure as an open gap. Keep the output private. The first
line summarises the pass. Each subsequent line records one revision,
its purchase flags, and its exact supply sets. For each distributor,
`listed` holds unreviewed postcodes. The `rows` entries give the reviewed
postcode and outcomes in header order. Group comparable endpoints by
distributor and postcode for the retailer table, retaining zeroes.

The [reconciliation](breadth.ts) matches exact identities and digests
against every postcode. Only annual membership and reasons are reused
within a network for identical site assumptions and ordered terms except
postcode and key. The [tests](../../test/integration/audit/breadth.test.ts)
protect unreviewed neighbours, disputed access, conflicting equipment,
and changes of scope. Keep the [independent price checks](prices.md#reproduction)
and the full [paired refresh](refresh.md) separate. This audit neither
recalculates a bill independently nor authorises a catalogue.
