# Historical Adelaide coverage

**A fourth charging hour could help a home running winter heating.** In the [pilot](README.md#conditional-comparisons), the 6 kW connection has 2.3 kW left after household imports. Three hours allow 6.9 kWh into the battery. Four allow 9.2 kWh, but the house and battery together then reach Free 4’s 24 kWh fair-use threshold. The archive alone cannot establish what happens at that threshold.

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
| At least one independent hardware bound | 3 | 3 |
| At least one conditional volume split | 2 | 2 |
| Exact P9 household example | 5 | 4 |
| Indicative summer net | 4 | 3 |
| Indicative winter net | 4 | 3 |
| Indicative annual net | 2 | 2 |
| Confirmed battery action permissions | 0 | 0 |
| Priced trace bills | 0 | 0 |

**P7** uses the 8 kW solar, 13.5 kWh usable [pilot](pilot.ts) at 25 December 2026 00:00 UTC, with [independent heating and export questions](windows.ts) on 26 December. The export test starts full with 500 W residual demand. A conditional split allocates Wh under a stated allowance hypothesis. Never add these independent quantities or treat them as earnings. The separate trace receives no billing terms.

**P9** runs [compareHome](../../src/home/README.md) on the five matching revisions using Balanced, 10 kW solar and 32 kWh usable. The decision instant supplies the test catalogue timestamp because per-response retrieval times are unavailable. No corrections are active. The [nineteen-version comparison and separate quote](../../test/integration/home/agl-rewards.test.ts) remain a different exercise. The JSON includes every regional capture, exact source identity, listed windows, prices and dates, screen, study results and any household example. A null household result leaves the evidence visible.

| Window capture | What the evidence supports and what remains open |
| --- | --- |
| CovaU SolarMax · COV1117616MRE3@EME | Both clock hypotheses bound charging at 6.9 kWh and independent exports at 9.425 kWh. The household example assumes local hours and the 30 kWh tier first. Clock precedence and stored-solar rights could change its annual result. |
| GloBird ZEROHERO · GLO1127666MRE2@EME | Charging has a physical bound only because daily and 28-day terms conflict. The separate 9.425 kWh export fits the conditional 15 kWh incentive. The annual example assumes a daily reset and an inclusive credit. |
| OVO Free 4 · OVO704475MRE26@EME | The 9.2 kWh hardware limit survives the missing volume. The household example can show charging under a 24 kWh assumption. Stale feed-in dates hold both seasonal nets and the annual amount. |
| Dodo Solar Sharer · DOD1110329SRE1@EME | No pinned P7 study. The reviewed household rule keeps seasonal examples, with the annual amount held because the retailer credit ends in June 2027. |
| Alinta · ALI1138361SRE2@EME | Local noon tier with controlled load. Check circuit scope and network tariff. |
| CovaU · COV1117999SRE1@EME | Noon uses the listed AEST clock. A local timer would shift the opportunity in Adelaide. |
| Future X · FXP1125577SRE1@EME | Local noon tier with a 0.17875636 AUD/kWh tail. The offer ends in June 2027. The flat control has a different ID. |
| GloBird · GLO1128317SRE2@EME | Local noon tier with controlled load. No basis to transfer ZEROHERO benefits. |
| Lumo · LUM1116702SRE3@EME | Local noon tier. Check network tariff and benefit conditions. |
| Powershop · PSH1221650SRE1@EME | Local noon tier with controlled load. Confirm circuit and network tariff. |
| Radian · IOR1219569MRE1@EME | Weekend tier only. Weekday charging cannot use this window. |
| Radian · IOR1219570MRE1@EME | Same weekend hours with controlled load. Which circuit can use the tier remains open. |
| CovaU EVMax · COV1117615MRE3@EME | Timed exports only. Listed 2¢/kWh from 16:00 through 22:59 AEST and zero otherwise. No assumption that stored energy qualifies. |

The seven noon tiers from Dodo through Powershop list 24 kWh at zero from 12:00 through 14:59 daily. Only Dodo has a matching household rule. Both weekend tiers list 15 kWh at zero from 10:00 through 15:59 on Saturday and Sunday, then 0.072727 AUD/kWh. The last nine rows have neither a matching study nor a household rule. Matching hours and volumes alone cannot establish a shared allowance, reset, circuit or permission.

The other 58 regional records have no recognised window. Future X Anytime (FXP1125552SRE1@EME) supplies the fifth household example and both seasonal nets. Its offer ends inside the example year. The other 57 stay outside the worked selection.
