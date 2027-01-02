# Would a market offer beat my hot-water tariff?

**2 January 2027 UTC · P13e.3b · private edition 4a8bd72c.**
At 3061 on AusNet, with 10 kW solar, 32 kWh usable, Balanced, and
controlled load, Origin Battery Earner estimates a $545.97 annual
credit. CovaU Basics previously led at $71.21 to pay. The difference
is $617.18. Turn off stored sales on that shortlist and CovaU wins.
Check net metering, export permission, inverter limits, government
scheme eligibility, the actual meter fee, and access to credits.

[Origin's terms](https://www.originenergy.com.au/solar/battery-plans/origin-battery-earner/)
allow self-scheduled exports. The five October residential sheets list
26.5¢/kWh from 5 to 9 pm local time every day and 1¢ otherwise. Each
lists one daily price plus controlled consumption. Installation charges
can vary. Keep the published import and export prices and the existing
battery review. The new assumption concerns only the daily charge.

| Network and October offer | Daily incl. GST | Circuit incl. GST | Annual credit | Advantage over previous pick |
| --- | ---: | ---: | ---: | ---: |
| [AusNet](https://www.originenergy.com.au/content/dam/pricing/2026/26Oct26/OR2803039MR.pdf) | 122.98¢ | 22.11¢/kWh | $545.97 | $617.18 |
| [CitiPower](https://www.originenergy.com.au/content/dam/pricing/2026/26Oct26/OR2803041MR.pdf) | 99.99¢ | 16.59¢/kWh | $641.97 | $675.20 |
| [Jemena](https://www.originenergy.com.au/content/dam/pricing/2026/26Oct26/OR2803043MR.pdf) | 112.97¢ | 21.41¢/kWh | $584.04 | $649.66 |
| [Powercor](https://www.originenergy.com.au/content/dam/pricing/2026/26Oct26/OR2803045MR.pdf) | 124.96¢ | 17.26¢/kWh | $549.36 | $645.77 |
| [United Energy](https://www.originenergy.com.au/content/dam/pricing/2026/26Oct26/OR2803047MR.pdf) | 108.02¢ | 17.26¢/kWh | $611.19 | $638.50 |

All five sheets give a release date of 21 October 2026. The directory
date differs. In the AusNet example, $1.118 before GST × 1.1 × 365
gives $448.877 supply. Add $48.41437755 purchases, then deduct
$1,043.258885796945 exports. Round only after comparing.

## How much could an extra charge matter?

The initial private test added 10¢ a day **before** GST to each
candidate separately. This added $40.15 a year. In the five cases
above Origin still led by $577.03 to $635.05. The site illustrates
10¢ a day **including** GST, or $36.50 a year before discounts.
Neither number is a quoted fee.

For a home with neither system in 3000 on CitiPower, 1st Emerald
1ST787453MR leads OVO811730MR by just $1.15. If only the leader pays
an extra 10¢ a day including GST, OVO leads by $35.35. Across the five
networks, the same household's leads range from $1.15 to $30.62.
Check both fees. An equal addition to both bills leaves the gap alone.

The battery-only household now prefers [Red Power5](https://www.redenergy.com.au/red-power5).
Check the smart meter and time-of-use tariff. The first 15 kWh
between 11 am and 4 pm are free on general supply only. The model
keeps hot water out of that allowance. The two battery examples
kept their annual picks with the extra 10¢ before GST on the leader
alone. These comparisons cannot establish how often actual households
will save.

## What evidence supports an estimate?

Start with the [440 revisions](circuits.md#what-changed-across-the-market)
where the circuit charge alone prevented an annual comparison on at
least one supply with both systems. All 440 retain an absent field in
the January archive. This review covers one source of uncertainty.
The other 718 with restricted sign-up and a missing fee remain outside
this study. Keep market prices independent of the Victorian Default
Offer.

Use the detailed residential rate table. The headline examples exclude
controlled consumption. For each matched sheet check the exact offer
ID, offer class, network, Melbourne release date, main supply in
cents/day, and dedicated consumption in cents/kWh against the feed
after GST at the sheet's precision. Require a single daily charge
alongside controlled usage. A repeated daily rate in three successive
seasons must agree in every season. Check available climate variants
separately. Never add separate season charges together.

- Matched 541 sheets for 378 revisions, comprising 299 market and
  79 standing offers. The [reviewed scopes](../../src/ingest/circuit-revisions.ts)
  cover ENGIE 67, Origin 60, Red Energy 52, GloBird 30, Lumo 27,
  Sumo 26, 1st Energy 25, EnergyAustralia 25, OVO 19, AGL 10,
  Momentum 10, Nectr 10, Next Business Energy nine, and CovaU eight.
  This is a tariff estimate. A sheet with one daily price cannot
  guarantee an individual installation costs nothing extra.
- Held 62. [Alinta](https://www.alintaenergy.com.au/residential/electricity-and-gas/products/victorian-energy-fact-sheets)
  denied access to its sheet page (39 revisions). No matching sheets
  established for ten [Powershop](https://www.powershop.com.au/energy-rates-and-prices)
  or two [CovaU](https://signup.covau.com.au/fact-sheets) revisions.
  COV763351SR returned a sample document. Ten [Momentum](https://www.momentumenergy.com.au/energy-prices)
  documents carried other offer IDs. Preserve usage where supported.
  No retailer-wide permission to fill gaps.
- Preserve the [separate fee review](../../ROADMAP.md#p13e5-remaining-national-pricing-coverage)
  for GreenPower and other conditions. The circuit decision neither
  resolves other charges nor alters joining conditions.

The [compiler](../../src/ingest/circuit-sheets.ts) requires the reviewed
scope including the archived digest covering geography, rate periods,
and other terms. A changed source, tariff class, distributor, date,
supply amount, or circuit observation cannot inherit the decision.
Keep explicit charges authoritative. The existing catalogue carries
the estimated increment and its explanation together. Recheck the
review at the July tariff reset. Offline estimates use their edition's
terms and cannot verify the next price.

## What did households gain?

Same website opening request on both editions, with each circuit answer
separately. All 2,984 supplies and four homes were included, even where
there was no circuit option. Every previous annual price survived.
All **No** results were unchanged. With **Yes**, all new comparisons
were on the same 784 Victorian supplies already covered by P13e.3.

| Home | Additional annual comparisons | Annual picks changed | Summer picks changed | Winter picks changed |
| --- | ---: | ---: | ---: | ---: |
| Solar and battery | 58,947 | 784 | 784 | 784 |
| Battery only | 56,595 | 784 | 784 | 784 |
| Solar only | 58,163 | 0 | 0 | 0 |
| Neither | 55,811 | 784 | 784 | 784 |

Counts include an offer once per applicable postcode and distributor.
The combined ledger independently gained the same numbers. No gains
in the number of supplies with a pick. The earlier unsupported
circuits and solar gaps remain. All 1,512 comparisons of the 378
reviewed revisions across four homes matched the calculation using
every date for both seasonal charges and annual amounts.

## Reproduce privately

Use [the private procedure](processing.md#repeat-a-private-comparison)
with market-jan01, .enket/circuits/baseline.json, a fresh destination,
and 2027-01-02T01:05:24Z. Rebuilt the same 4a8bd72c bytes independently
from 066b96ef. Processing found 10,838 current revisions, no missing
details, no dependency changes, and no alerts. Compare 81,787 grouped
records by scope. Apart from the review instant, only the 378 circuit
fees and warnings changed. Archive the new assessment separately from
the preview and default refresh selectors.

Keep .enket/circuit-sheets/ private. Its review.csv lists all 440
decisions. The original documents and decisions.json preserve the URLs,
PDF digests, and source scope. Run prepare.py from that directory with
the January capture present to reproduce the commitments in scratch.
Verify all document digests before relying on a previous review.
Confirm replacements against the retailer before renewing the review.
Keep the PDFs and extracts out of the public build. Reassess reuse
before release.

From the repository root run the private run.sh via mise with a new
output name and a store path. Compare the grouped outputs to before
and after, expand the postcode groups as in report.py, and check all
23,872 rows in households.csv. Check fee sensitivity separately from
the [website's opening settings](../../site/comparison.ts).

### Size and cold visits

The largest decoded object including its wrapper stayed at 2,789,169
bytes, below 4 MiB. On Ausgrid 2113 with both systems, **No**, and
fresh Chromium 161.0.8219.4 contexts on the same Mac over loopback,
Origin kept its $602.71 annual credit. Timed final supply submission
to usable picks against the [previous visits](circuits.md#size-and-cold-visits).

| Width | 066b96ef, ms | 4a8bd72c, ms |
| --- | --- | --- |
| 390 px, emulated touch | 2,897, 2,885, 2,894 | 2,899, 2,626, 2,626 |
| 1,434 px | 2,851, 2,853, 2,846 | 2,570, 2,568, 2,850 |

The new ranges span 273 and 282 ms. Three visits cannot establish
a speed improvement. Checked the real 3061 switch, meter warning,
shortlist, sale reversal, and restoration offline on both widths
with 320 px reflow and enlarged text.
