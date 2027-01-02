# Private price checks · P13c

## Frozen design

Start with [P13b](website.md#network-results) at `0ee40a5`. The [31 December inventory](inventory.md#feed-reconciliation) has 10,835 in-date residential revisions on 2,981 postcode and distributor combinations, plus the three manual supplies. Count each revision once across postcodes. Freeze the inventory, including exclusions, before comparing prices. Retain the original, reserved, and expanded regression populations separately.

- The [first sensitivity](results.md#independent-checks-and-priorities) is refusing stored sales. At 5006 that alone changes a $137.06 Origin lead to a $174.43 GloBird lead. At 2648 it changes the leader from Origin to EnergyAustralia. An ordinary competitor with lower supply charges could change both the size and the direction of the latter gap. Keep needs, equipment, and willingness common across retailers.
- Deliberately oversample the 894 Essential and 773 Victorian supplies with no useful answer. Choose two general circuit interval offers on all three Essential labels with complete daily clocks, explicit kWh units, and flat credits. Pair with the already reviewed evening sale, plus the Standard free window where listed. Restrict new checks to NSW clock examples, excluding 2880 and cross-border postcodes. In Victoria compare a matched flat and timed pair per network with two existing GloBird schedules. Require exact retailer sheets for missing units. These 24 distinct revisions include twelve previously reviewed somewhere. No postcode weighting for typicality, no new customer questions, and no new settlement model.
- Before seeing the new household results, reserve the Powershop family and the new Nectr pair on AusNet. For the latter use the first Victorian distributor in ascending SHA-256 order of `47/` plus its exact name. Check all five distributors. Keep the reserved cases out of calibration and rotate the seed and family on refresh. Retain the [older draw](../national/draw.md) for access, unusual tariffs, and jurisdiction boundaries. Cover all [four homes](../../test/plan-comparison.md#four-household-acceptance-cases) on every route, including WA and NT. Keep 0872 as a negative case.
- Separately check physical flows and prices. Include a deliberately corrupted answer, ties, and both [$50 tests](../../DECISIONS.md#approximate-yearly-costs). Reconcile the same first visits before and after adding offers. Inspect every change in the leading choice, including small differences. A missing price stays visible outside the ranking.

## Charging dates

A battery owner starting in July could see only two unavailable examples. The [built check](../../test/site/limited.spec.ts) reproduced this at both widths. [Offer details](../../site/LimitedOffer.svelte) now include the comparison date once alongside the January and June examples. Each date keeps its own revision, entitlement, physical limits, and unknown allowances. The December short offer has one conditional window and two holds. A disputed price still gives physical room only. No timer instruction or annual amount follows from the hours alone.

## New price evidence

**31 December 2026, 23:04 UTC.** Keep the [12:32 inventory](inventory.md#feed-reconciliation) and P13b release intact. Use a second decision instant for the new evidence. No scheduled ends fall between these instants. The local comparison year on the affected networks is 1 January to 31 December 2027. Rechecked five endpoints and all 24 exact market details against current listings at 23:02–23:03 UTC. All 24 detail hashes matched. Preserve both captures, the full offer IDs, timestamps, inclusion and exclusion lists, and the separate sheet checks in ignored `.enket/p13c/`. No review extension for existing rows.

The [selection](selection.mjs) adds 5,868 explicit postcode reviews. Check the source revision, distributor, clock, postcode, and independent projection before admitting a price. Do not use the single-network expansion rule to infer authority on another label. The two readers agreed on the whole projections and independently sorted annual keys. They use the same underlying evidence. The Python reader checks every hour of the week and the second reader uses [timed purchases](../../src/ingest/timed.ts) where the listed units support it.

- **Essential Energy** adds 2,754 rows. Alinta HomeDeal Connect interval and Powershop Power House have local peaks from 07:00 to 10:00 and 15:00 to 22:00 every day. The daily supply and usage rates before GST are $2.1282 and 32.93/18.88¢ versus $1.824488 and 36.6629/21.0172¢. The direct credits are 3¢ and 1¢ respectively. No assumed stored sale. Confirm interval metering, the tariff area, and Powershop’s card or direct debit at signup. Optional GreenPower excluded. Use the same Sydney solar example for each. Each detail names all three distributor labels explicitly. Hold 2880 and 21 cross-border codes per label for local checks. On Standard, just 259 postcodes match the [GloBird offer](https://www.globirdenergy.com.au/four4free-plan-terms-and-conditions/). Keep the [Origin solar check](https://www.originenergy.com.au/terms-and-conditions/origin-battery-earner-terms-and-conditions/) pending confirmation for non-solar homes. Check net metering, government credits, and the 50 kW inverter or export limit. Actual permission is unknown.
- **Victoria** adds 3,114 rows. For each network, matched the October flat and timed Nectr GreenPower revisions to ten retailer sheets by offer ID, class, network, local hours, release, supply, usage, and 1¢ direct credit. The [CitiPower flat](https://nectr.com.au/plan_pdfs/NEC802173MR.pdf) and [timed](https://nectr.com.au/plan_pdfs/NEC802183MR.pdf) sheets illustrate the unit check. Use the unrounded feed prices, with purchase GST added once. GreenPower included, referral excluded. Timed purchases change at 11:00, 16:00, and 21:00. Check the applicable network tariff. No controlled circuit or stored credit inferred. The climate examples describe typical demand. Use only the named offer’s units and network rates, keeping Melbourne solar and the same household needs. Independently checked all 16 [GloBird sheet variants](https://www.globirdenergy.com.au/offers-rates/all-tariffs/all-tariffs-resident/) for the ten exact December offers. Climate usage changes leave rate lines unchanged. Retain the [existing resolutions](../national/private.md) including the explicit first 30 kWh free, paid excess, shared export threshold, tiny positive underlying observations, and payment conditions. Confirm the smart meter and welcome pack.

### Choices to try

At **2311 on Essential Energy Standard**, compare the four reviewed estimates at their listed rates. With 10 kW of solar and 32 kWh usable, Origin leads at $378.41, ahead of GloBird at $808.79. Change one thing at a time.

| Change from the starting home | First estimate | What matters |
| --- | --- | --- |
| Keep stored solar | Alinta $839.27 | Direct credit still matters. Powershop is close at $869.97. Origin rises to $903.38. |
| No export at all | Powershop $935.95 | Lower supply charges matter more. Alinta costs $1,037.20. |
| Raise winter midday use from 18.8 to 28 kWh | GloBird $813.48 | The daily free allowance covers more heating. Origin costs $866.21. |
| Use 10 kWh of storage instead of 32 | Alinta $881.63 | Less remains to sell. Powershop costs $923.42 and Origin $931.15. |
| Refuse grid charging | Origin $379.34 | The small change does not warrant more household questions. |

With **a battery alone**, GloBird costs $1,191.91. Refuse grid charging and Alinta leads at $3,081.09 against GloBird at $3,325.95. [The portable comparison](../../src/national/compare.test.ts) isolates the same choice with invented prices. A 30 kWh allowance leaves 11.2 for charging after heating. Two conversion losses reduce it to 10.108. The yearly $619.92 example becomes $2,314.10 without charging. Flat stays $2,074.68. Raise midday use to 32 kWh with an unknown excess rate and the timed year is held.

## Household results

**All four homes can compare different retailers on 2,559 of 2,981 feed supplies.** The [earlier comparison](website.md#gains-against-p13a) gave 947 with solar and 942 without it. The gain is 1,612 and 1,617 respectively. Count postcode and distributor combinations, including overlapping Essential labels. These counts cannot estimate how many people can switch.

The same 112 TasNetworks supplies have one supported market year and a regulated alternative short of a year. On 239 Ergon supplies the two general tariffs support seasonal comparisons without solar. With solar, compare purchases only. Expiring export evidence prevents a seasonal net. The remaining 71 feed supplies have unverified listings alone. The three additional manual supplies support daily routines only.

| Home | Annual estimates | Reviewed rows without a year | Supplies with two leaders below $50 apart | Different summer and winter leaders |
| --- | ---: | ---: | ---: | ---: |
| Solar and battery | 8,838 | 617 | 0 | 1,749 |
| Battery only | 7,063 | 2,392 | 0 | 0 |
| Solar only | 8,838 | 617 | 784 | 1,343 |
| Neither | 7,063 | 2,392 | 0 | 1,732 |

These are the 9,450 reviewed feed rows and five manual examples. Another 2,841,987 possible feed matches remain unpriced. Each home gets 1,568 flat, 3,537 ordinary timed including seasonal, and 1,958 free-window yearly estimates. Solar adds 1,775 evening export schedules. Count each row once by purchase family, with the evening export family separate. Of 10,835 feed revisions, 58 have any review and 41 have at least one annual amount. Price support remains narrow.

### Network reconciliation

The last two columns count annual amounts and reviewed holds **with / without solar**. One number applies to all four homes. The [private replay](#reproduction) retains each individual result and reason.

| Distributor | Supplies | Different retailers | Annual amounts | Reviewed holds |
| --- | ---: | ---: | ---: | ---: |
| AusNet Services | 262 | 262 | 1,048 | 2 |
| Ausgrid | 228 | 226 | 678 / 452 | 0 / 226 |
| Citipower | 47 | 47 | 188 | 3 |
| Endeavour | 155 | 155 | 465 / 310 | 1 / 156 |
| Energex | 201 | 201 | 603 / 402 | 1 / 202 |
| Ergon | 242 | 0 | 0 | 478 |
| Essential Energy | 300 | 278 | 836 / 558 | 0 / 278 |
| Essential Energy Far West | 300 | 278 | 836 / 558 | 0 / 278 |
| Essential Energy Standard | 300 | 278 | 1,095 / 817 | 0 / 278 |
| Evoenergy | 26 | 26 | 78 / 52 | 0 / 26 |
| Horizon Power | 1 | 0 | 0 | 1 |
| Jemena | 62 | 62 | 248 | 3 |
| Power and Water | 1 | 0 | 0 | 2 |
| Powercor | 314 | 314 | 1,256 | 3 |
| SA Power Networks | 333 | 333 | 999 / 666 | 2 / 335 |
| TasNetworks | 112 | 0 | 112 | 116 |
| United Energy | 99 | 99 | 396 | 3 |
| Western Power | 1 | 0 | 0 | 2 |

### Which shortlist changed

Recompare the P13b price set on the same dates. **Every existing annual lead that changed was a Victorian solar-only home.** The same 11 summer leads changed. The free window still gives the lowest winter estimate on these supplies. Daytime demand absorbs solar before storage or export. Without a battery the house cannot carry the free energy into the evening. A flat direct credit now pays for midday exports that earn very little on the older schedules. Nectr’s lower midday purchase price helps in winter on AusNet and Jemena. Confirm the tariff before assuming the household can choose between single and timed rates.

| Network | Earlier supplies affected | Earlier annual lead | New annual lead | Next estimate |
| --- | ---: | ---: | ---: | ---: |
| AusNet | 2 | Classic $1,756.97 | Timed $1,664.07 | Flat $1,709.68 |
| Citipower | 3 | Classic $1,483.64 | Flat $1,433.60 | Timed $1,457.47 |
| Jemena | 2 | Classic $1,567.41 | Timed $1,487.78 | Flat $1,515.72 |
| Powercor | 2 | Classic $1,637.72 | Flat $1,589.24 | Timed $1,599.43 |
| United Energy | 2 | Four free hours $1,491.73 | Flat $1,483.99 | Four free hours $1,491.73 |

On United Energy the $7.74 gap hides $434.96 versus $531.34 over summer and $1,049.03 versus $960.39 over winter. That small annual difference may disappear with different use or payment. The seasonal leaders do not establish savings from switching twice. With both systems, five earlier winter leads changed across the overlapping Essential labels at 2648 and 2830. Powershop costs $566.49 against EnergyAustralia at $570.09. The lower supply charge narrowly compensates for the smaller credit. At 2830 Standard the free window already leads in winter. No other prior period leader changed.

**Small bills and credits.** Checked each distinct low first result with both systems. These are conditional Origin prices. Exported energy can offset supply and usage, with no guarantee of access or a cash refund. Values below are calculated separately before rounding.

| Network | Summer net | Winter net | Year | Year keeping stored energy |
| --- | ---: | ---: | ---: | ---: |
| Energex | −$328.31 | $311.16 | −$17.14 | $462.84 |
| Evoenergy | −$342.43 | $348.32 | $5.89 | $208.90 |
| Ausgrid | −$428.13 | $455.46 | $27.33 | $552.31 |
| Endeavour | −$413.71 | $474.80 | $61.08 | $586.06 |

On Energex the $696.68 credit includes 1,945.15 kWh of stored sales over the year. No export favours GloBird at $642.60 against $679.54. With a 25 kW solar stress case, larger credits depend on the same inverter clipping, export rights, and price terms. Check those conditions before relying on the order.

**Other reversals.** Across the edited examples, less winter solar, more heating, or zero export can favour free hours over evening sales in SA, Ausgrid, and Endeavour. In SA a smaller battery, higher reserve, or smaller inverter can do the same. With both systems on Essential, less saleable energy can favour Alinta or the previously reviewed EnergyAustralia discount where available. A zero export limit favours Powershop. Higher winter demand or poorer winter yield can favour the Standard free window. Without solar, refusing grid charging can return the lead to Alinta or EnergyAustralia there. An import limit of zero blocks the examples. No additional household question was needed.

**Limited supply.** Rechecked all [five local schedules](website.md#limited-supply-and-boundaries) for the fixed 2, 8, and 4 kWh loads. Moving 6 kWh gives $4.12 timed against $5.85 flat in Perth and $4.68 against $5.06 in Darwin. A 6 kWh paid refill delivers only 5.415 kWh, raising flat cost in Broome from $5.85 to $6.04. Moving appliances there saves nothing. Refusing the refill keeps the appliance option. No free assumption for forgone solar credit or an unverified remote address.

## Independent checks

The [private verifier](verify.mjs) checks each network, postcode, reviewed ID set, annual price or reason for withholding, seasonal net, first choice, tie, and financial closeness. The [website replay](website.mjs) separately checks the exact revision keys, complete listing population, and all returned comparison data in Chromium against Node. The 63 IDs are unique within this frozen study. A future capture needs fresh commitments and must distinguish any reused IDs.

- **Physical flows.** A separate Python calculation took the [monthly yields](../../design/solar-kwh-per-kw-day.csv) and shared hourly solar observations as inputs. It allocated hourly production against household needs, charged spare solar for evening and overnight demand, and compared the value of paid energy after 95% efficiency each way. It accounted for clipping, export limits, the reserve, later solar, and displaced export credit. The local night stays 4 kWh through clock changes. Applied weekday, seasonal, and fixed AEST prices on the actual dates. The power profiles and assumptions are shared inputs, so agreement cannot validate them against a real home.
- **Billing.** Separately repriced measured purchases, direct exports, and stored sales on 3,864 monthly example days for 322 cases across 34 revisions. These schedules repeat daily, with the same price throughout the night. Include 30 reserved cases. Weighted the months by calendar days. Compared the price and energy totals with the independent calculation. For the [original selection](../national/private.md#reproduction) also repriced all 365 days including clock and weekday changes. No purchase charge on exported energy, no discount on credits, and one supply charge per day.
- **What failed during review.** First, the sensitivity driver applied default UI settings after the edits. This undid changes including winter use and zero export. Apply each changed value to the resolved request and assert it reached the calculation. Second, the independent ledger originally shared a single limit across both sides of 20:00. The [late solar case](../../src/national/sunlight.test.ts) shows why released space can fill again. Conversely, a smaller battery cannot take the entire available free allowance. Limit each refill by actual free space. Finally, quartering Melbourne’s September yield gave 0.81 instead of 0.82 through binary rounding. Use the original integer hundredths. None required changing the worker or relaxing tolerances.
- **Outcome.** All 972 supported annual and seasonal comparisons across the 374 additional visits agreed within $0.0000001, including every change of lead. Rechecked 80 daily routine cases and five zero-limit holds separately. All 11,936 first visits agreed. The verifier rejected a $51 overstatement, a wrong first pick, and a zero replacing a hold. No final difference exceeded the ±$50 modelling target. Financial closeness separately uses strictly less than $50 on unrounded estimates. No leading ties in this capture. [Exact ties and boundary tests](../../src/national/difference.test.ts) remain independent.
- **Baseline and delivery.** Replayed the 36 distinct prior network and review sets for all four homes at both instants. Matched every previous yearly amount across all routes. Two new stores and the private server agreed on snapshot `5980c5db9e268912049d8593be04590555d0269dbc98be9cdf5aaf5aea6f5401`. Confirmed all 18 network files and the private label. The largest file is 2,239,568 bytes. The worker repeated 124 distinct priced comparisons with an exact reference offline. Checked both widths on 14 supplies with all four homes, plus unsupported 0872. The 2311 reversal also passed on the device clock offline. Tested the twelve scheduled ends at the exclusive boundary. No renewal or successor follows from this test.

### What remains uncertain

As of 31 December at 23:04 UTC, 10,777 feed revisions have no reviewed row. Keep [demand](../../src/national/shift.test.ts), [dedicated circuits](../../src/national/compare.test.ts), [subscriptions](../../test/integration/offers/subscription.test.ts), [wholesale exposure](../../test/integration/offers/amber.test.ts), [rewards](../../src/national/purchases.test.ts), and [compulsory control](../../src/national/access.test.ts) on their existing evidence boundaries. A scheduled zero cannot establish a free refill. The [demand discrepancy and unit queue](results.md#independent-checks-and-priorities) could change the shortlist. No general billing support for these held structures. Preserve both disputed Flow revisions for inspection only. The historical join still suggests access and remains separate. Keep the [legacy seasonal issue](../findings.md#remediation-review-follow-ups) for its own calculation path.

Check 2109 and 2314 on Ausgrid, the 22 Essential clock exclusions per label, and 4801, 4803, and 4813 on Ergon before extending those reviews. Do not borrow prices for [island, embedded, or private sellers](inventory.md#other-supply). Check tariff conversion, meter work, and export rights. Follow [source deadlines](../../ROADMAP.md#source-checks-throughout-p13), including the ten Victorian absences, GloBird successors, and Rimfire eligibility at the January boundary. Preserve the [owner decisions](../../review/release-readiness.md#questions-for-the-owner) on review capacity, coverage, hosting, and distribution. No release authority or household observation. Estimated agent time was about five minutes of active evidence review and seventeen minutes of engineering, verification, and reporting, with checks overlapping. No human minutes measured.

## Reproduction

Use the [P13b dependencies](website.md#replay) plus ignored `.enket/p13c/`. The private selection reads `additions.json` from `prepare.mjs`. Preserve `live/`, `docs.ndjson`, the ten PDFs, and their extracted text. The separate Python reader `ind.py` uses the raw inventory, original and reserved scopes, and second confirmation to reconstruct `pins.json`, `counts.json`, and `ids.json`. Keep `ledger.py`, `complete.py`, and their `prices.json` outside the app. These private inputs cannot be recreated from a fresh checkout or a new listing.

Run from the repository root. Preserve the archived worker and page
outputs used by `summary.py`. Compare the two fresh snapshot IDs.
The [verifier](verify.mjs) without arguments checks the original study.
With `--current` it checks a fresh worker replay from standard input.

On 1 January 2027 the [rules change](eligibility.md) required new file
and snapshot IDs. Independently serialised the frozen projections,
changing only the rules identifier on each network file and manifest
and recomputing their digests. Matched `5980c5db` under household-2
and `c5f8392c` under household-3. The 2 January household-4 build
gives `666008b8` for those inputs. All runs must meet the same original
price, membership, and ranking expectations. The frozen selection does
not establish current eligibility.

The historical worker query sets `estimateAtListedRates` to false.
Using today's website default added two annual prices at Ergon 4306
where the ledger withheld both. Preserve the original expiry test
for this replay. The rendered page uses the current website default.

```sh
out=$(mktemp -d .enket/prices.XXXXXXXX)
mise exec -- npm run build
mise exec -- node audit/market/website.mjs --prices --worker > "$out/worker"
mise exec -- node audit/market/website.mjs --prices --page > "$out/page"
mise exec -- node audit/market/verify.mjs --current < "$out/worker"
mise exec -- node audit/market/verify.mjs
```

For the additional private sensitivities run `meter.mjs` to produce `meter.ndjson` and the shared solar input. Run `checkledger.py` without arguments, then with `reserve`. Run `variants.py`, `routines.py`, `parity.mjs`, `prior.mjs`, and `summary.py` from the same store using root-relative paths. Use Node 26 via mise for JavaScript. Keep the earlier [inventory-only replay](website.md#replay) separate. The reduced [portable case](../../src/national/compare.test.ts) is available without the private archive.

The following calculations preserve the prices and assumptions used
on 31 December 2026. Today’s results can differ.

## Does winter consumption change the annual pick?

For a 3056 CitiPower home with 10 kW of solar and 40 kWh of usable
storage, keep Balanced and edit only winter consumption.
Use the [31 December sample](#new-price-evidence)
and the [whole-day profiles](whole-day.md#reproduce-the-profiles).
Each row gives annual costs in AUD. Both GloBird offers were reviewed
on this network as part of the Victorian price checks.

| Winter kWh/day | FOUR4FREE | CLASSIC | Nectr flat | Nectr timed |
| ---: | ---: | ---: | ---: | ---: |
| 11.1 starting example | $241.18 | $286.91 | $353.72 | $353.72 |
| 25 | $592.96 | $564.13 | $625.26 | $597.83 |

FOUR4FREE leads at the regional estimate. At 25 kWh/day, CLASSIC leads
by $28.83. A different spread of demand within the day could matter
at that margin. Check actual use and the network tariff before switching.

To repeat the independent hourly calculation, use the four CitiPower
revisions GLO820131MR, GLO820224MR, NEC802173MR, and NEC802183MR
from the Victorian sample. With 40 kWh usable and 10% protected, the
battery can deliver 34.2 kWh after discharge losses. Keep the original
hourly amounts for October–March. For the second row, multiply each
April–September hour by 25 divided by the unrounded mean kWh/day for
those 183 days. Round each hour to Wh before netting solar. Retain the
same solar production, tariff hours, and percentages for stored sales.
The independent ledger and the browser agreed on both annual leaders
to the cent. These are conditional examples at the archived rates.

## Evening exports in 2040

In the 31 December study for 2040 on Ausgrid,
[Origin Battery Earner](https://www.originenergy.com.au/solar/battery-plans/)
lists 29¢/kWh from 17:00 to 21:00 and 3¢/kWh otherwise. The
[Ausgrid offer](https://cdr.energymadeeasy.gov.au/origin/cds-au/v1/energy/plans/ORI1206296MRE1@EME)
covers the postcode. Its network tariff, metering, feed-in scheme, and system
limits still matter.

At 23:04 UTC on 31 December 2026, with 10 kW of solar, 32 kWh usable,
and the NSW profile, Balanced estimates a $602.71 credit for the year.
Under **Adjust preferences**, move **Spare stored solar to sell** from 50% to
zero. The estimate
becomes a $157.35 cost. The $760.07 difference uses unrounded estimates.
Actual spare energy and export permission depend on the home.

The [advice](../../site/routines.ts) uses the priced sale and a single
[daily window](../../site/offers.ts) in local time. A tiered sale shows
seasonal quantities beside the first rate, allowance, and subsequent rate.
Shared limits count direct and stored exports together. Withhold a fixed export
instruction for variable windows, unknown terms, blocked choices, and held
years. The [savings summary](../../site/ui/savings.ts) explains sales in the
alternative and the reference independently.
