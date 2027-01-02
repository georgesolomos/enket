# Which offers can I switch to?

**1 January 2027 UTC · private comparison.** The
[earlier picks](counts.md#which-picks-need-an-eligibility-check)
treated most restrictions as checks after ranking. That could put a
rate for cardholders ahead of every ordinary switch. Start at **No**
for controlled load, and keep the same use and equipment for each plan.
The household still needs to confirm its meter, network tariff, and
retailer terms. These are estimates for the January revisions.

## A battery in 2113

At 05:35:33 UTC the battery-only home on Ausgrid had 285 annual
candidates. SolarMax NSW Ausgrid Residential TOU led at $799.39.
The name of the overnight band raised a question about EV ownership.

For market plan `COV1117610MRE3@EME`, effective 1 October 2026,
the feed says smart meter. The midnight–6 am band charges $0.15/kWh
before GST. [CovaU](https://www.covau.com.au/solar-battery/) applies
the band to all usage. Section 1.2 of the market terms requires a
smart meter, residential supply without controlled load, and a supply
address in the covered states. No vehicle requirement appears there.
Keep the estimate. Confirm time-of-use metering before switching.

The [review pins](../../src/ingest/overnight.ts) cover ten SolarMax
and ten EVMax revisions, including three Essential Energy labels per
NSW product. Check section 1.2 against the applicable 4 September
2026 terms and the matching detail. Each revision retains its own
prices, clock, effective dates, and limits.

| Product | NSW, Queensland, and SA | Victoria |
| --- | --- | --- |
| SolarMax | [SM26 v4](https://www.covau.com.au/wp-content/uploads/2026/09/CovaU_NonFixed_PricePlan_Onboarding_SM26-NSWQLDSA_v4-04092026.pdf) | [SM26 v2](https://www.covau.com.au/wp-content/uploads/2026/09/CovaU_NonFixed_PricePlan_Onboarding_SM26-VIC_v2-04092026.pdf) |
| EVMax | [EVM26 v4](https://www.covau.com.au/wp-content/uploads/2026/09/CovaU_NonFixed_PricePlan_Onboarding_EVM26-NSWQLDSA_v4-04092026.pdf) | [EVM26 v2](https://www.covau.com.au/wp-content/uploads/2026/09/CovaU_NonFixed_PricePlan_Onboarding_EVM26-VIC_v2-04092026.pdf) |

No separate ordinary price covered an uncertain EV overnight interval
in this capture. On a change of evidence, hold the purchase comparison.
A compressed schedule can store the overnight rate as its default.
Do not reuse a shoulder price or an adjacent plan. Preserve supply and
sale evidence. See the [scope tests](../../src/ingest/overnight.test.ts)
and [unverified purchase](../../src/ingest/market.test.ts).

## Neither system in 2321

At the same instant on Essential Energy Standard, 329 offers ranked.
The $2,229.04 leader was EnergyAustralia's NSW Seniors Offer (7 day TOU),
`ENE831702MRE22@EME`, updated 21 December and effective 22 December
2026. Its single `ORG_MEMBER` field describes NSW Seniors cardholding.
It supplies one condition. [EnergyAustralia](https://www.energyaustralia.com.au/seniors)
asks for the card number and supply location. Enket asks for neither
the number nor a membership identifier.

Without that answer, 1st Emerald - Single Rate
(`1ST1213185MRE1@EME`) leads at $2,253.64. Check the corresponding
single rate network tariff. For a cardholder, including the NSW offer
reduces the estimate by $24.60. Using that exact offer as the current
bill instead shows the ordinary switch would cost $24.60 more.
A title alone, including the Queensland Seniors Offer without matching
conditions, cannot open access.

## A purchase in 5024

All seven January SA Power Networks Solar Partner Plus revisions
require a qualifying solar purchase through an approved installer.
They are the Origin market IDs ending in 1134935, 1134936, 1134962,
1135464, 1135465, 1135491, and 1160863, each with suffix
`MRE2@EME`, effective 1 October 2026.
[Origin](https://www.originenergy.com.au/solar/learn/about-solar-partner-plus/)
also requires net metering, the inverter or export limit, and no
government scheme. A previous qualifying purchase may count.
Neither an installer mention nor an existing 10 kW array proves it.
Keep all seven inspectable. Verify ongoing feed-in benefits on a bill.

## Inventory review

Across 10,838 source revisions, examine eligibility types, both text
fields, contract terms, product names, tariff periods, incentives,
discounts, and feed-in conditions. Keep original fields, hashes,
and observation times in the private capture. Count a source once
across all its network labels.

- 5,198 had no additional sign-up flag. This includes ordinary meter
  and address checks. [Red Power5](https://www.redenergy.com.au/plans/red-power5)
  needs a smart meter and time-of-use pricing. Its Victorian general
  revisions RED816787, RED816789, RED816791, RED816793, and RED816795
  (each `MR@VEC`) remain in consideration. The initial pass wrongly
  held them and Nectr's export-register check.
- Of 5,640 flagged revisions, 171 have a recognised Seniors Card
  condition and 206 an EV condition. Use separate, initially unchecked
  comparisons. The home supplies its own electricity use. Enket adds
  no driving demand. A card, car, or tariff label cannot establish
  other conditions or authorise control.
- The other 5,263 stay outside ordinary switching. They include 124
  qualifying solar purchases, channel offers, movers, new customers,
  home businesses, and memberships. Check the full contract too.
  Momentum's Home Hustle requires an active ABN. NAB Goodies needs a
  bank relationship. Sumo Summer Saver combines new customer and
  online channel requirements. The counts overlap across conditions.
  Some unfamiliar wording may describe an ordinary tariff. Keep
  those offers visible pending review.
- The [compiler](../../src/ingest/conditions.ts) distinguishes a
  condition on an excluded credit from one on joining. For example,
  a Powershop credit can depend on the previous 12 months. That
  credit contributes nothing to the estimate. Other restrictions
  still apply. A new offer or changed wording requires a fresh check.

## What changed across supplies?

Compared `1e8dc5ca` at 05:35:33 UTC with `8871a65e` at 05:35:36 UTC
on 1 January. The capture, offer periods, settings, and scoped benefit
decisions were the same. Checked all 13,572 projected feed rows and
2,851,730 postcode matches for each home. No price terms changed.
Every previous annual answer that left the ranking moved to partial
coverage with a sign-up block. Its indicative cost remains inspectable.
There were no gains, lost revisions, or changes in equipment exclusions
or calculation gaps. Exclude the eight WA and NT examples here.

Count a revision once at its strongest outcome across supplies in the
[combined ledger](outcomes.mjs), with the circuit answer **Unsure**.
The previous annual counts are from the [January assessment](counts.md).

| Home | Previous annual | Still ranked | Partial | Excluded | Gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Both | 5,319 | 2,203 | 8,535 | 70 | 30 |
| Battery only | 5,174 | 2,281 | 7,206 | 940 | 411 |
| Solar only | 5,289 | 2,203 | 7,767 | 418 | 450 |
| Neither | 5,166 | 2,281 | 7,183 | 963 | 411 |

For each circuit, group annual rows by postcode and network. Compare
the lowest costs before rounding. A changed pick means no previous
lowest-priced revision remains at the minimum. Every such change
increased the minimum. Every previously covered supply retained an
annual candidate. Of 2,981 feed supplies, the others still lack one.
A lost match counts a source on a supply, so it can recur across
many postcodes. These counts do not measure household prevalence.

| Home | Circuit | Supplies with a price | Changed picks | Lost annual matches |
| --- | --- | ---: | ---: | ---: |
| Both | No | 2,910 | 0 | 384,553 |
| Both | Yes | 2,126 | 0 | 492,645 |
| Battery only | No | 2,979 | 0 | 372,861 |
| Battery only | Yes | 2,195 | 0 | 458,644 |
| Solar only | No | 2,910 | 332 | 381,994 |
| Solar only | Yes | 2,126 | 201 | 486,771 |
| Neither | No | 2,979 | 1,393 | 372,077 |
| Neither | Yes | 2,195 | 641 | 457,363 |

Separately replayed [openingQuery](../../site/comparison.ts) with
each ownership combination and then changed just the circuit. Examples
with equipment use 10 kW solar and 32 kWh usable when installed.
Negative amounts are credits. Check the meter and overnight circuit
use before relying on **Yes**.

| Supply | Home | No | Yes |
| --- | --- | ---: | ---: |
| 5024 SA Power Networks | Both | −$457.28 | −$429.60 |
| 2113 Ausgrid | Both | −$602.71 | −$575.25 |
| 2113 Ausgrid | Battery only | $799.39 | $966.01 |
| 2321 Essential Energy Standard | Solar only | $1,048.72 | $1,094.46 |
| 2321 Essential Energy Standard | Neither | $2,253.64 | $2,259.46 |

## What can I change offline?

For the home with neither system in 2321, the EV scenario alone added
two annual candidates to the original 159, without changing first place.
Clearing it restored 159. The Seniors Card box stayed unchecked.
[OVO](https://www.ovoenergy.com.au/the-ev-plan) describes a household
tariff for vehicle owners. [GloBird](https://www.globirdenergy.com.au/energy-saver/easy-ev/)
also mentions regular access to a vehicle. The common scenario asks
about ownership and charging at home. A driver with regular access
alone can still inspect EASYEV and ask GloBird. Check meter suitability
and proof of access. No EV energy is added to the consumption estimate.

On the same supply the card scenario changed the annual pick and
clearing it restored 1st Emerald. Both edits worked offline on desktop
and emulated phone. Neither sent a request or changed the bookmark.
The [built test](../../test/site/conditions.spec.ts) also covers an
inspection-only shortlist where no ordinary plan qualifies.

## Size and first visit

Largest decoded object including its wrapper, Essential Energy Standard,
rose from 2,681,525 to 2,727,267 bytes. The limit is 4,194,304 bytes.
Reopened all 20 local responses. The extra eligibility information
stays in the regional file and in memory.

Local Chromium 161.0.8219.4 on the same Mac, fresh page per visit,
844 px high. Milliseconds from submission through automated supply
confirmation to rendered picks. The 390 px viewport emulates touch.
These are individual observations. Another private replay was running
during the revised measurements.

| Supply and home | 1434 px before | 1434 px revised | 390 px before | 390 px revised |
| --- | ---: | ---: | ---: | ---: |
| 2113 battery only | 2,935, 2,935 | 2,946, 2,937 | 3,006, 3,011 | 3,001, 3,001 |
| 2113 both | 2,945 | 3,048 | 3,034 | 3,512 |
| 2321 solar only | 3,433 | 3,449 | 3,507 | 3,699 |
| 2321 neither | 2,921 | 2,936 | 3,006 | 3,064 |

Repeated after the other tests finished, phone layout first. In 2113
with both systems the 390 px visits took 3,093 and 3,076 ms, and the
1434 px visits took 2,979 and 3,005 ms. The slower 3,512 ms visit did
not recur. Battery only took 3,005 and 2,929 ms respectively. In 2321
the solar-only visits took 3,518 and 3,429 ms, and neither system took
3,020 and 2,943 ms. All picks matched. No physical device timing or
hosted performance claim.

## Separate matches and estimate active rates

**1 January 2027 UTC · follow-up.** The previous counts above describe
the original eligibility pass. The owner chose to show unchecked plans
in **Restricted**, separately from **All matches**. The website now
[estimates current prices for a year](../../DECISIONS.md#approximate-yearly-costs).
Keep the date-bounded coverage ledger for independent comparisons.

At 5024 on SA Power Networks with 10 kW solar, 32 kWh usable, and
no controlled load, 339 plans matched the circuit. The old comparison
showed all 339 together and ranked 93 by default. Using active rates
adds 19 yearly estimates. After the [OVO correction](ovo-ev.md),
the private catalogue gives these results.

| Household settings | All matches | Restricted | Yearly estimates |
| --- | ---: | ---: | ---: |
| Neither option | 183 | 156 | 112 |
| Seniors Card | 187 | 152 | 116 |
| EV | 191 | 148 | 114 |
| Both options | 195 | 144 | 118 |

Origin Battery Earner still leads with an estimated $457.28 credit.
A household with a battery alone can now see Diamond Everyday - Daylight
lead at $753.38. The listed offer ends on 1 July 2027. What follows is
unknown. For Freedom Switched On 2.3! the current export credit runs
through 24 November 2027. Each detail explains the projection.

### Date sensitivity

On the original January eligibility snapshot, varied only the request
to estimate at listed rates. Compared all 2,851,730 feed matches per
home, separating the two circuit answers. The 15 Ergon revisions with
a circuit end on the offer date were checked for a
single active rate. Missing charges remained unknown.

| Household | Extra annual matches, No | Extra annual matches, Yes | Lower minimum, No | Lower minimum, Yes |
| --- | ---: | ---: | ---: | ---: |
| Both systems | 44,989 | 25,980 | 0 | 0 |
| Battery only | 40,173 | 32,283 | 1,117 | 760 |
| Solar only | 44,989 | 25,980 | 0 | 0 |
| Neither system | 40,173 | 32,283 | 0 | 0 |

Count each additional offer on each supply, but count a lower minimum
once per postcode and network. No existing annual cost changed and no
supply gained or lost its only annual option. The new battery-only
leaders were Diamond Everyday - Daylight and Freedom Switched On 2.1!
Midday Power variants. They can change again when actual rates reset.
The OVO correction affects opt-ins only and was checked separately.

On the corrected private snapshot `cc6b86b7`, the largest decoded file
remained 2,727,267 bytes. Repeated fresh visits on the same Mac with
Chromium 161.0.8219.4 during other checks. The 2113 battery-only home
took 3,309 and 3,251 ms at 1434 px and 3,199 and 3,319 ms at 390 px.
With both systems it took 3,577 and 3,665 ms respectively. In 2321
solar alone took 3,891 and 3,787 ms, and neither system took 3,230 and
3,243 ms. All four picks matched the earlier visits on these supplies.
These individual timings include confirmation and do not isolate the
cost of the new options.

## Legacy feed-in schemes

**1 January 2027 follow-up.** An ordinary comparison assumes no
government feed-in tariff. [SA distinguishes the retailer payment
from the older 44¢ distributor scheme](https://www.sa.gov.au/topics/energy-and-environment/energy-bills/solar-feed-in-payments).
A plan can exclude recipients altogether. Confirm access before
switching. No grandfathered credit enters the estimate.

The [joining rules](../../src/ingest/conditions.ts) recognise the
reviewed standalone condition, including a damaged trailing character
in Origin's records, and its ordinary meter variants. Keep actual
purchase, inverter, partner, and additional tariff restrictions.
[Tests](../../src/ingest/conditions.test.ts) cover mixed clauses.
Of 10,838 January revisions, 56 Origin and 49 EnergyAustralia records
move out of Restricted with unchanged rates. In 5024 with no controlled
load this includes Origin Battery Charge and two Solar Max versions.
Solar Partner Plus still needs a qualifying purchase.

## Ordinary sign-up follow-up

See [direct switches](switching.md) for the later decisions on these
181 IDs, the additional online offers, and the welcome credit test.

At `52237b2`, replayed the January snapshot `754d420b` at its generation
time, 13:20:18.672 UTC on 1 January 2027. Used the website's
[opening settings](../../site/comparison.ts) and no controlled load.
These are household examples, separate from the date-bounded ledger.

**Could a household miss a cheaper switch?** Yes. At 5024 with neither
system, 1st Emerald - Time of Use leads at $2,200.60. The restricted
Sumo Summer Saver estimates for SUM1228263MRE1 and SUM1228261MRE1
(both @EME) are $2,155.67 and $2,190.96. The first is $44.93 lower.
At 2321 on Essential Energy Standard the same test finds $2,245.05
for SUM1229978MRE1@EME against $2,253.64 for 1st Emerald - Single Rate.
A Seniors Card changes the leader to $2,229.04. The exact card offer
also works as a current reference with the box off. These comparisons
establish a reason to review access. They cannot establish eligibility.

**What needs review?** Count each plan ID once across network labels.
Select non-empty sign-up lists containing only new customer requirements
and, where present, a channel flagged as online without a third-party
flag. Of 181 IDs, 92 had just the new customer flag and 89 had both.
Checked the eligibility fields in the matching private January details.

- Start with 123 Sumo IDs. The captured wording requires a new residential
  account and satisfactory credit check. Some also require the retailer
  website. Confirm any further exclusions and treatment of returning
  customers before changing how the conditions are presented.
- Check 38 ActewAGL IDs separately. The records include both direct web
  offers and offers limited to phone or in-person enquiries.
- All 20 AGL IDs mention Westpac. A new customer flag alone loses that
  distinction. Keep the partner check explicit, including in the reason.

At 5024 with both systems, none of the four Sumo candidates in this
screen had a supported annual price. Changing just the classification
would not change the opening pick. With 10 kW solar and 32 kWh usable,
the 187 matches and 153 restricted offers become 199 and 141 with both
opt-ins. Solar Partner Plus remains restricted. At 2113 on Ausgrid the
battery-only leader remains SolarMax at $799.39 without an EV.

This screen is a starting point. Free text and other combinations
still need review. Preserve original evidence and verify applicable
terms before each change. See [P13e.5](../../ROADMAP.md#p13e5-remaining-national-pricing-coverage).
