# Enket checkpoint · 28 December 2026

**P9 is active.** [Step 3 of the delivery order](ROADMAP.md#p9-delivery-order) expands the household comparison by decision. Amber’s fixed Solar Sharer now has a conditional June comparison. The seasonal ENGIE standing pair is still audit-only.

## Next steps

**Would a household get enough extra winter charge to justify changing its Adelaide timer?** Start with ENGIE `ENG1118352SRE2@EME` and `ENG1118351SRE2@EME`.

1. Compare both listings and details in the pinned `.enket/p8a3` archive with the [seasonal evidence](audit/sapn/seasonal.ts) and [worked timer case](audit/sapn/study.md#seasonal-aest-charging). Check standing class, SAPN, dates, meter, eligibility, separate circuit and both AEST bands. Distinguish the same-name SRE1 pair and home-business versions.
2. Resolve how the listed four-hour benefit relates to the [regulated local window](DECISIONS.md#evidence-and-corrections) before applying either. Verify exact scope against current primary sources. Keep the overnight tariff gap and overlap unpriced pending rollover evidence.
3. Trace the [catalogue and result path](ARCHITECTURE.md#household-comparison) and preserve the [study populations](ARCHITECTURE.md#regional-evidence). Reuse [middayCharging](src/home/midday.ts). Compare following the active window with one fixed timer. Check April and October clock changes separately from May and October tariff changes. Keep the house share independent of the battery timer. Test the grid veto and 10 kW solar case.

**Without the archive**, inspect the [portable seasonal cases](test/integration/audit/seasonal.test.ts) and [timer tests](src/home/midday.test.ts). They verify the arithmetic and calendar. Exact revision review and [expanded replay](TESTING.md#private-replays) still need the original archive. A refresh cannot reproduce it.

**Next milestone.** Once the pair is compared or its hold is documented, hand over to the [P9 household engine refactor](ROADMAP.md#p9-household-engine-refactor). Record the baseline commit. Complete that block before adding another offer.

## Current implementation

The [portable pilot](test/fixtures/archived.ts) has **19 recurring revisions**, two without recognised windows, plus the dated and unsupported rows below. Exclude the separate AGL Battery Rewards quote from archive counts.

| Population | Explained outcomes |
| --- | --- |
| [Discovery, frozen](audit/sapn/coverage.md) | 13 windows among 71 Adelaide matches. Four recurring and nine dated. |
| [SA study, frozen](audit/sapn/study.md#what-could-a-home-compare) | 90 windows among 624 in date from 681 captures. 17 recurring window examples, ten with both seasonal nets and four with annual estimates. |
| [Expanded SA replay](audit/sapn/study.md#additional-dated-coverage) | **44 of 90** explained. 42 examples (17 recurring and 25 dated) plus two unsupported subscriptions. 46 remain audit-only. No confirmed permissions or priced bills. |

Of the dated examples, 23 have indicative Saturday charging splits, one has physical limits only and one compares sale dates. The [nine exact discovery matches](audit/sapn/coverage.md#nine-exact-matches-to-the-26-december-study) are already included.

## Open questions

[Amber](src/home/README.md#amber-fixed-standing) still needs smart-meter eligibility and billing frequency confirmed. Keep the fixed-price and daily allowance reviews independent. Follow [catalogue compatibility](src/home/README.md#compatibility) when adding revisions. Future X sign-off, SolarMax clock and tier order, OVO fair use and ZEROHERO resets remain open. See [P9 exit criteria](ROADMAP.md#evidence-and-exit-criteria) before declaring the phase complete.

## Verification

At `af5f9e5`, the documentation audit reran [local checks](TESTING.md#running-the-checks) on Node 26.15.1. All 747 tests and the Free 4 probe passed. Coverage was 98.75% lines and 97.33% branches. Node and Chromium matched 125 household comparisons and the other parity checks. Automated desktop and phone journeys and the isolated correction passed. Chromium ran outside the command sandbox with browser sandboxing enabled.

Both private archives were available. Discovery, frozen study, historical join and expanded replay passed. The audit did not repeat live verification, multi-zone runs, manual visual review, hosted CI or deployment. See `git show af5f9e5:PROGRESS.md` for the earlier Amber checks.

For this documentation change, checked local links and followed the restart instructions in an archive-free copy with the installed dependencies. All 24 seasonal audit and midday tests passed there.

> Continue Enket P9. Follow AGENTS.md and check the ENGIE SRE2 standing pair against the seasonal AEST timer audit.
