# Evening exports and variable bills

Reviewed 1 January 2027 against the private January capture. Keep the
underlying detail and observation time untouched. These decisions
apply to the national comparison. The older Adelaide study remains
reproducible.

## AGL Three for Free

The generic page described 11 am to 2 pm. [AGL's state breakdown](https://www.agl.com.au/discover/home/renters-guide-to-free-elec)
specifies noon to 3 pm in SA. The incentive and structured tariff
for AGL1175228MRE2@EME both specify noon to 3 pm and 24 kWh a day.
The first fix at 4c00980 cancelled an old research hold at projection
time. That was redundant. [Normalisation](../../src/offer.ts) now
accepts the published tariff directly. No ID or digest exception
changes the national result. Only the [historical reset study](../sapn/resets.ts)
reproduces its prior classification. The 15¢ evening solar credit alone does not establish
stored export rights.

## Flow Power

The old block treated all adjusted rates as unpriceable. The
[monthly calculation](https://flowpower.com.au/residential/pricing/our-pricing/)
still depends on actual import times and wholesale prices. For a
shortlist, the owner wants useful annual estimates with the assumptions
in plan details. Use each matching general market offer’s structured
usage estimate and supply rate, adding GST once. This is a profile
estimate, not a forecast of the monthly adjustment. Do not add another
adjustment. Use the stated zero meter minimum when it is the only
amount, and warn that installation can cost more.

[4Free](https://flowpower.com.au/residential/flow-power-4free/) has
four separate 8 kWh allowances from 11 am to 3 pm local time. Unused
energy cannot move to the next hour. Charge excess at the listed paid
price. Victorian cards can omit the reset. Require the explicit
hourly and total cap in the variation and the matching structured block.
[Flow's export guidance](https://flowpower.com.au/residential/faqs/solar-batteries-evs/)
and [Happy Hour Plus](https://flowpower.com.au/residential/battery-happy-hour/)
support self-scheduled battery exports. Share the first 15 kWh from
5.30 pm to 9.30 pm daily across both kinds of solar export. Keep
the product's exact excess rate. No grid resale is modelled.

On SA Power Networks the January Happy Hour Plus revisions
FP11215331MRE1@EME and FP11215332MRE1@EME list 40¢ then 10¢,
and zero outside the window. Joining permits a two-way network
tariff where available. The trial closes to new customers on
28 February 2027. Recheck in July. The full-year illustration
continues current rates. At 5024 with 10 kW solar, 32 kWh usable,
Balanced, no controlled load, and the example 10 kW export limit,
the difference from Origin Battery Earner is within $50. Repeat
with a 5 kW export limit before treating the leader as a clear choice.

See [the pricing rule](../../src/ingest/flow-estimate.ts),
[its tests](../../src/ingest/flow-estimate.test.ts), and
[the AGL mapping test](../../src/ingest/market.test.ts).

## Replay

Compared cc6b86b7 to fe5daaca on 1 January. All 263 general Flow
market revisions have an import estimate. 165 have a matching shared
export tier. Unresolved exports can still prevent a solar estimate.
The comparison retained all 10,838 source revisions. Other changes
besides the one AGL revision were the ordering of existing reasons
and a daily allowance reminder on separate Flow circuits. No new price
was assigned to those circuits.

Under the website's listed-year setting in 5024, the example above
goes from 112 to 127 estimates. The four homes now have 127, 130,
120, and 130 annual estimates respectively in the order solar and
battery, battery alone, solar alone, and neither. Strict end dates
in the research ledger still withhold the short Flow offers.

| Change from the opening example | Happy Hour Plus credit | Battery Earner credit |
| --- | ---: | ---: |
| None | $489.92 | $457.28 |
| Limit exports to 5 kW | $311.42 | $318.45 |
| Add 10¢/day before GST for Flow metering | $449.77 | $457.28 |

The fee is a sensitivity, not a quoted price. Increasing Flow's
purchase rate by 10¢/kWh alone made no difference for this particular
home because the example bought no energy on that plan.
