# SA Power Networks coverage on 26 December 2026

**A household can compare summer costs on both Dodo Solar Sharer versions, but only one gives a winter cost.** In the [Balanced example](../../src/home/README.md#dodo-solar-sharer), the sunny day costs $1.41 on either version because the home never needs the noon tier. In winter the general-use version gives $2.26 per day. The controlled-load version leaves the allowance and excess price unclear. Counting visible windows alone would miss that difference.

## Reproduce the study

Run from the repository root. The [tests](../../test/study.test.ts) and [Chromium worker check](../../test/browser.mjs) use portable fixtures. The [offline replay](study.mjs) requires the original private `.enket/p8a3/capture.json` and its object store. Keep detailed JSON local.

```sh
mise exec -- node --test test/study.test.ts test/regional.test.ts
mise exec -- npm run test:browser
mise exec -- node audit/sapn/study.mjs
mise exec -- node audit/sapn/study.mjs --json
```

The [loader](study.ts) checks the pinned manifest digest and reads only the accepted list pages and their SA Power Networks residential electricity details. It verifies object hashes and reconciles each detail with its listing. Rejected pagination attempts stay outside the sample. The original [private verification and report commands](../../PROGRESS.md#offline-commands) provide an independent check.

Count once per endpoint and full plan ID. All **681** details included postcode 5000 and SA Power Networks with no postcode exclusion. At the collection start, `2026-12-26T05:17:18.132Z`, **57** had ended, including eight with windows. The [date check](study.ts) includes the start, excludes the end and accepts an absent end. Missing starts, malformed dates and reversed intervals stay outside the in-date count. The JSON accounts for each omitted record.

| Evidence | All details | Within listed dates |
| --- | ---: | ---: |
| Records | 681 | 624 |
| Timed zero import tier | 84 | 76 |
| Timed export | 27 | 27 |
| Both | 13 | 13 |
| Either | 98 | 90 |

Of 345 in-date time-of-use records, 86 have a window. The remaining four window records are Flow Power single-rate versions with timed exports. A single import price can still leave a reason to shift sales. A timed export can pay zero. A zero import tier can be capped or conditional. These historical figures measure recognised features before any household screen. They say nothing about current availability.

## What could a home compare?

The measures overlap. Hardware, conditional splits, household examples, permissions and bills answer separate questions. A record counts once per measure, even with several bands or clocks.

| Measure | Of 624 in date | Of 90 with windows |
| --- | ---: | ---: |
| Exact P7 study | 3 | 3 |
| Independent hardware bound | 3 | 3 |
| Conditional volume split | 2 | 2 |
| Exact P9 household example | 19 | 17 |
| Indicative summer net | 12 | 10 |
| Indicative winter net | 11 | 9 |
| Indicative annual net | 5 | 4 |
| Confirmed battery action permissions | 0 | 0 |
| Priced trace bills | 0 | 0 |

**P7** uses the [pilot home](pilot.ts) with 8 kW solar, 13.5 kWh usable and a Type 4 meter. Among the 90, 78 need confirmation and 12 are excluded by metering or market exposure. The [independent heating and export questions](windows.ts) apply only to the three pinned responses. The trace receives no billing terms.

**P9** uses [compareHome](../../src/home/README.md) with Balanced, 10 kW solar, 32 kWh usable and no corrections. The study start supplies the test catalogue time and the decision instant. Exact membership requires the [worked selection](../../test/archived-fixture.ts), matching geography, endpoint, ID, revision timestamp and response digest from the pinned manifest. The replay checks the resulting amounts and holds against the portable examples. All nineteen still need eligibility confirmation. The first comparison leaves permissions unknown. In particular, Flow's sales remain visible here even though the P7 home declines market exposure.

| Worked versions with windows | What the household can see |
| --- | --- |
| SolarMax, ZEROHERO, FOUR4FREE and Origin Battery Earner, one general-use version each | Both seasonal nets and an annual estimate, subject to the [household assumptions](../../src/home/README.md). |
| ZEROHERO and FOUR4FREE with controlled load, plus two Origin circuits | General-use days only. Separate circuit consumption is missing from the annual comparison. |
| Two Dodo Solar Sharer versions | Both show summer. Only general use shows winter. Retailer credit dates end within the example year. |
| Four OVO Free 4 versions | Conditional charging with a 24 kWh example. Stale retailer credit dates hold the seasonal and annual nets. |
| Flow 4Free and two Happy Hour versions | Conditional sales survive adjusted imports. Net costs stay unpriced. |

The other two examples have flat usage and no recognised window. AGL Standing Offer supplies seasonal and annual estimates. Future X Anytime supplies seasonal nets and ends within the example year. The [AGL Battery Rewards quote](../../src/home/README.md#agl-battery-rewards) has no archived revision and contributes to none of these counts.

**73 window records have no matching household example.** Of these, 57 have only a timed zero tier, nine only timed exports and seven both. The [same shape check](regional.ts) as the earlier study finds 38 daily 24 kWh noon tiers and two weekend 15 kWh tiers. Another 24 have other import or combined patterns. Matching schedules cannot settle circuit scope, clocks, allowance resets, excess prices or battery rights. The JSON retains these records, their bands and the pilot screen even when the household result is null.

The [13/71 historical replay](coverage.md) keeps its original discovery population and decision instant. The two samples overlap. Never add their counts or interpret the difference as growth in the market.
