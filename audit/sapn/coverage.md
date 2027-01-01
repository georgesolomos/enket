# Historical Adelaide coverage

**A fourth charging hour could help a home running winter heating.** In the [pilot](pilot.md#conditional-comparisons), the 6 kW connection has 2.3 kW left after household imports. Three hours allow 6.9 kWh into the battery. Four allow 9.2 kWh, but the house and battery together then reach Free 4’s 24 kWh fair-use threshold. The archive alone cannot establish what happens at that threshold.

## Reproduce the sample

Run from the repository root. The [tests](../../test/integration/audit/regional.test.ts) use portable fixtures. The [audit](coverage.mjs) needs the private December 2026 discovery archive in `audit/raw/discovery/`. The default output lists the thirteen cases. Keep the detailed JSON local.

```sh
mise exec -- node --test test/integration/audit/regional.test.ts
mise exec -- node audit/sapn/coverage.mjs
mise exec -- node audit/sapn/coverage.mjs --json
```

[Readiness](../readiness.mjs) and [this replay](regional.ts) use the same [population and counting rules](../discovery/population.ts). Reconcile each detail against its listing and hash the original bytes. Count one record per endpoint and full plan ID. Require explicit inclusion of 5000 and SA Power Networks, with no postcode exclusion. A malformed exclusion list fails the match. Apply no meter, date, household or product filters to the geography count.

Of **981 captures**, 214 had a recognised window. **71** matched the geography. Twelve of those showed a timed zero import tier and three showed timed exports. Two had both, giving **13 distinct captures**. All thirteen need confirmation. A timed export may pay zero, and a zero tier may have a limit. These figures describe this historical sample only. Keep the later [90/624 study](study.md), the collector snapshot and the supplementary AGL quote separate.

## What can the household compare?

Each measure counts a capture at most once. The columns overlap. A physical limit can coexist with a held cost. Two clocks, several bands or two directions never create extra offers.

| Measure | Of 71 regional captures | Of 13 with windows |
| --- | ---: | ---: |
| Matched a pinned P7 study | 3 | 3 |
| At least one P7 hardware bound | 3 | 3 |
| At least one P7 conditional volume split | 2 | 2 |
| Recurring P9 household example | 5 | 4 |
| Dated P9 household example | 9 | 9 |
| Indicative summer net | 4 | 3 |
| Indicative winter net | 4 | 3 |
| Indicative annual net | 2 | 2 |
| Confirmed battery action permissions | 0 | 0 |
| Priced trace bills | 0 | 0 |

**P7** uses the 8 kW solar, 13.5 kWh usable [pilot](pilot.ts) at 25 December 2026 00:00 UTC, with [independent heating and export questions](windows.ts) on 26 December. The export test starts full with 500 W residual demand. A conditional split allocates Wh under a stated allowance hypothesis. Never add these independent quantities or treat them as earnings. The separate trace receives no billing terms.

**P9** runs [compareHome](../../src/home/README.md) on five recurring revisions, [six dated daily revisions](../../src/home/dated.md#daily-24-kwh-windows), [two dated weekend revisions](../../src/home/dated.md#radian-weekends) and [EVMax](../../src/home/dated.md#covau-evmax) using Balanced, 10 kW solar and 32 kWh usable. The decision instant supplies the test catalogue timestamp because per-response retrieval times are unavailable. No corrections are active. The [nineteen-version comparison and separate quote](../../test/integration/offers/agl-rewards.test.ts) remain a different exercise. The JSON includes every regional capture, exact source identity, listed windows, prices and dates, screen, study results and any household example. The `household` field counts recurring comparisons. The separate `dated` field counts each charging or sale revision once across all loads and dates. All thirteen windows now have a household comparison.

| Window capture | What the evidence supports and what remains open |
| --- | --- |
| CovaU SolarMax · COV1117616MRE3@EME | Both clock hypotheses bound charging at 6.9 kWh and independent exports at 9.425 kWh. The household example assumes local hours and the 30 kWh tier first. Clock precedence and stored-solar rights could change its annual result. |
| GloBird ZEROHERO · GLO1127666MRE2@EME | Charging has a physical bound only because daily and 28-day terms conflict. The separate 9.425 kWh export fits the conditional 15 kWh incentive. The annual example assumes a daily reset and an inclusive credit. |
| OVO Free 4 · OVO704475MRE26@EME | The 9.2 kWh hardware limit survives the missing volume. The household example can show charging under a 24 kWh assumption. Stale feed-in dates hold both seasonal nets and the annual amount. |
| Dodo Solar Sharer · DOD1110329SRE1@EME | No pinned P7 study. The reviewed household rule keeps seasonal examples, with the annual amount held because the retailer credit ends in June 2027. |

The other 58 regional records have no recognised window. Future X Anytime (FXP1125552SRE1@EME) supplies the fifth household example and both seasonal nets. Its offer ends inside the example year. The other 57 stay outside the worked selection.

## Nine exact matches to the 26 December study

**Radian gives a battery-only home two different reasons to skip a free refill.** On Monday 14 June 2027 there is no zero tier. On Saturday 12 June, the tier runs 10 am–4 pm local. Heating at 4.7 kW from 11 am to 3 pm takes 18.8 kWh. Reserving the house's share first exhausts the 15 kWh and leaves 3.8 kWh above it. The battery could physically take 17.2 kWh through the 6 kW connection, yet **0 kWh** remains in the first tier. Charging before the heating starts could move more household use to the second price.

Both versions list Saturday and Sunday, 15 kWh per day on general usage, then 0.072727 AUD/kWh. Both require a Type 4 meter in the feed. Keep the separate controlled-load circuit outside the split. With the same 32 kWh usable battery, reducing demand to 1 kW leaves **11 kWh** for Saturday charging. With the original heating and 10 kW of example June solar, **9.3964 kWh** of grid input covers the remaining refill. See the [independent quantities and assumptions](charging.md#which-limit-matters). None of these examples establishes access or a right to charge.

### Reproduce the match

Run `mise exec -- node audit/sapn/study.mjs --historical` with both private archives. Keep the JSON local. [Portable tests](../../test/integration/audit/midday.test.ts) run without either archive.

The [cross-check](historical.ts) starts with the **13/71** discovery geography sample at `2026-12-25T00:00:00Z`. Four windows have recurring household examples. Each of the other nine matches exactly one of the **90/624** in-date windows at `2026-12-26T05:17:18.132Z`. All nine dated comparisons belong to the [73 outside the recurring selection](study.md#coverage-of-all-73-unmatched-records). The two samples overlap. Their counts stay separate.

Both archives resolve 5000 to SA Power Networks for these records. The check reconciles listing and detail, then requires the same endpoint, full ID, update instant, SHA-256 of the original bytes and effective bounds. It checks the discovery instant separately because geography alone does not filter expired plans. The [study loader](study.ts) pins the later manifest and verifies the accepted objects. All nine still need confirmation in both pilot screens. The Type 4 pilot supplies no meter answer for a new visitor.

Times below are UTC. Effective dates start at midnight and exclude the end. A dash means no listed end. The JSON includes the full digests, both screens, circuit counts, source windows and study samples.

| Endpoint and full ID | Last update | Effective from / to | Listed meter types | What to check |
| --- | --- | --- | --- | --- |
| radian · IOR1219569MRE1@EME | 2026-11-18 04:53:15.978 | 2026-11-18 / — | 4 | General usage, weekend timer |
| radian · IOR1219570MRE1@EME | 2026-11-18 04:53:16.438 | 2026-11-18 / — | 4 | Same timer, separate controlled load |
| alinta · ALI1138361SRE2@EME | 2026-07-09 05:07:16.178 | 2026-07-09 / — | 4, 4a, 5 | Controlled load, network tariff, contract and qualifications |
| covau · COV1117999SRE1@EME | 2026-06-30 14:06:51.067 | 2026-07-01 / — | 4, 4a | Listed AEST, reviewed local hours, opt-in and qualifications |
| future-x · FXP1125577SRE1@EME | 2026-07-01 00:32:10.606 | 2026-07-01 / 2027-06-30 | 4, 4a | Expiry and 0.17875636 AUD/kWh tail. Keep the flat control separate |
| globird · GLO1128317SRE2@EME | 2026-07-03 07:56:30.462 | 2026-07-03 / 2027-06-30 | 4 | Expiry and controlled load. No ZEROHERO benefits inferred |
| lumo · LUM1116702SRE3@EME | 2026-12-14 14:05:26.023 | 2026-12-15 / — | 4, 4a | Meter clock, network tariff and reasonable use on primary load |
| powershop · PSH1221650SRE1@EME | 2026-12-09 14:05:25.109 | 2026-12-10 / — | 4, 4a, 5 | Controlled load, network tariff and qualifications |
| covau · COV1117615MRE3@EME | 2026-09-30 14:08:00.190 | 2026-10-01 / — | 4, 4a | EVMax smart meter, fixed AEST and export origin |

**Six daily windows** list 24 kWh from noon through 14:59 every day. The Saturday and Monday schedules both include this tier. In June all six household examples use noon–3 pm local. CovaU's AEST field gives 11:30 am–2:30 pm in the frozen study. The [separate standing review](daily.md#covau-standing-clock) establishes local time and the daily allowance for that revision. At 4.7 kW, the house takes 14.1 kWh inside the window. Connection headroom limits battery input to **3.9 kWh**, leaving 6 kWh of the assumed shared tier unused. With 10 kW solar and 32 kWh usable, the June example can take the remaining 9.3964 kWh refill on either day. Keep this a conditional split. The historical match alone establishes no regulated entitlement or verified reset.

**EVMax** lists 2¢/kWh from 16:00 through 22:59 AEST and zero otherwise. [One spare solar kWh](sales.md#when-to-sell-spare-solar) sold directly at 4 pm Adelaide time would earn zero in January and 2¢ in June. Waiting until 8:30 pm would deliver 0.9025 kWh after losses, worth 1.805¢ in either month if eligible. This changes the preferred sale time without establishing actual surplus, storage room or permission.

### Partial results in compareHome

[Radian](../../test/integration/offers/radian.test.ts), [all six daily versions](../../test/integration/offers/daily.test.ts) and [EVMax](../../test/integration/offers/evmax.test.ts) have dated results in Node and the worker. [compareHome](../../src/home/compare.ts) keeps these dates outside the recurring seasonal calculation. Treating Saturday as a typical winter day would overstate weekday charging and the monthly solar profile has no production at 4 pm.

- The private builder projects a [strict catalogue](../../src/home/catalogue.ts) with the exact revision key, dates, listed meter types, circuit, clock, days, hours and rates. Paths, prose, raw bytes and audit modules remain outside the worker.
- Each entry under `versions[key]` includes facts, checks, eligibility, permissions and [dated examples](../../src/home/dated.ts). On charging rows, Radian Monday is `inapplicable` with reason `no-window`. A Saturday `indicative` first-tier input can be `"0"` after heating. Missing tier evidence holds the split and preserves independent limits. Declining grid charging removes the refill while preserving household use.
- On EVMax the [one-kWh sensitivity](../../src/home/surplus.ts) keeps direct and stored rights separate. The schedule stays visible without solar. A battery veto preserves the direct option. The dates and credits are conditional on the listed AEST clock and eligible surplus.
- Summer, winter and annual nets stay held for all nine. The [mixed catalogue check](../../test/integration/offers/radian.test.ts) preserves nineteen recurring results, the quote and picks. The [worker check](../../test/worker/parity.mjs) compares the same portable inputs with Node.
