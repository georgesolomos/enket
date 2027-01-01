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
