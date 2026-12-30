# Enket · current work

**The approved [landing page](design/eucalyptus.md#first-visit) leads into the [comparison](design/eucalyptus.md#comparison-layout) in Storybook.** [P12](ROADMAP.md#p12-build-the-website) remains open. The original production page is retired. Keep production integration on hold until the remaining designs and overall experience are agreed.

After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Enter **5000** and answer both ownership questions. The [story](showcase/LandingPage.svelte) has fictional Adelaide plans only. Other postcodes get a preview coverage message.

## What changed

The [entry form](site/ui/HouseholdEntry.svelte) preserves unanswered choices, optional sizes, and validation. Blank or cleared sizes use 10 kW solar and 32 kWh usable storage where owned. **Change home** restores the draft. Try solar alone with Base as the reference. [Setting export to zero](design/eucalyptus.md#first-visit) reverses the choice. Only applicable filters and controls affect the comparison. No changes to pricing, dispatch, or consent.

The [combined checks](test/showcase/landing.spec.ts) exercise the four households against the actual Storybook components. Entry, focus, and return are tested together because the draft, submitted home, and comparison all interact. [Isolated field checks](test/showcase/entry.spec.ts) cover precision and restored invalid values.

[Timeline](site/ui/Timeline.svelte) labels now account for font width. The CI failure reported after `4154289` reproduced locally on `7af5812` with Verdana at 900 px and doubled text. Reward’s 24 kWh label needed 96 px in a 92 px band. The band now shows **Free** at that width and keeps the cap in the title, accessible description, and expanded rates. The [clock](test/showcase/clock.spec.ts) and [comparison](test/showcase/comparison.spec.ts) checks exercise wider fallback fonts without relaxing the overflow tolerance.

The [hosted run for the font fix](https://github.com/georgesolomos/enket/actions/runs/52709718921) passed on `c5a35f9`. The [CI changes](test/ci.md) based on that revision keep all four journeys and split the checks across standard Ubuntu runners. The [seven checks](TESTING.md#coverage-and-ci) replace `portable`. Three hosted runs passed in 92–95 seconds, down from 282 seconds. The temporary branch was removed. Main had no required checks at review.

Local Node 26 verification passed `check` and `test:coverage` with 1,969 tests, [worker parity](TESTING.md#national-comparison-and-validation) with 97 journeys and 81 annual estimates, and `test:showcase` with 402 desktop and phone cases. The combined Playwright shard lists matched the full list exactly. No application changes, physical phone checks, private replays, or production verification.

The [reviewed sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve the [distribution hold](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates), and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck by 5 January 2027 UTC or earlier on change. Renew or remove reviewed examples before 1 February 2027 UTC.

## Next steps

Review **side-by-side plan comparison** with the owner. Can a household choose two exact plans, see what it would do differently on each, and understand which amounts are unavailable? Start with [First visit](design/eucalyptus.md#first-visit), [Comparison.svelte](showcase/Comparison.svelte), and the [original Adelaide interaction](design/README.md#historical-prototype). Use the existing controls and fictional data. Show desktop and phone proposals before implementation. Preserve the [comparison checks](design/eucalyptus.md#comparison-review-checks) and the [four journeys](test/plan-comparison.md#four-household-acceptance-cases). No private data is needed. Seasonal trade-offs, network selection, unavailable plans, recovery, and household files still need review.

> Read AGENTS.md and PROGRESS.md. Review the side-by-side plan choice in Enket and show desktop and phone proposals using the actual controls. Implement only approved Storybook changes, verify the affected journeys, and commit locally. Stop before the other design reviews, production integration, calculation changes, publication, push, or deployment.
