# P7a · SA Power Networks pilot

Adelaide 5000 · 24 December 2026 archive · checked 25 December 2026 · [Reduced data and exact revisions](matrix.json)

**A fourth hour helps this home when heating takes up connection capacity.** With 1 kW going to the house, either a three- or four-hour window can take the battery from reserve to effectively full. At 3.7 kW of household imports, the extra hour allows up to 2.3 kWh more into the charger. Whether the retailer will treat that energy as free is a separate question.

The four offers below provide four supply charges, three zero-price windows and two sets of timed exports. We can test hardware against all three zero windows and both evening opportunities. One flat supply and import subtotal reconciles independently. **No complete bill or dispatch permission is approved.** The matrix is a dated, private research artefact. It is outside the public catalogue and cannot authorise a schedule.

## Selection and scope

Use the [historical pilot](pilot.ts) with 8 kW solar, 13.5 kWh battery, Type 4 smart meter, 5 kW shared inverter, 6 kW import limit and no government feed-in entitlement. The [current examples](../../examples/home.json) use a larger system. Assume no controlled load for the questions below. Profile v1 cannot establish that last condition. Check it explicitly before applying a non-controlled-load offer. The decision instant is 25 December 2026 at 00:00 UTC. The two seasonal clock examples fall within each listed revision's apparent dates.

The [P0 Alinta comparator](../sample.md) lists only Type 6, so it would exclude this household. Future X has one import rate, one retailer feed-in entry and a matching meter. One SolarMax, four Free 4 and two ZEROHERO listings matched postcode and distributor in the [discovery archive](../discovery/README.md). Use the specific sampled detail for each. Other variants require independent checks. All four selected details matched the archived listings, geography, meter and dates. No new API fetch was necessary for this historical check. Current availability and the site's actual network tariff remain open.

| Plan and exact Energy Made Easy ID | Endpoint and period from the detail, UTC | Import evidence and daily supply in source AUD | Export evidence and review status |
| --- | --- | --- | --- |
| [Future X Anytime](https://www.energymadeeasy.gov.au/plan?id=FXP1125552SRE1&postcode=5000) · FXP1125552SRE1@EME | future-x · 2026-07-01 to 2027-06-30 | LOCAL · 0.38100273 flat · 1.63682909/day | 0.03 retailer rate. Confirm solar contract, battery origin and network eligibility. Supply and import arithmetic checked below. |
| [CovaU SolarMax](https://www.energymadeeasy.gov.au/plan?id=COV1117616MRE3&postcode=5000) · COV1117616MRE3@EME | covau · from 2026-10-01 | AEST in detail · 11 am–2 pm first 50 kWh at zero then 0.3197 · 1.5636/day | 6–9 pm first 30 kWh at 0.15 then 0.05, otherwise 0.05. Entries dated 2026-07-01 to 2030-06-30. Resolve clock and solar contract. |
| [OVO Free 4](https://www.energymadeeasy.gov.au/plan?id=OVO704475MRE26&postcode=5000) · OVO704475MRE26@EME | ovo-energy · from 2026-10-01 | LOCAL · 11 am–3 pm at zero, volume absent · 1.8823/day | Retailer 0.01 and government 0.44 both dated 2023-07-01 to 2024-06-30. Both predate the offer. Obtain current terms. |
| [GloBird ZEROHERO](https://www.energymadeeasy.gov.au/plan?id=GLO1127666MRE2&postcode=5000) · GLO1127666MRE2@EME | globird · from 2026-07-03 | LOCAL · noon–3 pm first 50 kWh at zero then 0.28 · 1.85/day | 0.02 at 4–11 pm, zero otherwise. Separate unverified 6–9 pm incentive of 0.10 total for the first 15 kWh. Confirm earning conditions. |

All four allow price variation. The amounts above preserve source precision. The [CDR v3 tariff schema](https://consumerdatastandardsaustralia.github.io/standards/index.html#energy-apis) (`EnergyPlanTariffPeriodV2`) describes daily supply and ordinary import rates excluding GST. Check field-specific evidence before displaying payable prices. The `EnergyPlanSolarFeedInTariffV3` schema has absolute application dates. The [comparison projection](../../src/comparison/evidence.ts) and [report reader](../../src/report/evidence.ts) now preserve those dates. Billing still withholds absolute-dated rates. Repeating the month and day every year would revive expired offers.

For this sample only, read a final minute such as 13:59 as included. The next band begins at 14:00. The [offline check](report.mjs) verifies that this convention covers exactly 1,440 wall-clock minutes without overlaps on every weekday for all three timed import schedules. This is evidence for the interpretation, independent of elapsed time across DST. Never generalise it to every source. Keep multiple export entries separate until a reviewed rule determines how they interact.

## Independent hardware checks

Each calculation restarts with a known battery state. The [P4 bounds](../../src/opportunities/bounds.ts) omit commercial caps in this hardware-only experiment. No energy is labelled eligible, free or credited. The 13.5 kWh battery has a 2 kWh reserve, 5 kW charging and discharging, 95% efficiency each way, 5 kW available inverter and 5 kW export limit. Use constant household imports and no PV during charging. Use a full battery and 500 W residual household demand for the separate evening test.

| Independent question | Three hours | Four hours |
| --- | ---: | ---: |
| AC input to charger starting at reserve, house imports 1 kW | 12.105 kWh | 12.105 kWh |
| Same test with 3.7 kW imports for the house | 6.9 kWh | 9.2 kWh |
| Total grid draw in the heating test including the house | 18 kWh | 24 kWh |
| Maximum battery exports starting full, after serving the house | 9.425 kWh | 8.925 kWh |

The heating case reaches OVO's advertised 24 kWh threshold with the house and battery together. Its extra charging opportunity could matter over successive cloudy days. The three-hour export test applies to the evening windows on SolarMax and the separate ZEROHERO incentive. Neither 30 kWh nor 15 kWh is reachable with this starting state and load. A longer export period with a fixed starting charge can reduce sales when the house must be served throughout. The four-hour export figure is a sensitivity check only. Never add the independent charge and sale maxima or treat them as a day of dispatch.

## First flat component check

The [pinned test](pilot.ts) uses one complete Adelaide day, 26 December 2026, 4 kWh metered imports, zero exports and no assumed battery action. The detail omits the single-rate measure. The CDR default is KWH for this field. Apply it on a private copy of this exact response after the digest check. Keep the original missing field in the matrix. Do not change the global unit policy, remove fees, or expose an executable override.

| Component | AUD |
| --- | ---: |
| Supply | 1.63682909 |
| Usage at 4 × 0.38100273 | 1.52401092 |
| Subtotal before tax | 3.16084001 |
| Subtotal with [10% GST](https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/how-gst-works) assumed for these two charges, rounded once | 3.48 |
| Full bill | Withheld |

The [Energy Made Easy listing](https://www.energymadeeasy.gov.au/plan?id=FXP1125552SRE1&postcode=5000) shows 180.05¢ per day and 41.91¢ per kWh including GST. Both match the rounded source amounts after the conversion. The test preserves the full precision for multiplication. Confirm payment and delivery method, any additional charges and network eligibility. The fee entries cover connection, disconnection, dishonour, card processing and paper bills. An established customer paying by successful direct debit with electronic bills may avoid them. P3 retains the fee hold. The export amount has no tax adjustment or battery entitlement inferred from this test.

### Reviewed component replay

P7c replays the original [component check](pilot.ts) through the [private adapter](../../src/components/flat.ts). Run `mise exec -- node audit/sapn/report.mjs --components` to inspect the individual decisions, original holds, resolved unit and remaining holds. The output must agree with the independent P7a calculation.

The [test decisions](components.ts) use a fictional network tariff, service answers and supporting note. They test the boundary without asserting that Future X accepts a particular site. The source remains the pinned historical response. A real review needs a verified current capture and customer-specific evidence. See the [register and limits](../../review/components.md).

## Review priorities

### SolarMax

The [SA price plan terms, section 1](https://www.covau.com.au/wp-content/uploads/2026/09/CovaU_NonFixed_PricePlan_Onboarding_SM26-NSWQLDSA_v4-04092026.pdf) support the daily blocks, the off-peak import tail and the 5¢ export tail. They require a smart meter and exclude controlled load. Section 3 defaults to site local time unless otherwise stated. The detail specifies AEST. Check whether the exact offer summary overrides the default, including the supply day and daily reset. These are the two possible readings on an Adelaide clock.

| Clock interpretation | Charging | Peak exports |
| --- | --- | --- |
| Site local, either date | 11:00–14:00 | 18:00–21:00 |
| Fixed AEST on 26 December 2026 | 11:30–14:30 | 18:30–21:30 |
| Fixed AEST on 12 June 2027 | 10:30–13:30 | 17:30–20:30 |

The [retailer page](https://www.covau.com.au/solar-battery/) describes battery charging and discharge and applies the more favourable benefit when periods overlap. Verify eligibility for the overnight rate, any restriction on re-exporting grid energy and treatment of concurrent benefits under the solar agreement. The page's 16.5¢ overnight figure including GST is consistent with 0.15 before tax. The API variation text makes a general inclusive claim. Check each component against the offer summary, including the GST-exclusive export credit. Listed fees cover connection, disconnection, reconnection and failed direct debit. Review any additional fees. Never sum the two 6–9 pm export entries.

The [P7f import rehearsal](../../review/timed.md) keeps the clock unresolved and tests each interpretation separately. Run `mise exec -- node audit/sapn/report.mjs --timed` with the archive. For five fixed 1 kWh readings, the import amounts before assumed GST are $1.0041 under LOCAL and $1.3238 under AEST. No actual eligibility, tax or price decision follows from either result.

The [P7g export rehearsal](../../review/exports.md) tests the evening rates as successive tiers under each clock. Run `mise exec -- node audit/sapn/report.mjs --exports`. The same 3 kWh of direct solar exports produce test credits of 35¢ under LOCAL and 25¢ under AEST. A single Wh from storage or an unknown source withholds the credit. Keep the battery ceiling separate.

### Free 4

**26 December 2026 follow-up** · [Energy Made Easy](https://www.energymadeeasy.gov.au/plan?id=OVO704475MRE26&postcode=5000) displayed the exact ID OVO704475MRE26 and **1¢/kWh retailer feed-in excluding GST**. It showed 207.05¢/day and import rates of 56.22¢ peak, 17.04¢ shoulder, 32.55¢ overnight and 0¢ from 11 am to 3 pm, including GST. The 1¢ amount matches the archived retailer entry, whose dates end in June 2024. Keep the public listing visible with that conflict. Neither the government entry nor a right to resell battery energy follows from the public summary. The historical matrix is unchanged.

The [product page](https://www.ovoenergy.com.au/the-free-4-plan) presents 24 kWh/day. Its [fair use policy](https://www.ovoenergy.com.au/terms-fair-use) addresses repeated excess and possible loss of the plan. Neither establishes the marginal price of the next kWh in this SA revision. Check personal use, grid charging, commercial export restrictions, circuit scope, the paid tail and current retailer FiT. Controlled load is excluded from free usage. Confirm whether GreenPower is selected and whether other fees apply beyond connection and disconnection. The retailer export description specifies ex GST. Do not extend that wording to unrelated charges. The detected plan conditions pass for this meter, but billing still needs these answers.

### ZEROHERO

**Confirmed fact · 26 December 2026** · GloBird confirms that joining its VPP is optional on standard residential ZEROHERO. The [VPP enrolment page](https://www.globirdenergy.com.au/join-vpp/) distinguishes the core plan from optional event income. The [battery FAQ](https://www.globirdenergy.com.au/energy-saver/battery/) explains that sign-up requires ticking the consent checkbox. GloBird leaves the battery disconnected without the inverter details. Households can schedule it themselves. The $1/kWh wholesale-spike credit depends on VPP participation and an event. Keep it separate from the $1/day low-import reward.

This owner-confirmed [product fact](../../src/interpret/vpp.ts) supersedes the earlier customer report limited to GLO1127666MRE2@EME. It includes GLO1127667MRE2@EME with controlled load. The [current review scope](../../src/interpret/participation-reviews.ts) binds the finding to exact records. [Recheck a changed capture](../../DECISIONS.md#regional-evidence-and-rollout) before applying it again. Check separately contracted rebate or participation obligations on their own evidence. The offer still has restricted eligibility. Check equipment, new-customer access, control and eligibility for each reward separately. [Product conditions](https://www.globirdenergy.com.au/energy-saver/zerohero/) flag possible battery charging pauses, excluded circuits and a 28-day fair-use basis. Reconcile this with the API daily 50 kWh tier. Verify daily reset and which household imports consume the allowance.

The evening incentive already includes the base FiT. Confirm energy origin and reward access before using it. The $1 low-import reward and $365 discount describe the same opportunity. Check equality at 0.03 kWh/hour, measurement intervals, event overrides and stacking. Keep critical events outside routine dispatch. The base FiT refers to GST where applicable. Check tax separately for the credits and any other fees beyond connection and disconnection. The [P0 investigation](../sample.md#why-zerohero-needs-a-review) records the earlier discrepancy.

## Conditional comparisons

P7b links the independent bounds to [specific evidence paths](windows.ts) and checks both seasons against the original responses. Run the local table with the private archive, or add `--json` for complete evidence and reasons.

```sh
mise exec -- node audit/sapn/report.mjs --windows
```

The example holds heating at 3.7 kW and starts charging at reserve. It separately tests a full battery with 500 W evening demand. The clock changes when to run a schedule. Under constant power it leaves the volume unchanged.

| Window | Site total | Battery share | What the evidence supports |
| --- | ---: | ---: | --- |
| SolarMax midday | 18 kWh | 6.9 kWh | Under either daily reading, 32 kWh of the first block would remain. |
| SolarMax evening | 9.425 kWh | 9.425 kWh | Under the two-tier reading, 20.575 kWh of the premium block would remain. |
| Free 4 midday | 24 kWh | 9.2 kWh | At the fair-use threshold. The allowance and marginal price remain unknown. |
| ZEROHERO midday | 18 kWh | 6.9 kWh | Hardware only while daily and 28-day terms conflict. |
| ZEROHERO evening | 9.425 kWh | 9.425 kWh | The unverified inclusive incentive would have 5.575 kWh left. The base rate cannot be added. |

These are five independent questions across three offers. Future X stays visible with no timed question. All four screens need confirmation. Read the [API and limits](../../src/comparison/windows.md) and [component review checks](../../review/components.md). No commercial permissions have been issued.

## Reproduction and limits

Run from the repository root. The first command works without private data. The second requires the local discovery archive.

```sh
mise exec -- node --test test/integration/audit/pilot.test.ts test/integration/comparison/windows.test.ts test/integration/components/flat.test.ts test/integration/components/imports.test.ts
mise exec -- node audit/sapn/report.mjs | diff - audit/sapn/matrix.json
```

The [pins](pilot.ts) record endpoint, ID including suffix, last update and full response SHA-256. The archive used list v1 and detail v3 requests. The original discovery capture lacks per-response fetch timestamps and observed headers. Keep the snapshot date separate from plan availability and the research check date. Missing or changed bytes stop replay and require a new review. Generic retailer pages and the linked documents provide cross-checks only. The matrix contains neither executable permissions nor human approvals. Before publication, check freshness, licence and redistribution terms separately.
