# National comparison register

## Baseline

On 1 January 2027, at 04:22:20.989 UTC, an Ausgrid home in 2113
without panels could compare seven annual prices. Refusing grid charging
[changed the choice](processing.md#do-the-new-offers-change-a-choice).
Most alternatives still lacked an answer.

Replayed December and January through the [processor](process.mjs) and
the complete January capture against the [expanded store](breadth.mjs)
at `25e964a`. No failed endpoints or missing details. The 829 ended
revisions are outside the 10,838 current ones at the decision instant.
Count distinct endpoint, ID, and update once across 15 network labels
and 37 endpoints. The three supplementary networks stay separate.

| Extracted | Market | Standing | Regulated | Endpoints | Networks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Inventory | 8,674 | 2,135 | 29 | 37 | 15 |
| General purchases without separate load | 2,129 | 485 | 7 | 35 | 15 |
| General purchases on separate plans | 3,598 | 685 | 14 | 31 | 15 |
| Direct credit candidates | 5,299 | 1,356 | 29 | 30 | 15 |

Only 1,777 general plans and 2,900 separate plans had both schedules.
The latter still need a circuit decision. Compare the four first visits
with 10 kW of panels and 32 kWh usable where owned.

| Home | Ranked market / standing / regulated | Endpoints | Networks | Switching exclusions | Other reviewed gaps | Never reviewed |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Both | 51 / 4 / 0 | 7 | 14 | 1 | 16 | 10,766 |
| Battery | 45 / 4 / 0 | 6 | 14 | 9 | 14 | 10,766 |
| Solar | 51 / 4 / 0 | 7 | 14 | 3 | 14 | 10,766 |
| Neither | 45 / 4 / 0 | 6 | 14 | 9 | 14 | 10,766 |

Every home had 2,838,293 listing matches without review out of
2,851,730. A revision priced on one supply can have unreviewed
neighbours. The [ledger](breadth.ts) records individual reasons for
equipment and closed enrolment exclusions. A dispute stays open.

### Priorities

1. **Delivery and approval.** Essential Energy Standard has 1,583
   revisions and already takes 3,233,240 projection bytes. Repeating
   even a 1 kB price on every supply match would take about 2.85 GB
   nationally. Only 72 revisions have any reviewed rows. Requiring a
   bespoke decision before interpreting each ordinary offer stops
   otherwise supported rates reaching the household.
2. **Comparable energy.** Keep all household use fixed. A separate load
   affects 6,411 revisions. Of 4,297 with general rates, 2,213 have one
   dedicated entry with a daily price, before date and applicability
   checks. A missing daily price or an expired circuit needs evidence.
   Neither justifies dropping the general schedule.
3. **The annual cost.** See the [overlapping flags](processing.md#when-to-update-the-engine).
   Separate the 2,578 discount plans from 5,011 with incentives.
   Check payment assumptions, bases, and expiry. Event fees need no
   move or disconnection in an ordinary year. A meter minimum alone
   cannot establish a recurring fee. A missing credit need only affect
   homes that export. Among 2,900 multi-credit plans, 1,326 have one
   single retailer entry alongside one government entry.
4. **Tariff interpretation.** Across purchase blocks, 786 stepped
   entries have identical unit prices throughout. Distinct tiers need
   an allowance, reset, and excess. Of 1,701 demand observations,
   1,201 have positive prices and equal start and end times. Descriptions
   can specify narrower windows and kW even when fields say kWh.
   Resolve the conflict before recommending a refill. Keep the
   [variable-price and control holds](processing.md#when-to-update-the-engine)
   visible. A subscription price alone cannot price spot purchases.
5. **Evidence and time.** 1,218 current revisions have an explicit end.
   Check the actual horizon. Keep the [WA and NT limits](website.md#limited-supply-and-boundaries)
   and manual approvals. Never transfer a correction on name alone.

The 328 baseline visits across distinct combinations of reviewed terms,
site settings, and listing group sizes found 12 shift examples per home.
One further revision supplied seasonal nets with solar and three without.
These are partial results within the gaps above. Reconcile the full
supply ledger separately.

## Shared terms

Rebuilt the same assessment at the same instant in
`.enket/nation/packed`. Reconstructed all 13,442 rows including five
supplementary rows and compared each field against the original.
The [scope check](breadth.mjs) matched every revision line byte for
byte. All 328 canonical household replies including source ages matched.
The separate diagnostic list of versions changed insertion order on
some routes. The actual display keys, prices, picks, and holds matched.
All extraction, annual, partial, exclusion, and gap counts in the
baseline tables still apply.

| Network | Before, projection bytes | After | Rows stored |
| --- | ---: | ---: | ---: |
| Essential Energy Standard | 3,233,240 | 648,524 | 8 |
| Ausgrid | 2,950,280 | 602,977 | 8 |

Keep the decoded 4 MiB bound while measuring expanded prices. The largest
January network has 439,248 revision and postcode matches. Bound the
expanded price index at one million per network to catch unexpectedly
large expansions independently of byte size. Report a failed build
instead of truncating the comparison.

## Automatic components

At `1f21cd0` the ordinary reader excluded a whole year even when
only a separate benefit was unresolved. The new [compiler](../../src/ingest/compile.ts)
applies [calendar and tier rules](../../src/ingest/tracks.ts) and
[conditions](../../src/ingest/conditions.ts) separately to each detail.
This milestone changes no household prices. All four baseline outcome
rows still apply.

| Compiled track | Distinct revisions | Market | Standing | Regulated | Endpoints | Networks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| General purchases including separate offers | 10,043 | 7,967 | 2,047 | 29 | 36 | 15 |
| Direct retail exports | 9,470 | 7,625 | 1,816 | 29 | 32 | 15 |

The independent Python pass in `.enket/nation/verify.py` checked every
compiled purchase against source cents, block volumes, clock, daily
supply, every calendar date for coverage, and all weekday half-hours
per tariff period. The first check expected identical zero steps to
collapse. The compiled zero still has a threshold. Compared the actual
prices on both sides. Of the remaining 795 purchases, 284 are wholesale,
230 adjusted, 173 unresolved, 60 share split allowances, and 48 have
uncertain resets. Do not promise free charging on the 31 battery offers
with zero rates throughout. Check allowances and control.

Follow the [contract clock](https://consumerdatastandardsaustralia.github.io/standards/#energyplancontractv3),
[tariff](https://consumerdatastandardsaustralia.github.io/standards/#energyplantariffperiodv2),
[export](https://consumerdatastandardsaustralia.github.io/standards/#energyplansolarfeedintariffv3),
and [discount](https://consumerdatastandardsaustralia.github.io/standards/#energyplandiscounts)
schemas. An omitted contract clock defaults to AEST. A period may specify
its own clock. Omitted units default to kWh and omitted block periods to
a year. The feed also uses the literal day for some daily export steps.
Treat midnight to midnight as a whole day only when the complete week
admits exactly that interpretation. Adjacent half-hours must cover the
week without gaps or overlaps. A sole standard retailer option assumes
no government scheme or network export variant. Require confirmation.
Preserve the earlier narrow reader for historical checks.

## First private household pass

**Diagnostic only.** Snapshot `4d07f13e` at 04:46 UTC in
`.enket/nation/full`. The [builder](automatic.mjs) preserves existing
reviews and replaces the remaining listings with conditional costs or
specific holds. Its calculated commitments check integrity only.
No independent approval, publication pin, signature, or pointer.

In 2113 on Ausgrid the first comparison with both systems showed
730 annual estimates. Origin Battery Earner still led at a $602.71
credit. Selecting a separate circuit alone changed the leading cost
to $155.79. That pass lacked independently verified battery export
rights on newly processed variants. Recheck before relying on it.

[Network results](outcomes.mjs) and [scope reconciliation](coverage.mjs)
accounted for all 2,851,730 supply matches and all four homes.
Count a revision once by its strongest result across supplies. Partial
means an energy cost or shorter comparison without an annual rank.
Count an equipment or enrolment exclusion ahead of any partial result
on that same supply. An annual result still requires confirmation.
The five WA and NT strategy rows are separate from the feed.

| Home | Annual market / standing / regulated | Annual total | Endpoints | Networks | Partial | Excluded | Gap |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Both | 3,865 / 819 / 6 | 4,690 | 26 | 15 | 6,048 | 70 | 30 |
| Battery | 4,129 / 904 / 6 | 5,039 | 29 | 15 | 4,263 | 930 | 606 |
| Solar | 3,865 / 819 / 6 | 4,690 | 26 | 15 | 5,219 | 376 | 553 |
| Neither | 4,126 / 904 / 6 | 5,036 | 29 | 15 | 4,253 | 943 | 606 |

The component counts above still apply. The largest projection took
2,625,071 bytes on Essential Energy Standard. Ausgrid took 2,584,051.
A first Chromium visit on loopback at 1434 px took 16.6 seconds
including network confirmation. An offline circuit change took 1.8
seconds. Checked the second batch of rows and both circuit answers.
The first sweep exposed a division by zero on sites without a yield.
Guarded the mean, reran the affected four networks, and reconciled
the whole inventory again. The correction holds the absent average.

**Review flags.** Rechecked 172 exact details across 12 complete
retailer listings. All matched January bytes. The
[AER hours](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Solar%20Sharer%20Offer%20fact%20sheet%20-%20DMO%208%20final%20determination.pdf#page=3)
are local. The [ENGIE description](https://engie.com.au/help-centre/understanding-the-solar-sharer-offer)
mentions three hours, yet the Ausgrid standing detail
`ENG1118321SRE2@EME` has four hours in AEST. Check the extra hour,
access, and reset before ranking. Origin Battery Charge has billing
period wording beside daily export steps. The source of the energy
matters on [Battery Evening Export](https://nectr.com.au/battery-evening-export/)
and [Battery Earner](https://www.originenergy.com.au/solar/battery-plans/origin-battery-earner/).
The [new ZEROHERO terms](https://www.globirdenergy.com.au/energy-saver/zerohero/)
allow self-scheduling but retain participation conditions. The
threshold at exactly 0.03 kWh and the treatment of other export credits
need care. Preserve that uncertainty.

A separate calculation in `.enket/nation/independent.mjs` used the
published regional Wh profiles and staged schedules for households
without either system. Rebuilt clock intervals, seasonal demand,
dedicated consumption, step balances, daily charges, tax, membership,
and discount bases without the engine. The initial check differed by
less than 0.04 cents on two SA offers. The AEST allowance was already
partly used on the previous local day. Including that usage reconciled
all 6,596 region and revision examples across 4,988 automatic revisions
within $0.0000001. This is separate from the raw purchase check and
does not verify battery dispatch.

## Revised comparisons

Snapshot `a7e599a8` in `.enket/nation/candidate`, 05:00:40 UTC.
The same four homes, inventory, and counting rules as the first pass.
The largest projection used 2,663,467 bytes. The private per-network
ledger records each local outcome, including a hold where the same
revision ranked on another supply.

| Track | Market | Standing | Regulated | Total | Endpoints | Networks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Purchases | 8,027 | 2,047 | 29 | 10,103 | 36 | 15 |
| Retail credits | 8,266 | 1,864 | 29 | 10,159 | 32 | 15 |

| Home | Annual market / standing / regulated | Annual total | Endpoints | Networks | Partial | Excluded | Gap |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Both | 4,450 / 771 / 6 | 5,227 | 26 | 15 | 5,511 | 70 | 30 |
| Battery | 4,219 / 816 / 6 | 5,041 | 29 | 15 | 4,311 | 940 | 546 |
| Solar | 4,450 / 771 / 6 | 5,227 | 26 | 15 | 4,732 | 386 | 493 |
| Neither | 4,216 / 816 / 6 | 5,038 | 29 | 15 | 4,301 | 953 | 546 |

On Ausgrid at 2113, with both systems on a separate circuit, Origin
Battery Earner now leads at a $575.25 credit. The ordinary circuit still
gives a $602.71 credit. Checked 65 exact network decisions across 45
revisions against the above Origin and Nectr terms. Only matching local
hours, control, and prices allow stored solar. Four other Origin variants
start at 4 pm. Keep those on direct exports. Check the export register,
permission, and ability to run the timer before switching.

With a battery alone, [SolarMax](https://www.covau.com.au/solar-battery/)
shows $799.39 on general supply. Check the smart meter, residential
eligibility, absence of controlled load, and 50 kWh free limit. Choosing
a separate circuit changes the lead to Kogan at $966.01. Solar alone
shows Nectr at $807.52 against $810.35 on general supply. Without either
system, Sumo gives $1,816.92 against $1,826.38 for the separate option.
Reproduced the four choices on loopback, alternating 1434 and 390 px.
Initial visits took 13.59–19.72 s under load. Offline circuit changes
took 0.54–1.32 s. Checked pagination and narrow solar reflow.

The second primary-source pass matched 171 selected details across six
endpoints. The sets overlap. The compiler shares split purchase
allowances, uses explicit daily tier language, and models advertised
billing averages across calendar months or quarters. Bill dates,
payment, export rights, and the consumption split can change a close
choice. Applied stated GST-inclusive daytime rebates on general usage
only. Held conflicting standing hours. Rechecked 10,103 purchase
calendars and 6,556 annual examples across 4,990 automatic revisions
without either system. No differences above $0.0000001.

For the [monthly demand rule](../../src/ingest/peak.ts) on 1 January,
[ActewAGL](https://www.actewagl.com.au/legal/pricing-information/how-demand-pricing-is-calculated)
specifies the maximum half-hour, 5–8 pm AEST, despite daily measurement
fields. [Ergon 14C](https://www.ergon.com.au/retail/residential/tariffs-and-prices/residential-tariffs)
uses the [4–9 pm window](https://www.ergon.com.au/network/manage-your-energy/tariffs/residential-tariffs)
and daily multiplication despite monthly charge fields. The January
$0.2423655 becomes $0.26660 per kW per day rounded to five decimal
places. Keep the feed precision and check the displayed rate. Six and
four details respectively fit these patterns. Meter charges and end
dates remain independent. Hourly demand held level within the hour can
understate peaks. Other conflicting units and windows stay open.

## Supplementary supply

The 05:07 UTC private edition `045b5c7d` adds three conditional days.
All 15 feed projections matched the previous pass exactly. Reused their
ledger on the same local dates and recomputed the three manual networks.
The revised comparison tables still apply. Separately, each home now
has eight daily examples across four manual sellers on three networks,
with no annual ranks. The [existing restrictions](website.md#limited-supply-and-boundaries)
continue outside the examples. Keep source prices GST inclusive.

* The [Synergy tariff sheet](https://www.synergy.net.au/-/media/Files/PDF-Library/Standard_Electricity_Prices_Charges_brochure.pdf)
  matched the private copy at 05:03:53 UTC on 1 January. In 6000, at
  equal use across the 12 night hours, the EV Add On costs $6.80.
  Moving 6 kWh to midday brings that to $4.01 against $4.12 on Midday
  Saver. Check the registered plug-in vehicle, meter, and upgrade fees.
  The invitation-only Community Battery day costs $5.42 including
  90 cents for the first 4 kWh overnight. The included energy must be
  used during 9 pm to 9 am. A1 costs $5.85.
* The [Rimfire pricing sheet](https://rimfireenergy.com.au/wp-content/uploads/2026/09/2026-27-Energy-Pricing-Sheet.pdf)
  also matched. In Darwin City 0800, Standard Anytime and Jacana
  Standard both cost $5.06 for 14 kWh. Transferring, discounts, solar
  terms, and metering need separate checks. The timed Rimfire offer is
  existing only. Retain the July 2027 boundary and the remote and
  prepayment gaps. No extension of Broome town coverage.

Checked original fields visually, calculated the three daily totals
separately, and checked all 12 first visits on loopback in Chromium
with network access disabled after load. The initial test selected
both hidden and visible page roots. Scoped it to results and repeated.

## Maintenance replay

The [new collector check](processing.md#repeat-a-private-comparison)
found 2,627 structural signatures in January, 18 absent from December.
Against December’s 10,835 current revisions, 68 January IDs appeared
or changed source and 65 earlier IDs were absent. Check these before
inferring withdrawal. No December household pricing was assumed.

Rebuilt every January scope from `045b5c7d` in a separate store at
05:10:30 UTC. The resulting `4e04be91` had zero lost annual comparisons.
All 18 network ledgers matched exactly after sorting and excluding
snapshot headers. This includes every amount, partial result, reason,
and scope. The [revised counts](#revised-comparisons) and eight manual
examples apply unchanged. This checks deterministic reuse. The portable
tests exercise real losses in simulated updates.

## Dense worker replay

The worker still verifies every network scope and digest. It now
derives the requested local keys after that check, before comparison.
Changing postcode inside the loaded network needs no request. The
[parity test](../../src/ingest/share.test.ts) compares separate local
visits, a return visit, and the complete index. The expanded January
test at 2113 repeated all four household choices, the 40 to 80 row
transition, and both offline circuit answers. First visits took
10.60–17.64 seconds under concurrent browser and replay load. These
are observations on an emulated phone and Mac desktop. The initial
delay still matters. Kept the 15-second download and verification
budget distinct from calculation and display time. All coverage counts
and prices from the maintenance replay still apply.

## Completing the price checks

**1 January 2027, private only.** Rechecked 90 exact CovaU and ENGIE
details against complete current listings. The [SolarMax product
terms](https://www.covau.com.au/solar-battery/) specify a 30 kWh
premium between 6 and 9 pm, then 5 cents. The five Victorian details
put 10,950 under a daily label. Use the product’s 30 kWh daily cap
on those exact revisions. The five eastern feed variants already
give that daily quantity in separate time blocks. Keep those AEST
clocks, the Victorian local clocks, and the original dates. Direct
solar goes first. Allow only profitable additional stored solar up to
the shared limit unless the excess price also justifies a sale.
This treatment is bound to 12 network decisions, including three
Essential Energy labels. Confirm the meter, hours, battery rights,
and EV overnight eligibility. The $799.39 example uses that EV rate.

The 80 Victorian GreenPower packages state a fixed daily $0.1428
inclusive charge and describe the same amount as 14.28 cents beside
a rounded $0.14 fee. Use the precise charge once, separately from the
usage and supply discount. For example, see `ENG818970MR@VEC`.
A matching $25 monthly membership and $300 fee establish an annual
access charge on 25 wholesale offers. Neither establishes spot costs.
Joined metered export tiers only across matching hours, dates, and
schemes. The first revision of the new reader missed a third tier.
Checked the second volume and explicit excess separately.

The `fdcfbbfb` pass took 10,103 purchase schedules and 10,282
direct credit schedules (8,377 market, 1,876 standing, and 29
regulated across 32 endpoints and 15 networks), before the five
volume corrections. It reached 5,280 / 5,081 / 5,277 / 5,078 annual
prices in both / battery / solar / neither order. The earlier
separate enrolment and equipment counts held. No lost annual scopes.

### Conflicting free allowances

Rechecked all 48 exact details with yearly or omitted periods beside
free purchase steps. The initial Red Energy pages repeated an ID.
Repeating at 950 entries per page gave a complete unique listing.
All details matched. The [AGL offer](https://www.agl.com.au/residential/energy/solar-sharer-offer)
and matching incentives confirm the daily cap. Across all brands,
43 details specify the daily volume and suitable hours. The remaining
five Dodo offers state daily availability and an annual block. The
[determination](../sapn/solar-sharer.md) ends before the full year.
Check the continuing reset and excess charge. Do not transfer the
guarantee to unrelated plans.

At `5d93d02d` the full replay reached 5,299 / 5,104 / 5,296 / 5,101
annual prices. No annual or partial coverage disappeared on any supply.
The [controlled load schema](https://consumerdatastandardsaustralia.github.io/standards/#energyplancontrolledloadv2)
specifies a kWh default. It gives no default price or applicable days.
Checked 25 further ENGIE details on SA Power Networks. A single AEST
price covering 11 pm to 6 am covers local midnight to 4 am throughout
the supported zones. Restricted this rule to undated rates. Some other
plans omit days on the after-midnight window or have already ended.
Do not assume a running appliance can use a specific circuit.

### Which change matters?

Using the same 5,457.849 kWh of household demand on Ausgrid 2113,
the solar-only home favoured general Nectr at $810.35 when a quarter of
midnight to 4 am use ran on a separate circuit. The separate Nectr
example cost $812.07. At half it became cheaper at $807.52. At three
quarters ENGIE took the lead at $791.85. Confirm usage on the second
register. None of these differences clears the $50 close threshold.
With both systems, changing the split changed the dedicated estimate,
while Origin remained ahead on general supply. Declining stored sales
alone changed the general lead from a $602.71 Origin credit to a $6.40
GloBird credit. An assumed sale is never a permission.

The private independent calculation in `.enket/nation/leaders11.mjs`
uses every day of dispatch, reassigns prices on the contract clock,
recalculates tiers, supply, discounts, and tax, and checks each
interval’s energy balance, simultaneous charging and discharge, reserve,
inverter, export limit, efficiency, and night carry. This verifies
physical consistency on modelled flows. It cannot establish actual load
shape, weather, equipment response, eligibility, or retailer settlement.

### Full verification before complementary allowances

The `0cfbcc6c` pass at 05:27:40 UTC reached 5,319 / 5,124 / 5,316 /
5,121 annual estimates. Exactly one projection changed from `5d93d02d`
after accounting for the build time on the same local date. Reran that
network and reconciled all 18 against the feed. No annual or partial
losses. The [per-pass counts](counts.md) distinguish strong results
anywhere from conditions on each supply. The direct export reader
mapped 10,282 tracks before corrections. The 10,146 purchase schedules
comprised 8,041 market, 2,076 standing, and 29 regulated across 36
endpoints and 15 networks. Rechecked all calendars against raw fields.

Repriced 6,643 no-system examples across 5,073 automatic revisions
independently. All agreed within $0.0000001. The 24 full-flow examples
at 2113 on Ausgrid and 2321 on Essential Energy Standard included ties,
each circuit leader, and the CovaU sale. All balanced and matched.
The no-system 2321 lead at $2,229.04 requires the Seniors Card check.
The first visit with solar alone gave $1,048.72 on general supply.
These checks use the 2027 reference demand, not a prediction for a
specific meter.

Initial desktop inspection found the circuit explanation overlapping
the catalogue. Separated its layout from the chart caption and added a
[regression](../../test/site/scheduled.spec.ts) for desktop and phone.
The private walkthrough needed the preferences panel open before
changing the sale slider. Repeated the four visits, offline circuit
answers, page expansion, sale refusal, and selected narrow reflow.
Inspected the corrected desktop and phone pages. First visits took
12.75–19.28 seconds with concurrent work.

## Additional product evidence

On 1 January, checked 147 further details across six complete
retailer listings and ten Victorian Battery Charge details separately.
Each matched its archived SHA-256. Reconsidered the initial conservative
hold on every missing free quantity. Some retailers specify the limit
outside the price array. Bind that evidence to the exact class, revision,
distributor, and matching local hours. Keep unverified excess costs held.
If all the household’s use fits within the known limit, the missing
excess need not hide the annual estimate.

* [OVO Free 4](https://pages.ovoenergy.com.au/the-free-4-plan) describes
  eligible use up to 24 kWh a day. The [fair use policy](https://www.ovoenergy.com.au/terms-fair-use)
  addresses repeated excess. It gives no marginal excess rate. Use
  eligible household energy first. Keep separate load outside it.
  The [standing Solar Sharer](https://helpdesk.ovoenergy.com.au/HelpCentre/s/article/What-is-Solar-Sharer-20260930)
  and [Victorian Midday Power Saver](https://helpdesk.ovoenergy.com.au/HelpCentre/s/article/What-is-Midday-Power-Saver-20261001)
  have separate three-hour windows. The two OVO help pages were
  available through indexed retailer text. Direct requests returned
  application shells. The archive retains the applicable rate cards.
* [Origin Standing Solar Sharer](https://www.originenergy.com.au/electricity-gas/plans/origin-standing-solar-sharer/)
  and [Powershop Midday Power Saver](https://www.powershop.com.au/about-midday-power-saver-in-victoria)
  also describe a 24 kWh daily allowance. Confirm the smart meter,
  exact local window, and excess. Do not transfer the terms to a
  similarly named market plan or to another seller.
* [Origin Battery Charge](https://www.originenergy.com.au/solar/battery-plans/origin-battery-charge/)
  gives the battery owner a 28 kWh allowance, a link to the overnight
  price, and a choice to manage exports. The detailed card pays
  11 cents per kWh between 6 and 9 pm for up to 10 kWh per day averaged
  over a bill. Its description specifies the excess even on revisions
  missing a numeric volume. Previously the missing numeric field left
  a flat peak credit and the eligibility fields missed the battery
  requirement. Check the battery and meter on all 32 revisions. Preserve
  the net solar requirement where stated. On the verified shared meter
  budget the sale daily, then settle both export sources over the
  calendar billing example. The actual billing dates can change the
  credit. Direct local requests for the Origin product pages returned
  404. The current public browser index supplied both retailer pages
  separately from the API observations.

The first assessment flagged 18 revisions. Weekday and weekend entries
can describe the same daily window. Check every day within each
season. Also, attaching an allowance altered the input to another
network using the same detail. Isolated the [local copy](../../src/ingest/market.test.ts)
and [tested a partial week](../../src/ingest/allowances.test.ts).
Discarded the first build as evidence of household coverage.

The corrected proposal changed exactly 124 revisions against `0cfbcc6c`,
with every key and supply intact. This covers 65 OVO, 49 Origin, and
10 Powershop revisions. Confirmed the 28 kWh free tranche, shared
meter, and battery requirement across all 32 Battery Charge revisions.
Independently repriced the 35 priced network examples (27 revisions)
with calendar month or quarter settlement and interval energy checks.
Five Victorian separate circuit revisions still lack daily supply.
The repeated private walkthrough retained the Ausgrid and Essential
Energy Standard leaders, including the stored sale reversal. Timings
ranged from 12.24 to 19.58 seconds on loopback under load.

## Final reconciliation

Private snapshot `1e8dc5ca` at 05:35:33 UTC on 1 January 2027. The
[full tables](counts.md) give market, standing, and regulated counts,
trimmed brands, endpoint counts, network labels, every local status,
and the overlapping holds. All 10,838 current revisions and 2,851,730
feed supply matches are accounted for in each of the four ownership
cases. Nothing in the 829 already ended revisions was promoted.
Keep the eight supplementary one-day routines separate. The 10,146
purchase and 10,282 direct credit schedules are extracted tracks,
before scoped corrections. The circuit reader still requires supply
fees and date coverage. The largest projection was 2,681,427 bytes.
Including the wrapper, the Essential Energy Standard object occupied
2,681,525 decoded bytes (2.56 MiB, 63.9% of the [limit](../../src/static.ts)).
The stored object already includes offers without annual prices.

| Home | Annual | Partial | Excluded | Gap | Brands with annual prices | Networks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Both | 5,319 | 5,419 | 70 | 30 | 27 | 15 |
| Battery | 5,174 | 4,313 | 940 | 411 | 30 | 15 |
| Solar | 5,289 | 4,681 | 418 | 450 | 27 | 15 |
| Neither | 5,166 | 4,298 | 963 | 411 | 30 | 15 |

A partial result is a metered energy component or shorter comparison.
It remains unranked, even if the measured purchase cost is zero.
A gap lacks even that result. The earlier annual-only pilot had 55
solar and 49 non-solar revisions. The current scope supports more
offers, but no result proves access at a specific address.

**Changes affecting a choice.** Battery-only homes gained 50 annual
revisions in the last pass. Without either system the net gain was 45.
All 8,002 lost scopes across 13 network labels mapped to 32 confirmed
Battery Charge equipment requirements on the same source bytes.
Solar-only homes lost 7,218 annual matches across 27 revisions, plus
784 partial matches across five. Homes without either system lost 784
annual and 784 partial matches. These changes overlap by supply. Each
was an equipment exclusion. All offers stayed visible. On Ausgrid at
2113 solar alone went from 810 to 806 annual choices with the same lead.
A corrupted network response retained the old result. A fresh download
then a simulated rollback restored both sets of exact keys in turn.
All three versions were in memory. No operator action or live reset.

Independently checked access fields across 10,786 automatically
processed revisions. The equipment checks included 918 requiring
solar, 348 requiring batteries, and 48 barring solar. Twenty-two
restricted switching to existing customers and 42 needed EV-rate
checks. Conditions can overlap. The other 52 revisions have only
retained decisions. Repeated the 24 full-flow checks. Rebuilt 6,696
no-system totals across 5,118 automatic revisions with an independent
calendar and arithmetic. Maximum absolute discrepancy below $0.0000001.

### Remaining decisions

The [roadmap](../../ROADMAP.md#phases-and-completion-criteria) sets the
delivery order. This diagnostic ranks gaps by the number of unranked
revisions for a home with both systems. [Counts overlap](counts.md#outstanding-terms).
When several supplies report different holds, counting the shortest
list of reasons once per revision identifies some particularly useful
questions. These are potential gains only.

1. **What is the second meter costing me?** The [daily fee check](counts.md#which-daily-charge-is-missing)
   found the main charge on all 1,661 flagged revisions. The additional
   circuit fee was omitted on 1,659. An omission cannot establish zero.
   A circuit hold affects 928 revisions. Confirm valid dates, operating days, and service
   availability. Of the 32 unsupported circuit structures, some omit
   days and others ended by 31 December. Time labels alone cannot
   establish access. Installation-dependent metering affects 999,
   including minimum prices with no firm recurring amount. Ask for the
   tariff and meter schedule. Keep usage alone visible where supported.
2. **Can this price last the year?** 1,177 have a known end before
   the horizon. Another 502 have a retailer credit end. Preserve
   shorter examples. Obtain successor terms before extending either.
   A locality without a verified solar profile needs yield evidence.
   Do not silently assign the nearest capital city. A solar gap on one
   route can coexist with a different hold on another.
3. **What would an evening spike cost?** Demand holds affect 983.
   Among 991 conflicting details overall, common patterns include
   midnight-to-midnight fields against narrower prose, daily measurement
   beside a possible monthly peak, and kWh beside kW or kVA. The
   [Momentum guide](https://www.momentumenergy.com.au/tariffs/demand-tariffs)
   describes several possibilities. Obtain the exact tariff, measurement
   interval, season, applicable days, multiplier, and reset. Apparent
   power also needs a supported power factor or kVA series.
4. **Would the battery actually earn the benefit?** Separate wholesale
   purchases (284), adjusted prices (230), and unresolved purchase
   bases (173). Keep wholesale pricing [deferred](../../BACKLOG.md#pricing).
   Check the applicable formula and charges for the remaining bases.
   Keep retailer-specific settlement paused.
   For 31 subscription holds obtain the allowance, excess, and dispatch
   agreement. For 40 control or reward holds resolve participation and
   stacking. Retain the earlier ZEROHERO threshold disagreement.
   For extra fees, check Tango metering, GloBird membership basis,
   and the possible Ezi Power device. Never assume installation.
5. **When can I refill or sell?** Confirm the 121 conflicting standing
   clocks and 137 free claims or hourly caps separately. Thirty-three
   non-solar fair-use holds remain across Alinta, Dodo, Kogan, and
   Powershop. The available general terms do not confirm the exact
   variant and full-year allowance. Confirm credit applicability on
   the actual scheme. Unresolved export structures include 20 GloBird
   cards with incomplete time coverage and two Flow Power variants
   lacking a matched excess. A timed price does not by itself authorise
   a stored sale. The original limited and disputed reviews remain in
   force until their exact evidence changes.

Unsupported terms still need engineering and tests after the facts
are established. These holds are not exclusions. Full annual coverage,
real price-reset effort, independent human review time, publication
rights, and physical phone performance remain unverified.
