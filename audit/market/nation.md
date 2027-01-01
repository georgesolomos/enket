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
