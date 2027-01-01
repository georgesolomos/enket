# P11g · Australian household decisions

## Reserved answers

The [P11f draw and procedure](draw.md#acceptance-review) stayed sealed through the three implementation milestones (`09e2e4a`, `4ff6da1`, `d1ff67f`). Verified the three draw commitments, validation manifest, all five source hashes and every listing field. Retain ignored `.enket/p11f/validation.json`, the original captures and `.enket/p11g/targets.json` (SHA-256 `2ac7c2668857c4f7bc10a50d01b2b19ff087fadbd5a2b989736faa6c184ea278`) for independent replay. Recorded the following answers independently before running the comparisons. On 29 December 2026 at 05:47 UTC each fresh v3 response matched the original bytes. Source review is separate from implementation. No measurement of human throughput.

Compare a residual 6 kWh in the hour beginning 18:00 with noon on Tuesday 12 January 2027 local time. Use only the general circuit. The numbers describe raw energy components before other charges or adjustments. Four pairs require the same-unit assumption even for direction. Never infer free use from a zero with no unit. All five lack evidence for a whole bill or a switch.

| Draw order and scope | Independent answer | Conditions to retain |
| --- | --- | --- |
| 0 · United Energy market | Smaller listed number at noon. Both amounts held. | Smart meter, sign-up payment, controlled circuit separate. No confirmed allowance. |
| 1 · Energex market | 6 × 0.204 = $1.224 at 18:00. 6 × 0.181 = $1.086 at noon. | Electronic billing, channel and meter. Check clock wording. The monthly demand label, unit and hours conflict. No demand benefit assumed. |
| 2 · Endeavour standing | Flat, both amounts held. | Regulated residential flat tariff, meter, verify export separately. |
| 3 · Powercor standing | Both Tuesday hours have the same number even across 13.7. Both amounts held. | Network tariff and separate circuit, no inference for weekends. |
| 4 · Jemena standing | Flat, both amounts held. | New account and credit check. |

These are the original unseen targets. The first national contract could express neither isolated hours nor a demand hold on such an example. Preserve that gap in interpreting the results. The added general-use example is a response to the review. A subsequent pass tests the resulting implementation and is not an independent estimate of generalisation.

## Real alternatives

Use the [separately reviewed schedules and arithmetic](draw.md#outside-the-directory) unchanged. Compare the same residual loads and the same day including supply and GST. A change of lead on a hypothetical shift does not authorise an automation routine or an annual estimate. In Broome expect no time advantage, plus 0.585 kWh extra imports for the grid refill. Exclude unconfirmed supplies.

The [Flow Power index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) still warns of closure. Both [MRE2 sources](../regional/comparison.md#happy-hour-enrolment) were byte-identical on the 05:47 recheck. Keep both disputed. A three-hour 18–21 sale fits inside 17:30–21:30. At 8.25 kWh the component is $2.8875 before any other effect. Hold adjusted purchases and do not invite switching.

## Acceptance review

At `58573c8` the strict replay failed 20 times with 94 passes. At `d1ff67f` plus the P11g acceptance changes all 114 pass. [All twenty targets](../../test/helpers/australian-gaps.ts) now run in ordinary CI. The [portable worker exercise](../../test/worker/australia.mjs) covers 89 earlier journeys plus the 20 repairs. Five elapsed-hour and contract-weekday probes still run on the independent billing path in both runtimes. The exercise keeps all four first visits across 16 networks. No postcode or household edits entered requests.

| P11f gap | Reconciliation |
| --- | --- |
| Export limit | The higher credit saves $637.82 with the original illustrative surplus and loses $40.15 at zero export. Declining stored sales alone retains direct exports. [Independent annual example](../../src/national/recurring.test.ts) and [crossover](../../src/national/crossover.test.ts) also change the choice. |
| Six refill thresholds | A 2 kW connection and exactly 5.70 kWh of usable space above reserve suffice. At 1.99 kW or 26.31 kWh protected out of 32, the full refill is unavailable. |
| Heating, evening use, yield and free refusal | 3 kW over three hours needs 9 kWh. A 2 kWh evening cannot absorb the fixed refill. Zero yield supplies no solar charge. Free refusal preserves a worthwhile paid refill. |
| Saved WA and ACT examples, second SA postcode | Active stars persist with held pins, useful rows appear without an annual ranking, and 5006 reports no reviewed plans. Separate notices distinguish replacement and withdrawal. |
| Dispute, closure and two participation refusals | Inspection survives all four. No automatic switch invitation, regardless of whether the VPP filter is applied. Required control and physically impossible actions also block picks. |
| Excess and hypothetical routine | Verified 20 cent excess restores the $5.016 gross winter purchase. The $3.7808 alternative remains hypothetical under Set and forget. |

[Mixed-file changes](../../test/helpers/portability.ts) matched in Node and Chromium. Renaming a revision and moving identical terms between two networks preserved the amount with the same assumptions. A newly added 10 cent supply reduction before GST saved $40.15. Rehashing a further unreviewed change failed. The prior pair accepted a zero-export edit offline. A reviewed withdrawal then removed the option and explained the lost star and pin. Dates, location conditions, participation and a supply change have separate tests. The historical [119-result checksum](draw.md#acceptance-review) remained unchanged.

[Private validation](validation.mjs) matched the reserved answers, both disputed access checks and all five manual tariffs in Node and intercepted Chromium, with four ownership combinations and offline pins. All twelve exact revisions remain outside annual rankings. The daily order favoured flat then timed after moving appliances in both Perth ($5.85 vs $6.90, then $4.12 timed) and Darwin ($5.06 vs $5.13, then $4.68 timed). In Broome town, moving appliances leaves $5.85 unchanged and replacing direct use through storage adds losses. These comparisons depend on meter and tariff conditions. They establish neither annual accuracy nor availability to an address.

### Verification and limits

- Node 26.15.1 on the final P11g tree. [Required checks](../../TESTING.md#running-the-checks) passed, 1,558 tests, 98.90% lines, 96.64% branches and no readability findings. Eight seeded host zones, 1,198 tests each. Remaining risks include the exact touch at a crossover and uncommon partial clock windows. The static fetch and worker entry are exercised in Chromium outside Node coverage.
- The [bundle boundary](../../test/integration/engine/boundary.test.ts) enforces both entry graphs. A separate offline locked install in an empty directory with only the required production sources built both entries. The resulting worker repeated all 109 Australian journeys and the mixed update exercise without the prototype, historical tables, tests or archives in the build. The test driver supplies the inputs independently.
- Ran the [private replays](../../TESTING.md#private-replays) for discovery, managed collection, both historical diffs, study populations, workload, current sources, strategy schedules and staged national join. Repeated regional build hashes matched. Ran the advisory historical regional benchmark, private 17-route browser replay, draw and 82 private component checks including offline Chromium. The old join still lacks the 41 feed revisions and still suggests a disputed offer. These are retained historical findings. The national path uses separate scoped projections.
- Shared transport, clock delegation, mixed projection and worker wiring are covered at their integration boundaries. Independent rules have [colocated tests](../../src/national). No hardware test, hosted performance or usability study, prototype edit, live approval or publication. Limited evidence excludes annual projections of the reserved and manual cases, wholesale or subscription totals, specialist EV, prepayment and capacity tariffs, unsupported locations and unreviewed regulatory successors. No inference about national reach. Keep the [release holds](../regional/publication.md#source-and-rights-review) and [P11h boundary](../../ROADMAP.md#p11h-repeatable-catalogue-updates).
