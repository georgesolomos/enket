# Household acceptance checks

Can a household see why a plan wins and change its mind offline?
Run these fictional examples on the [built site](site/landing.spec.ts)
and in [Storybook](showcase/landing.spec.ts). Both use the
[same assertions](helpers/households.ts). For commands, see
[focused browser runs](browser.md#local-development).

## Four household acceptance cases

Start each visit in a fresh context with reduced motion. Use desktop
(1434 × 844, keyboard) and phone (390 × 844, touch). Enter **5000** and
answer only the two ownership questions. Leave installed sizes blank.
Expect 10 kW solar and 32 kWh usable storage where owned.

Choose **Compare plans**. Check focus on the heading, then go offline.
Start with All rates, Controlled load set to No, and Balanced for a
battery. No savings appear until the household supplies a reference.

| Home | Expected result | Change one thing |
| --- | --- | --- |
| Solar and battery | Export leads the year. Reward costs $101.15 less than Export over winter. | On Reward, Maximise earnings raises summer sales from 10.81 to 21.63 kWh/day. Set and forget removes the sale. |
| Battery only | Free leaves 5.2 kWh for charging after 18.8 kWh of winter household use from 11 am to 3 pm. | Decline the refill. The household keeps its free allocation. |
| Solar only | Pin Base. Export saves $586.09 a year. | Set grid export to zero. Export now costs $40.15 more. Direct rates remain visible without storage controls. |
| Neither | Free covers 4 kWh in summer and 18.8 kWh in winter. Only purchases appear. | Open Free and check $1.10/day supply and 44¢/kWh peak including GST. |

### Does the shortlist still make sense?

With both systems, star Export and Reward. Keep the pair fixed as the
grid export limit changes. Compare exact amounts before rounding. A third
offer can move up the full list without replacing either star.

| Export limit | Annual advantage | Seasonal check |
| --- | --- | --- |
| 10 kW | Export by $343.13 | Export leads summer by $444.28. Reward wins winter. |
| 1 kW | Reward by $75.04 | Export still leads summer by $23.32. |
| 0 kW | Reward by $259.84 | Reward wins both seasons. Listed rates remain visible. |

Return to the [shortlist](showcase/shortlist.spec.ts) with the keyboard.
Check focus, open details, and stars. Restore the starting settings before
each of these independent checks.

- **Current plan outside the filter.** Choose Time of use and pin Managed.
  Keep the reference and withhold savings. Return to All rates to inspect
  the remote control condition.
- **Separate circuit.** Choosing Yes removes whole-home estimates and
  picks for this fixture. Choose No to restore the comparison.
- **Battery routine.** Compare Base, Reward, and Discount. Balanced picks
  Reward, Set and forget picks Base, and Maximise earnings picks Discount.
- **Winter generation.** Set winter solar to zero. On [Base](site/offers.spec.ts),
  the annual estimate with the Balanced timer is $420.92 against $539.68
  under Set and forget. The $118.76 advantage depends on that assumption.
- **Manual bill.** Reproduce the [GST reversal](../design/tariff-schedules.md#why-the-gst-reminder-matters)
  before checking a timed bill.

## Other scenario groups

For search, bill entry, charts, navigation, and focus, use the
[browser test index](browser.md#finding-a-failure).

Use the [built site fixture](site/fixture.ts) at 04:00 UTC on 29 December
2026. The local preview uses the device clock and may have different
offers. Start afresh for each [supply check](site/supply.spec.ts).

| Postcode | Expected next step |
| --- | --- |
| 2113 | Choose between two networks. |
| 6725 | Confirm the town before comparing. |
| 0872 | Keep the leading zero and explain the coverage gap. |
| 2648 | Distinguish two coverage gaps from an offer missing a unit. |
| 0800 | Inspect limited results outside the landing story’s five postcodes. |

Use the [separate 5000 fixture](site/limited.spec.ts) for the
[limited day](../src/national/calculation.md#comparing-fixed-routines),
a 1 kW import limit leaves room for 6 kWh in six hours. An 8 kWh evening
fails. Move 3 kWh to midday and check the $4.80 day with 5 kWh remaining
in the evening. At 0 kW neither routine fits. The $1.00/day supply remains known. Where units are missing,
compare hourly rates only if both are per kWh. Neither case prices a year.

## Coverage gaps and separate checks

- Check [full worker replies](worker/australia.mjs) against Node and
  [independent answers](helpers/australian-gaps.ts). The page exercises
  only the visible result.
- Check [recovery, privacy, and accessibility](browser.md#finding-a-failure)
  separately, including stale replies, withdrawal, missing prices, tied
  ranges, and labels on small screens.
- Keep the [earlier pilot, prototype, and regional cases](historical-comparisons.md)
  separate. The [original twelve](../audit/national/editions.md#regional-measures)
  support no annual prices. The retired TypeScript page is at `6d7708f`.
- Emulation cannot establish unaided shortlist time. The owner chose
  [informal feedback](../ROADMAP.md#household-observation). Verify the
  [release candidate](../review/release-readiness.md#household-acceptance)
  on actual devices, including conditions, coverage limits, and credits.
