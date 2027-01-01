# P12a · When should I charge or sell?

**Historical P12a calculation.** The Timed battery-only result below assumes paid charging before dawn. The [schedule comparison](../../design/tariff-schedules.md#implementation-and-evidence) records the later owner decision to use cheaper midday charging and the revised independent calculation.

## Annual baseline

At `08b1e89`, 1,803 portable tests passed. The [worker](../../src/national/compare.ts) already sorted unrounded estimates and offered export curves. Recurring hours were implicit, and there was no configurable financial comparison. The [original reserved answers](validation.md#reserved-answers) and validation manifest matched their recorded hashes. The [reviewed selection](editions.md#regional-measures) has **zero** evidenced full years. Neither the 41 regression details, the five reserved details, five manual schedules, two disputed sales nor historical regional estimates supply substitute yearly prices. Preserve the holds and report each sample separately.

## Independent annual answers

The [2027 ledger](../../test/helpers/year-ledger.ts) has no production imports. It steps through every local date from 1 January through 31 December, pricing the overnight draw from yesterday's carry, replenishment, midday house use, evening deficit and sales. The [comparison test](../../test/integration/home/annual.test.ts) checks complete order and stable picks, exact annual totals by cross multiplication, energy by use, clipping and December carry against the worker calculation. No subtraction of displayed bills. Inputs are invented, conditional on access and payment, with no operator approvals. These cases test approximation under matched flows. They cannot measure forecasting error, actual weather, dispatch feasibility at sub-hour resolution or how many households have such tariffs.

- All four first visits per site. General supply, no veto, Balanced where applicable, required participation unanswered, hypothetical permissions only. 10 kW panels, 32 kWh usable with 2 protected, 6 kW import, 10 kW inverter and export. House uses 4 kWh overnight, 4 summer or 18.8 winter at midday and 8 in the evening. Use fixed kWh over the local night even on clock changes. The ledger carries deliverable AC above reserve, dividing by 0.95 to recover stored kWh. All batteries reach reserve by 04:00. Every midnight opening equals its own closing balance a year later, so no plan receives a net terminal credit.
- [Portable Adelaide](../../test/fixtures/australia.ts) has 36 row visits, 17 annual answers and 19 holds. Monthly surplus after the house in kWh is 59.1, 54, 42.6, 14.9, 5.2, 3.9, 4.3, 9.7, 20.5, 45.5, 52.9 and 60.1. June and July separately need 3.2 and 1.6 midday kWh. In May 5.2 input delivers 4.693 kWh. Buy the remaining 3.307 ÷ 0.9025 overnight to cover the evening. June and July have room for free top-ups. August delivers 8.75425 kWh from solar alone. On sunny summer days, 30 × 0.95 − 12 leaves up to 16.5 kWh to sell. Balanced offers 8.25. April and September offer half the output from the smaller surplus after charging for the house.
- Base and Free use $1.10 daily, 44¢ peak and 22¢ night including tax, 24 kWh free from 11–15 and 4¢ direct. Export adds 11¢ daily and pays 10¢. Discount gives 10% off supply and usage, caps free imports at 16 kWh, charges 22¢ above that, pays 30¢ then 10¢ after 2 kWh of stored sales and zero direct. Without panels, summer leaves 12 free input, 10.83 delivered and 2.83 carried past midnight instead of the 4 on Base. Reward needs both systems, starts at noon after a 22¢ shoulder, pays half Discount's sale rates and credits 85% of 80¢ on qualifying days. All its tested days qualify. Equipment, controlled circuit, subscription and adjusted import holds remain separate.
- [Eight-jurisdiction supplement](../../test/fixtures/annual.ts) uses local midnight and a fixed 6 kWh/kW/day. Both tariffs pay 4¢ direct. Flat charges $1 plus 30¢/kWh. Timed charges 10¢ midday, 45¢ peak and 20¢ overnight. Its daily supply in cents for ACT, NSW, QLD, SA, TAS, VIC, WA and NT respectively is 100, 110, 90, 105, 95, 120, 80 and 100. Battery alone carries zero at midnight and can replace 8 peak kWh on Timed. Solar with storage carries 4. Both families use 95% each way.

| 2027 worked prices in AUD, rounded here only | Neither | Battery | Solar | Both |
| --- | ---: | ---: | ---: | ---: |
| Base and Free each | 2007.50 | 710.06 | 1555.52 | 181.12 |
| Export | 2047.65 | 750.21 | 917.70 | −220.90 |
| Discount | 1908.21 | 971.09 | 1806.75 | 177.10 |
| Reward | held | held | held | 110.11 |
| Supplement Flat | 2929.52 | 2929.52 | 1028.30 | −91.58 |
| Supplement Timed at $1 supply | 2387.84 | 1720.93 | 1320.30 | −91.58 |

Add $3.65 to Timed per extra daily cent, subtract for reductions. A negative cost is a net credit under these assumptions. The original ledger supplied 41.2 spare winter kWh in the supplement. The first run failed both solar homes in each of eight networks. Panels would generate 12 kW for four hours, so the inverter clips 8 kWh before heating. That leaves 33.2 spare. At 4¢ × 8 × 183, the original ledger understated both tariffs by **$58.56** in all 32 solar estimates. No change of leader or tie. Corrected the independent flow, retained the engine and added the separate clipping assertion. No other misses outside ±$50 or changed choices.

| Final absolute error against matched flows | Estimates | Maximum AUD | Outside ±$50 | Changed order |
| --- | ---: | ---: | ---: | ---: |
| Portable Base, Free, Export | 12 | 0 | 0 | 0 |
| Discount and Reward | 5 | 0 | 0 | 0 |
| Supplement Flat | 32 | 0 | 0 | 0 |
| Supplement Timed | 32 | 0 | 0 | 0 |
| Reviewed national selection | 0 | unknown | untested | untested |

Each supplement network contributes eight estimates. Each ownership group contributes 20 overall except both systems with 21. All 36 orders agree, including exact ties. This is a controlled validation of the repeating profiles. The [financially close rule](../../DECISIONS.md#approximate-yearly-costs) has a different purpose.

## Local actions

The [offline journeys](../../test/helpers/australian-journeys.ts) use the same illustrative Adelaide terms. Neither system installed, the 16 kWh allowance with a payment discount beats Base by $99.2948 at 4.7 kW winter heating. At 6 kW the house takes 24 kWh over four hours. The extra 8 × $0.22 × 90% × 183 costs $289.872, more than the $200.75 annual discount on common charges. Base now saves $89.122. Free ties Base but requires a participation check.

With panels alone, the 10¢ direct credit wins on the supplied profile. At zero yield, paying its higher supply buys no export benefit. Discount now saves $139.4448 against it. With both systems, an adjusted import price and disputed entry can still leave 8.25 summer kWh to inspect for a conditional 18–21 sale. No enrolment, access or switch follows. The [worker guide](../../src/national/results.md#when-can-i-act) describes rates, periods and gaps.

## Financial comparisons

[Worked pairs](../../src/national/compare.test.ts) and the [smallest exact unit](../../src/national/difference.test.ts) test signs separately. For a house with no winter midday demand, B saves 96¢ per day on supply and costs 55¢ more on each of four summer midday kWh. A leads by $225.68 in summer. B leads by $175.68 in winter. A's $50 annual advantage fails the strict close test. Lowering B's supply by $0.000000000000000001 makes it close and raising it keeps it outside. All three gaps display as $50. The [independent ledger check](../../test/integration/home/annual.test.ts) also checks both directions for every eligible pair, 56 pin comparisons in portable Adelaide and 64 in the supplement.

A separate pair saves 20¢ per day in opposite seasons. Fixed month weights assigned the wrong leader to the 365 days from 1 May 2027. Those dates include 29 February 2028 and stop on 29 April. Summer wins 183 days to 182, a 20¢ lead. Starting 1 May 2028 reverses those counts. [Calendar weighting](../../src/national/recurring.ts) now follows the dates. This changes a synthetic pick, independently of closeness.

With [tiered sales](../../src/national/crossover.test.ts) and a 1 kW export limit, the two plans tie at 1 through 2 kWh and the higher supply becomes worthwhile above that. At 3 kWh the extra 5¢ per day saves $18.25. A threshold of $18.25 leaves the comparison outside. $18.26 makes it close. The tied interval and order stay fixed. Earning that extra credit depends on spare solar, timing and permission. A household that avoids selling can prefer the lower fixed charge.

## Acceptance review

[Phase criteria](../../ROADMAP.md#p12a-visual-comparison-and-approximate-costs) verified locally on production revision `9590849` plus final validation changes. The [annual comparison](../../test/integration/home/annual.test.ts) also checks overnight and evening imports independently. The worker returns local bands and holds for all four row types. Neither the chosen routine nor an alternative grants permission. Inspection, ranking and reference limits still apply. The annual ledger and the household close rule are independent.

- Node 26.15.1 check, coverage and readability passed. 1,865 tests, no skips, 99.54% lines and 96.88% branches. Seed 47 passed all 1,865 in each of the eight [documented zones](../../TESTING.md#running-the-checks) at the production revision. Repeated all 36 dated ledger cases in each after adding the two import checks. Coverage review found all lines exercised in the new difference and timeline modules. Keep exact sign and equality checks alongside whole replies. Remaining risks include combinations of missing evidence and payment or equipment changes outside the fixed ledger.
- [Intercepted Chromium](../../test/worker/australia.mjs) matched Node on all 81 indicative results and offline pins, 97 Australian journeys, 20 previous discrepancies and interrupted reset with the four first visits and edits. Invalid thresholds reject before download. The wider browser suite matched 169 historical household comparisons, 16 portable routes, billing and report checks. An empty directory with only the [allowed production sources](../../TESTING.md#national-comparison-and-validation), operator sources, package files and reset data passed an offline locked install. Both browser entries bundled. The isolated worker repeated the Australian checks. The isolated operator twice reproduced [both reset hashes](editions.md#baseline-and-price-reset) and produced the private diff.
- [Private replays](../../TESTING.md#private-replays) matched both discovery diffs, managed, study, workload, current listings and strategies. Repeated regional manifest and object hashes matched. The 119 historical results retained their checksum. The joined snapshot validated and all 17 historical browser routes matched. The 41-detail regression draw still has 82 matching components or holds and no exact feed matches in that historical join. The historical switch suggestion on a disputed revision remains confined to that path.
- [Reserved answers](validation.md#reserved-answers) replayed in Node and Chromium for four homes. Five isolated pairs, five manual day examples and two disputed sales stayed inspectable without a yearly bill. **No real annual pair** supports an accuracy or closeness claim. The private edition digests and all [18 network rows and denominators](editions.md#regional-measures) matched, with twelve conditional actions in nine files, zero complete seasonal pairs and zero annual estimates. This verifies archived evidence only. No renewed terms, rights, approval, deployment, hardware or usability result.
