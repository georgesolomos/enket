# Automatic plan processing

A home at 2113 on Ausgrid might save with a simple flat plan. First
read the supply charge and every purchase rate. Then check the meter,
other costs, and export terms before comparing it with the battery plan.

Run the [processor](process.mjs) on the complete private
[capture](inventory.md#private-replay). Preserve the output outside Git.

```sh
out=$(mktemp .enket/processing.XXXXXXXX)
mise exec -- node audit/market/process.mjs market-jan01 > "$out" && head -1 "$out"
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
defines a missing single-rate measure as KWH and gives GST-exclusive
purchase charges. Track each omitted unit privately. Check a full leap
calendar for gaps and overlaps. Keep the contract clock for seasonal
changes. A constant rate has no time boundary. For timed purchases use
the [hourly reader](../../src/ingest/timed.ts) with explicit units,
inclusive final minutes, and a complete week. Keep original holds in
historical replays.

A single unstepped retailer credit can supply a direct rate with dates
or for the revision. Preserve an explicit zero. Missing terms supply
neither zero nor permission to sell from storage. Review the exact terms,
eligibility, and costs even when no flags appear. A purchase schedule,
a direct credit, and a comparable household year are separate outcomes.

## When to update the engine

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
| Purchase calendar | 736 | Check omitted timed units, clock conventions, gaps, and overlaps |
| Wholesale or adjusted imports | 284 and 230 | Keep uncertain prices out of the ranking |
| Participation | 188 | Check compulsory actions, rewards, and control |
| Seasonal supply | 2 | Represent changes in the daily charge |

These counts overlap across the entire inventory, including reviewed
offers. A flag means inspect the structure. An apparent defect in the
source may need evidence instead of code. In particular, a fee field
(10,177 revisions) does not establish that every home incurs the fee.

## January replay

Against the [January inventory](refresh.md#can-we-reproduce-the-change),
10,838 current revisions, no missing details or failed endpoints.
Read 1,976 purchase schedules and 4,114 simple direct credits. Only 820
had both. Among the [1,945 initial candidates](breadth.md#which-rules-to-tackle-first),
all purchases mapped, 808 had both sides, and 480 of those had no further
engine flags. Evidence checks still apply.

The separate private reader in `.enket/automatic/validate.py` compared
each constant or seasonal rate on every leap-year date, each timed price
at every weekday and hour in each month, daily charges, and all extracted
direct rates and dates against raw details. All matched. The
[portable tests](../../src/ingest/automatic.test.ts) cover missing units,
zero credits, calendar boundaries, and independent holds.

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
and [try the expanded edition](preview.md#january-comparisons).
