# Enket · current work

**The approved [landing page](design/eucalyptus.md#first-visit) leads into the [comparison](design/eucalyptus.md#comparison-layout) in Storybook.** [P12](ROADMAP.md#p12-build-the-website) remains open. The original production page is retired. Keep production integration on hold until the remaining designs and overall experience are agreed.

After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Enter **5000** and answer both ownership questions. The [story](showcase/LandingPage.svelte) has fictional Adelaide plans only. Other postcodes get a preview coverage message.

## What changed

The [entry form](site/ui/HouseholdEntry.svelte) preserves unanswered choices, optional sizes, and validation. Blank or cleared sizes use 10 kW solar and 32 kWh usable storage where owned. **Change home** restores the draft. Try solar alone with Base as the reference. [Setting export to zero](design/eucalyptus.md#first-visit) reverses the choice. Only applicable filters and controls affect the comparison. No changes to pricing, dispatch, or consent.

The [combined checks](test/showcase/landing.spec.ts) exercise the four households against the actual Storybook components. Entry, focus, and return are tested together because the draft, submitted home, and comparison all interact. [Isolated field checks](test/showcase/entry.spec.ts) cover precision and restored invalid values.

Verification on Node 26 for this change based on `34cf01e` passed `check` and `test:coverage` with 1,969 tests, 99.57% line coverage, and 96.64% branch coverage under `src/`. `test:browser` matched Node in Chromium for 97 journeys and 81 annual estimates. `test:showcase` passed 400 desktop and phone checks, including keyboard, emulated touch, axe, enlarged text, and offline edits. Compared the layout with the approved proposal and the Adelaide reference, inspected 320, 390, 1280, and 1434 px widths, and verified local documentation links. No physical phone, screen reader, hosted CI, private replay, or production verification.

The [reviewed sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve the [distribution hold](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates), and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck by 5 January 2027 UTC or earlier on change. Renew or remove reviewed examples before 1 February 2027 UTC.

## Next steps

Review **side-by-side plan comparison** with the owner. Can a household choose two exact plans, see what it would do differently on each, and understand which amounts are unavailable? Start with [First visit](design/eucalyptus.md#first-visit), [Comparison.svelte](showcase/Comparison.svelte), and the [original Adelaide interaction](design/README.md#historical-prototype). Use the existing controls and fictional data. Show desktop and phone proposals before implementation. Preserve the [comparison checks](design/eucalyptus.md#comparison-review-checks) and the [four journeys](test/plan-comparison.md#four-household-acceptance-cases). No private data is needed. Seasonal trade-offs, network selection, unavailable plans, recovery, and household files still need review.

> Read AGENTS.md and PROGRESS.md. Review the side-by-side plan choice in Enket and show desktop and phone proposals using the actual controls. Implement only approved Storybook changes, verify the affected journeys, and commit locally. Stop before the other design reviews, production integration, calculation changes, publication, push, or deployment.
