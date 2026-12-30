# Enket · current work

**The approved [landing page](design/eucalyptus.md#first-visit) leads into the [comparison](design/eucalyptus.md#comparison-layout) in Storybook.** [P12](ROADMAP.md#p12-build-the-website) remains open. The original production page is retired. Keep production integration on hold until the remaining designs and overall experience are agreed.

After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Enter **5000** and answer both ownership questions. The [story](showcase/LandingPage.svelte) has fictional Adelaide plans only. Other postcodes get a preview coverage message.

## Shortlist comparison · ready for owner review

Open [Head to head](http://127.0.0.1:6006/?path=/story/plan-comparison--head-to-head) or [Four plans](http://127.0.0.1:6006/?path=/story/plan-comparison--four-plans). The [shortlist](design/eucalyptus.md#compare-shortlisted-plans) now separates the yearly bill, listed terms, and household actions. Expand Summer or Winter for the same daily quantities. In the fictional Adelaide home, Reward costs less before credits, but Export’s solar credits put it $343.13 ahead for the year. With grid export at zero, Reward costs $259.84 less.

The [worker](src/national/README.md#is-it-worth-switching) exposes the exact seasonal charges combined for the year. The net, eligibility, ranking, and consent rules are unchanged. The [shortlist tests](test/showcase/shortlist-lines.test.ts) check allowances and actions. [Browser checks](test/showcase/shortlist.spec.ts) exercise row alignment, discount changes, held estimates, and [all four homes](test/showcase/landing.spec.ts) with the actual controls.

Based on `2164b9d`, Node 26 `check`, `test:coverage` (1,982 tests), worker parity, the annual and national suites in eight time zones, and 424 Playwright cases plus Storybook setup passed. Both review stories opened on the live server at desktop and phone widths. No physical phone, private replay, or production verification.

## Current implementation

The [entry form](site/ui/HouseholdEntry.svelte) preserves unanswered choices, optional sizes, and validation. Blank or cleared sizes use 10 kW solar and 32 kWh usable storage where owned. **Change home** restores the draft. Try solar alone with Base as the reference. [Setting export to zero](design/eucalyptus.md#first-visit) reverses the choice. Only applicable filters and controls affect the comparison. No changes to pricing, dispatch, or consent.

The [combined checks](test/showcase/landing.spec.ts) exercise the four households against the actual Storybook components. Entry, focus, and return are tested together because the draft, submitted home, and comparison all interact. [Isolated field checks](test/showcase/entry.spec.ts) cover precision and restored invalid values.

[Timeline](site/ui/Timeline.svelte) labels now account for font width. The CI failure reported after `4154289` reproduced locally on `7af5812` with Verdana at 900 px and doubled text. Reward’s 24 kWh label needed 96 px in a 92 px band. The band now shows **Free** at that width and keeps the cap in the title, accessible description, and expanded rates. The [clock](test/showcase/clock.spec.ts) and [comparison](test/showcase/comparison.spec.ts) checks exercise wider fallback fonts without relaxing the overflow tolerance.

The [hosted run for the font fix](https://github.com/georgesolomos/enket/actions/runs/52709718921) passed on `c5a35f9`. The [CI changes](test/ci.md) based on that revision keep all four journeys and split the checks across standard Ubuntu runners. The [seven checks](TESTING.md#github-actions) replace `portable`. Three hosted runs of the workflow in `78aa6fa` passed in 92–95 seconds, down from 282 seconds.

Use [live Storybook](README.md#working-on-the-interface) for design work and `mise exec -- npm run preview:storybook` for a fresh static preview. In Chromium, a temporary button edit and its reversal kept the postcode and both ownership choices. Both modes picked Export for the year and summer, and Reward for winter. The development server refused a synthetic file in `.enket/`. [Playwright](TESTING.md#playwright-component-checks) still builds the offline examples independently. The [shared Vite configuration](ROADMAP.md#p12-build-the-website) awaits production integration.

The [browser checks](TESTING.md#chromium-sandbox) now use Playwright defaults on GitHub-hosted runners without any custom browser variables. Local and self-hosted runs keep the sandbox. The [shared options](test/chromium.ts) apply to both worker parity and component checks. Both use the locked Playwright shell. The [hosted verification](https://github.com/georgesolomos/enket/actions/runs/52718942179) of the code and workflow in `db36fe7` passed all seven jobs in 3m52s. The [fourth shard](https://github.com/georgesolomos/enket/actions/runs/52718942179/job/163159538872) spent 2m55s installing Chromium and Linux dependencies.

The [site project](site/tsconfig.json) gives editors a Svelte config above the components. The showcase inherits it. [TypeScript checks](TESTING.md#typescript-and-svelte) cover both workspaces separately. With the mapper enabled, the TypeScript 7.1.2 language server missed a deliberate numeric label on the **Compare plans** button at `2768595` and caught it with the new config. All 522 tracked TypeScript and Svelte files passed without the deliberate error.

The [national benchmark](TESTING.md#local-benchmarks) now runs with `npm run bench`. It verifies the switch from saving $586.09 a year to spending $40.15 more when the solar-only home cannot export. The previous benchmark is `bench:scenarios`. The [type-aware trial](DECISIONS.md#static-checks) led to an optional `review:types` check for unhandled promises. The normal checks now reject exclusive Node tests, load the Svelte formatter from the shared configuration, and check WCAG 2.2 target sizes.

Local Node 26 verification based on `87852c3` passed a clean offline install, `check`, `test:coverage` (1,971 tests), [worker parity](TESTING.md#national-comparison-and-validation), all 402 component cases plus Storybook setup, and both benchmarks. Controlled examples confirmed detection of a missing `await`, `test.only()`, and crowded 14 px buttons. No application changes, physical phone checks, private replays, or production verification.

The [reviewed sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve the [distribution hold](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates), and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck by 5 January 2027 UTC or earlier on change. Renew or remove reviewed examples before 1 February 2027 UTC.

## Next steps

Start with owner feedback on the [revised shortlist](design/eucalyptus.md#compare-shortlisted-plans). Review **seasonal trade-offs** with the owner for [P12](ROADMAP.md#p12-build-the-website). Can a household explain why one plan leads for the year and another in winter, and what would make it change its routine? Start with [Export and Reward](design/eucalyptus.md#compare-shortlisted-plans), the [winter reversal](design/eucalyptus.md#review-the-winter-choice), and the [Adelaide prototype](design/README.md#historical-prototype). Vary one assumption at a time and distinguish a full-season difference from the cost or feasibility of switching twice. Use existing controls and fictional data. No private files are needed.

Show desktop and phone proposals before implementation. Preserve the [comparison checks](design/eucalyptus.md#comparison-review-checks), the [shortlist](test/showcase/shortlist.spec.ts), and the [four journeys](test/plan-comparison.md#four-household-acceptance-cases). Run the [required checks](TESTING.md#running-the-checks). Network selection, unavailable plans, recovery, and household files remain separate reviews.

> Read AGENTS.md and PROGRESS.md. Complete the P12 seasonal trade-off review with the owner. Show desktop and phone proposals, implement only approved Storybook changes, verify the affected journeys, and commit each milestone locally. Stop before the other design reviews, production integration, calculation changes, publication, push, or deployment.
