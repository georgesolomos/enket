# P2 · Can this household take the offer?

Run locally on an existing [cache](../review/collector.md#cache-and-replay). The final argument is an explicit instant with an offset. This reads the latest cached revision and checks availability at that instant. It does not retrieve a historical snapshot.

```sh
mise exec -- node src/ingest/cli.ts assess globird 'GLO1127666MRE2@EME' examples/home.json 2026-12-24T06:00:00Z
```

The output includes retailer wording. Keep it private. Check source.error, lastSuccess and the revision before relying on the result. A failed refresh retains the previous facts. The assessment applies to that evidence only.

## Reading the result

- **plan** answers whether the household passes the checks we can perform on this offer. A known exclusion takes priority over outstanding questions. Every reason includes a JSON pointer relative to the detail data object. A missing field points to where it was expected. Eligible means the detected plan conditions passed. The retailer may have further requirements.
- **benefits** lists each feed-in entry, incentive and discount separately. Declaring no government FiT rules out using those existing scheme credits in the comparison. Other benefits require confirmation. Never add up these entries. Even complementary-looking export windows need evidence of entitlement, origin and combination rules.
- **preferences** shows actions, conflicts and optional participation using [P1c](../src/interpret/README.md). A household veto affects fit independently of retailer eligibility. Unknown consent grants no permission.
- **interpretation**, **supply** and **priceTerms** preserve timing, decimal amounts, variation and GST evidence. Check tax wording per field. No global GST conversion is assumed. **blockers** states which calculation depends on each unresolved fact. Hold any total using a blocked component. A benefits hold prevents applying those credits. A total hold still allows inspection of individual windows. An empty blocker list alone never certifies a bill.

## Inputs and assumptions

[normalise](../src/offer.ts) takes one validated Detail, runs interpret on that same revision and retains the entire validated source including fees and unsupported fields. The private representation is separate from the provisional schedule types. [assessEligibility](../src/eligibility.ts) validates the [profile](../src/profile.ts) and checks the normalised facts without any I/O or implicit wall clock. Snapshot identity, digest and review state come from [assessOffer](../src/interpret/inspect.ts). Review notes cannot change a decision.

- Compare availability as **start inclusive, end exclusive**. An omitted end is open. Malformed or contradictory dates need confirmation. This convention is provisional and independent of tariff window boundaries.
- Keep postcodes as four digits. Explicit exclusions win. Require matching distributor and meter labels, ignoring case and surrounding whitespace. Use retailer labels, with no alias or meter upgrade inference. Missing lists or unknown household values need confirmation. A stated installation alternative warrants a check.
- Optional site fields are meterType (for example Type 4), smartMeter, governmentFit (currently receiving a government FiT) and totalInverterW. Null or absent means unknown. Meter class, smart capability, inverter rating and solar array peak are separate facts.
- The discovery sample has no structured network tariff code lists. When wording requires an applicable network tariff, ask for the code if missing and confirm acceptance even when supplied. No mapping is inferred from the offer name. Prose detection is incomplete. A missing restriction in the feed cannot guarantee acceptance.
- The [tests](../test/integration/ingest/eligibility.test.ts) use synthetic geography, dates and conditions with reduced fixtures. The following replay uses the full captures, including additional restrictions absent from those tests.

## Offline evidence

Run `node audit/eligibility.mjs` with the ignored P0 and discovery captures. It verifies all seven original digests before evaluating them. At 2026-12-24T06:00:00Z all seven matched Adelaide 5000 and SA Power Networks and needed confirmation for the [example household](../examples/home.json).

| P0 case | Sign-up checks still open | Keep visible while withholding calculations |
| --- | --- | --- |
| HomeDeal Extra | Network tariff, meter, further criteria | Flat amount and supply. Confirm the missing unit and solar payment group. |
| GLOHOME | Network tariff and meter | Time bands. Check the two discounts and government premium separately. |
| Three for Free | Network tariff and smart meter | The 24 kWh block and timed exports. Resolve conflicting hours before scheduling. |
| Solar Savers | Network tariff, meter, inverter capacity, government FiT and further terms | The two export tiers. Resolve billing-period averaging and controlled load. |
| ZEROHERO | Qualifying equipment, smart meter and restricted offer terms | This revision allows skipping the VPP in the comparison. Check the fair-use condition and avoid duplicate evening and daily credits. |
| SolarBalance Choice | Network tariff, meter and qualifying PV including retailer discretion | The single rate and nested demand windows. Confirm units, seasons and reset. |
| Amber Battery + Solar | Meter installation and actual equipment requirements | Both directions are wholesale estimates. Example system sizes impose no automatic minimum. |

Across the 981 discovery captures including pilots, changing only the meter answers gives the following counts. This is a sensitivity check on archived offers. The sample spans multiple networks and dates and cannot measure current availability or market share.

| Profile | Eligible | Needs confirmation | Ineligible |
| --- | ---: | ---: | ---: |
| Example with unknown meter | 0 | 61 | 920 |
| Hypothetical Type 4 with smartMeter true | 24 | 36 | 921 |

For the example household, 59 of the 61 unresolved offers ask for the meter type. The other two mention installation. A useful first question is which meter the household has. A tariff code by itself will not resolve retailer-specific network restrictions.
