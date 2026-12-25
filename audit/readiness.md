# Review before P6

**Design the comparison around what an owner can learn even when no bill can be calculated.** The simulator demonstrates why choices change with season and policy. The real-data path stops much earlier. A report built around successful dispatch runs alone would miss the offers this project was created to explain.

This is an offline review of P0–P5. The [P5a checkpoint](../PROGRESS.md#completed-and-checked) records subsequent fixes and verification. It tests internal consistency against the December 2026 captures. It does not revalidate current retailer terms. [Implementation order and exit criteria](../PROGRESS.md#next-steps).

## How far the archived offers get

Run `mise exec -- node audit/readiness.mjs` with the ignored discovery archive. The [replay](readiness.mjs) checks each detail against its listing and counts offers once per row. The 981 include pilots beyond the [920 family and variant sample](discovery/README.md). These counts measure the current code on a selected sample. They cannot estimate market share or customer eligibility.

| P2 observation | All captures | Adelaide 5000, SA Power Networks | Pass [Type 4 example](eligibility.md) checks |
| --- | ---: | ---: | ---: |
| Captures | 981 | 71 | 24 |
| Timed zero import tier | 131 | 12 | 6 |
| Timed export band | 105 | 3 | 0 |
| Both | 22 | 2 | 0 |
| Either | 214 | 13 | 6 |
| Timed zero tier without an import hold | 7 | 1 | 1 |
| Timed export without an export hold beyond entitlement | 0 | 0 | 0 |
| Fee hold | 941 | 71 | 24 |
| No hold outside exports | 0 | 0 | 0 |

The geography column checks the two labels and postcode exclusions. The final column uses the hypothetical smart Type 4 profile at 2026-12-24T06:00:00Z. A timed rate need not be a premium. Even a clear import direction can lack an allowance. The sole Adelaide zero tier without an import hold belongs to [OVO Free 4](coverage/README.md#conditions-that-a-title-search-misses), where the captured zero tier omits the advertised cap.

Every capture would retain a blocker even with exports disabled. [Dispatch](../src/dispatch/run.ts) returns before simulating if any schedule blocker remains. [Day assessment](../src/opportunities/day.ts) also stops before computing opportunities if the plan needs confirmation. This protects totals, but makes [interpretation](../src/interpret/rules.ts) essential to a useful report. Preserve the original window, clock, rate, volume, period, basis, required action, confidence and open question independently of a calculation. Show a conditional feature as evidence even for offers awaiting confirmation. Keep owner vetoes out of the shortlist.

**P6a replay.** The [comparison](../src/comparison/README.md) retained all 981 rows, including all 214 with a timed zero import tier or timed export. The Type 4 household had 922 exclusions after owner vetoes and 59 pending rows. Source evidence alone supplied no operating permissions or bills. These counts include the 24 that pass the earlier plan checks, which address eligibility separately from owner choices and operating rights.

**First real-data target.** Use one network and a few contrasting cases. Test a capped free window and timed export together with CovaU SolarMax, a missing allowance with OVO, and the inclusive evening incentive with ZEROHERO. Include an ordinary flat comparator. Use reduced fixtures in portable tests. Keep AGL Battery Rewards a separate partial lead pending documents. Measure which features can be displayed, bounded and priced separately. Resolving fees alone would leave all 105 timed exports with another export hold even after entitlement. Never discard a fee or assume a missing unit, unlimited volume or battery rights to increase coverage.

## Reproduced correctness issues

Use [the P5 example](../examples/dispatch.ts) with the free-window offer, example household, uncapped terms, winter trace and scheduled policy unless otherwise specified. Rebuild modified offers via `normalise(detail.parse(...))`. These counterexamples record behaviour before P5a using fictional tariffs.

| Priority and location | Reproduction and observed result | Required behaviour |
| --- | --- | --- |
| Before P6 · [VPP classification](../src/interpret/vpp.ts) | Put “You must join the VPP. The VPP add-on also offers event bonuses.” in one contract terms field. A substring match makes the entire field optional. An owner declining VPP gets a modelled result. | A mandatory clause must survive an optional extra in the same field. Test both clause orders, separate fields, a genuinely optional add-on and the existing revision exception. Apply the participation veto independently of control and rewards. |
| Before P6 · [demand detection](../src/interpret/rules.ts) | Add `demandCharges: { rate: '1' }` to the otherwise valid first tariff period. The loose source parser accepts it. The array helper silently drops it and dispatch returns a price. | A present malformed demand field must block the affected calculation with its path. Exercise absent, empty, malformed and supported array shapes. Keep independent export evidence. |
| Before P6 · [control](../src/opportunities/day.ts) | Set retailer control to required and owner consent to allow. P4 returns a bounded free charge, while P5 withholds dispatch because retailer instructions are unknown. | Keep a clearly labelled physical ceiling if useful. Withhold claims that the owner can independently realise it, including marginal savings, until control is resolved. |
| Before P6 · [solar inputs](../src/dispatch/run.ts) | Change only the 8 kW PV rating to 1 W. The winter trace still supplies up to 2.2 kWh per hour and the adjusted cost remains $2.48. Only absence of PV is checked. | Define the trace basis and validate its applicability to this system. Bind generated traces to hardware and provenance. Flag incompatible supplied traces. PV nameplate and available AC power are different quantities, so avoid silent clipping to nameplate. |
| P6 comparison · [dates](../src/dispatch/run.ts) and [schedule](../src/billing/schedule.ts) | A September revision run against July weather is excluded at the trace start. Of 981 captures, 980 start after the example summer trace and 872 after the winter trace. Changing only the example clock to AEST gives a partial supply day in Adelaide. | Separate the decision instant, revision validity and weather source date. Use explicit in-range scenario dates and a common elapsed horizon. Preserve weekday, season and DST assumptions. Withhold incompatible totals with a specific reason until supply allocation is supported. Never silently shift just one candidate or extend an expired offer. |

## What the numbers mean

- **A condition can reverse the decision.** The winter scheduled and selective runs have unrounded bills of $3.54368 and $2.73274. Scheduled charging retains 4.2358 kWh more. The difference of $0.81094 divided by 4.2358 is about **19.145¢ per stored kWh**. At 19¢ the adjusted costs are $2.74 and $2.73. At 20¢ they are $2.70 and $2.73. This is a useful acceptance case for sensitivity, independent of any forecast. Keep the bill separate from comparison value. If only terminal valuation is missing, preserve the independently settled bill and withhold the adjusted comparison. P5 originally withheld both. [P6b](../src/comparison/README.md#matched-scenarios) now retains the bill and tests the reversal.
- **P4 protects load for the whole window.** With 13.5 kWh initially stored, 2 kWh reserve and 500 W demand for four hours, P4 allows 8.925 kWh for export. In a one-day P5 run with no PV, the same demand only from 17:00 to 21:00, export floor at reserve and no grid charging, the controller sells 9.425 kWh and buys 0.5 kWh later. Both conserve energy. The P4 figure is conditional on avoiding later imports. P5 prioritises the house only within the current interval.
- **Reserve protection needs a useful measure.** All 18 example runs have the same 2 kWh minimum because they start at reserve. Compare energy above reserve at a named time, hours of specified backup load covered, or time near reserve with a defined threshold. Label the assumptions. The minimum alone cannot distinguish these runs or establish outage capability.
- **Policy selection changes the result.** Keep each policy fixed across the scenario set when summarising downside. Picking the cheapest policy after seeing each day's weather gives hindsight. A policy veto or missing run must stay visible in the denominator. Compare costs only on matching scenarios and durations. Keep rate stability, effort, exposure, reserve and tested cost separate. Gross export credit omits replenishment, foregone self-consumption and wear.
- **Hardware first still needs a path to plausible inputs.** The examples reuse one load routine and change PV. They demonstrate policy adaptation with fixed demand. Add editable, labelled load and PV scenarios including winter heating and cloudy sequences. Later model deferrable loads with equal service requirements. Keep meter history optional. Interval averages hide short import spikes and cannot verify event or threshold rewards.

## Boundaries and verification

The private collector, review notes, P2 evidence, exact P3 settlement and P5 flow accounting have useful separation. Keep the single net rounding, explicit permissions, independent import and export decisions, and exclusions with reasons. No current approval certifies a real tariff. A production decision still needs endpoint, digest, network, effective period, applicability, tax basis and expiry. A failed refresh marks review stale, but an untouched retailer can age without an error. Define freshness at publication. Record actual response version and status separately from requested version before treating the manifest as a public provenance source.

At review the provisional report types lost policy parameters, result states, terminal valuation and evidence. [P6c](../src/report/README.md) replaced those sketches with validated private files and checks their round trip across all 981 archived captures. A dispatch result embeds terms and eligibility statements. Project only approved fields and reason codes. Treat imported results as private snapshots. An import must never grant permissions, clear a blocker or become an executable schedule. Keep profile, engine, adapter and evidence versions independent.

At review, Node 26.15.1 passed source type-checking and 101 runtime tests. All three examples reproduced. The P0 projection, discovery summary, coverage register and proposal schema matched their checked-in files. Offline verification passed for 358 cached details and eligibility replay matched the 981 counts. An additional strict compile of tests and examples exposed diagnostics in audit, discovery, ingest and interpretation tests, outside the configured source check. Track this separately from calculation defects. No live refresh, browser parity check or production authorisation was performed.
